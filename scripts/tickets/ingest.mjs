#!/usr/bin/env node
// Put IRCTC train tickets into customers' app (My Trip).
//
//   node scripts/tickets/ingest.mjs [--dry] [--force] [--source gmail] <file>...
//
// Each <file> is either
//  - a .txt with the plain-text body of one "Booking Confirmation on IRCTC" email
//    (first line may be "MESSAGE-ID: <gmail id>" so the same email is never imported twice), or
//  - a .pdf IRCTC e-ticket (ERS, e.g. the "Train Ticket - T..." mail from tktinfo.com). For a PDF the
//    Sanzari branded ticket (approved design: cover page + original ticket) is made with
//    scripts/tickets/branded/sanzari_ticket.py and stored in Firestore appTicketFiles/<PNR>-<i>
//    (base64 parts), so the customer's app downloads exactly that file.
//    Put the Gmail message id in a sidecar "<file>.id" to skip it next time.
//
// What it does, per ticket:
//  1. reads CRM tourBookings (READ ONLY, nothing is ever written to the CRM),
//  2. matches every passenger by NAME + AGE (the ticket's phone/email are the office's),
//  3. writes appTickets/irctc-<PNR>-<bookingId> (one per customer booking, only their passengers)
//     and appTickets/irctc-<PNR>-review for passengers that need a human to confirm,
//  4. records ticketImports/<id> so the email is skipped next time.
// After importing, runs cleanup.mjs: branded PDFs of journeys 90+ days old are removed (user decision
// 2026-12-08); ticket cards are never deleted. Docs the office confirmed by hand (adminLocked) are never overwritten.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseAll, matchTicket, ticketDocs, paxKey } from '../../src/lib/irctc/tickets.mjs';
import { cleanup } from './cleanup.mjs';
import { refreshPdfs } from './status.mjs';
import { checkPnrs } from './pnr.mjs';

const SITE = 'https://firestore.googleapis.com/v1/projects/studio-8549149181-bd755/databases/(default)/documents/';
const SITE_KEY = 'AIzaSyAMRtmmNzSGLN3Hf7qFef4L1P8iDFOJEbo';
const CRM = 'https://firestore.googleapis.com/v1/projects/gen-lang-client-0782309990/databases/(default)/documents/';
const CRM_KEY = 'AIzaSyBFBpg8UBk3Tfzj0cvEIjn34nP6Fn9StPc';

const args = process.argv.slice(2);
const dry = args.includes('--dry');
const force = args.includes('--force');
const si = args.indexOf('--source');
const source = si >= 0 ? args[si + 1] : 'gmail';
const files = args.filter((a, i) => !a.startsWith('--') && !(si >= 0 && i === si + 1));

function plain(v) {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(plain);
  if ('mapValue' in v) return fieldsToObj(v.mapValue.fields || {});
  return null;
}
const fieldsToObj = (f) => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, plain(v)]));

function typed(x) {
  if (x === null || x === undefined) return { nullValue: null };
  if (typeof x === 'boolean') return { booleanValue: x };
  if (typeof x === 'number') return Number.isInteger(x) ? { integerValue: String(x) } : { doubleValue: x };
  if (Array.isArray(x)) return { arrayValue: { values: x.map(typed) } };
  if (typeof x === 'object') return { mapValue: { fields: Object.fromEntries(Object.entries(x).map(([k, v]) => [k, typed(v)])) } };
  return { stringValue: String(x) };
}

async function crmBookings() {
  const out = [];
  let token = '';
  do {
    const r = await fetch(`${CRM}tourBookings?pageSize=300&key=${CRM_KEY}${token ? '&pageToken=' + token : ''}`);
    if (!r.ok) throw new Error('CRM read failed: HTTP ' + r.status);
    const j = await r.json();
    for (const d of j.documents || []) out.push({ id: d.name.split('/').pop(), ...fieldsToObj(d.fields) });
    token = j.nextPageToken || '';
  } while (token);
  return out;
}

async function getDoc(path) {
  const r = await fetch(`${SITE}${path}?key=${SITE_KEY}`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`read ${path}: HTTP ${r.status}`);
  const j = await r.json();
  return fieldsToObj(j.fields);
}

/** Writes only the given fields (other fields on the doc, e.g. the branded PDF, stay). */
async function putDoc(path, obj) {
  const mask = Object.keys(obj).map((k) => 'updateMask.fieldPaths=' + encodeURIComponent(k)).join('&');
  const r = await fetch(`${SITE}${path}?key=${SITE_KEY}&${mask}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, typed(v)])) }),
  });
  if (!r.ok) throw new Error(`write ${path}: HTTP ${r.status} ${await r.text()}`);
}

const now = () => ({ timestampValue: new Date().toISOString() });

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CHUNK = 700000; // base64 chars per Firestore doc (limit is 1 MiB)

/** Make the Sanzari branded ticket for one IRCTC PDF and save it in Firestore parts. Returns the part count. */
async function storeBranded(pdf, pnr) {
  try {
    const work = fs.mkdtempSync(path.join(os.tmpdir(), 'sztk-'));
    fs.mkdirSync(path.join(work, 'in'));
    fs.copyFileSync(pdf, path.join(work, 'in', 'ticket.pdf'));
    execFileSync('python3', ['-I', path.join(HERE, 'branded', 'sanzari_ticket.py'), path.join(work, 'in'), path.join(work, 'out'), path.join(HERE, 'branded', 'logo.png'), '+91 63551 35992'], { stdio: 'pipe' });
    const made = fs.readdirSync(path.join(work, 'out')).find((n) => n.startsWith('Sanzari_Ticket_'));
    if (!made) return 0;
    const b64 = fs.readFileSync(path.join(work, 'out', made)).toString('base64');
    const n = Math.ceil(b64.length / CHUNK);
    for (let i = 0; i < n; i++) {
      await putDoc(`appTicketFiles/${pnr}-${i}`, { pnr, i, n, name: made, data: b64.slice(i * CHUNK, (i + 1) * CHUNK), at: new Date().toISOString() });
    }
    return n;
  } catch (e) {
    console.error('branded PDF failed:', e.message);
    return 0;
  }
}

/** Make the Sanzari branded flight ticket for one customer doc (only that booking's passengers). */
async function storeFlight(ticket, doc, key) {
  try {
    const work = fs.mkdtempSync(path.join(os.tmpdir(), 'szfl-'));
    const json = path.join(work, 'ticket.json');
    const out = path.join(work, `Sanzari_Flight_${ticket.pnr}.pdf`);
    fs.writeFileSync(json, JSON.stringify({ ...ticket, pax: doc.passengers }));
    execFileSync('python3', ['-I', path.join(HERE, 'branded', 'flight_ticket.py'), json, out, path.join(HERE, 'branded', 'logo.png'), '+91 63551 35992'], { stdio: 'pipe' });
    const b64 = fs.readFileSync(out).toString('base64');
    const n = Math.ceil(b64.length / CHUNK);
    for (let i = 0; i < n; i++) {
      await putDoc(`appTicketFiles/${key}-${i}`, { pnr: ticket.pnr, i, n, name: path.basename(out), data: b64.slice(i * CHUNK, (i + 1) * CHUNK), at: new Date().toISOString() });
    }
    return n;
  } catch (e) {
    console.error('flight PDF failed:', e.message);
    return 0;
  }
}

/** All appTickets docs (for "this person already sits on that booking" across tickets). */
async function allTickets() {
  const out = [];
  let token = '';
  do {
    const r = await fetch(`${SITE}appTickets?pageSize=300&key=${SITE_KEY}${token ? '&pageToken=' + token : ''}`);
    if (!r.ok) throw new Error('appTickets read failed: HTTP ' + r.status);
    const j = await r.json();
    for (const d of j.documents || []) out.push({ id: d.name.split('/').pop(), ...fieldsToObj(d.fields) });
    token = j.nextPageToken || '';
  } while (token);
  return out;
}

/** paxKey -> bookingId from matched docs; a person seen on two different bookings is dropped. */
function knownFrom(docs) {
  const known = new Map();
  const clash = new Set();
  for (const d of docs) {
    if (d.status !== 'ok' || !d.bookingId) continue;
    for (const p of d.passengers || []) {
      const k = paxKey(p.name, p.age);
      if (known.has(k) && known.get(k) !== d.bookingId) clash.add(k);
      else known.set(k, d.bookingId);
    }
  }
  for (const k of clash) known.delete(k);
  return known;
}

async function main() {
  if (!files.length) {
    console.log('usage: node scripts/tickets/ingest.mjs [--dry] [--force] <email.txt>...');
    process.exit(1);
  }
  const bookings = await crmBookings();
  const existingAll = await allTickets();
  const summary = [];

  // read + parse every file first
  const items = [];
  for (const f of files) {
    let text;
    let msgId = '';
    let pdf = null;
    if (/\.pdf$/i.test(f)) {
      pdf = f;
      text = execFileSync('pdftotext', ['-layout', f, '-'], { encoding: 'utf8' });
      if (fs.existsSync(f + '.id')) msgId = fs.readFileSync(f + '.id', 'utf8').trim();
    } else {
      text = fs.readFileSync(f, 'utf8');
      const head = /^MESSAGE-ID:\s*(\S+)\s*\n/i.exec(text);
      if (head) { msgId = head[1]; text = text.slice(head[0].length); }
    }
    const tickets = parseAll(text).filter((t) => t.pax.length);
    if (!tickets.length) { summary.push(`${f}: not an IRCTC / IndiGo ticket, skipped`); continue; }
    const importId = (msgId || `${pdf ? 'pdf' : 'pnr'}-${tickets[0].pnr}`).replace(/[^A-Za-z0-9_-]/g, '');
    if (!force && !dry && (await getDoc(`ticketImports/${importId}`))) { summary.push(`PNR ${tickets[0].pnr}: already imported, skipped`); continue; }
    // IndiGo: the mail's own HTML (saved next to the .txt) becomes the pages behind the branded flight ticket
    const htmlFile = /\.txt$/i.test(f) ? f.replace(/\.txt$/i, '.html') : '';
    for (const ticket of tickets) {
      if (ticket.kind === 'flight' && htmlFile && fs.existsSync(htmlFile)) ticket.origHtml = path.resolve(htmlFile);
      items.push({ f, msgId, pdf, ticket, importId });
    }
  }

  // pass 1: match everything so one booking's tickets teach each other (onward -> return -> last leg)
  const known = knownFrom(existingAll);
  for (let round = 0; round < 2; round++) {
    const learned = [];
    for (const it of items) {
      it.result = matchTicket(it.ticket, bookings, known);
      for (const g of it.result.matched) for (const p of g.pax) learned.push({ status: 'ok', bookingId: g.booking.id, passengers: [p] });
    }
    for (const [k, v] of knownFrom([...existingAll, ...learned])) known.set(k, v);
  }

  const existingById = new Map(existingAll.map((d) => [d.id, d]));
  for (const { msgId, pdf, ticket, importId, result } of items) {
    const lines = [];
    const docs = ticketDocs(ticket, result, source);
    if (pdf) {
      const parts = dry ? 0 : await storeBranded(pdf, ticket.pnr);
      for (const d of Object.values(docs)) if (parts) { d.pdfFile = ticket.pnr; d.pdfParts = parts; }
      lines.push(`  branded PDF: ${parts ? parts + ' part(s) saved' : dry ? 'skipped (dry run)' : 'FAILED'}`);
    } else if (ticket.kind === 'flight') {
      for (const [id, d] of Object.entries(docs)) {
        const key = id.replace(/^flight-/, 'F-');
        const parts = dry ? 0 : await storeFlight(ticket, d, key);
        if (parts) { d.pdfFile = key; d.pdfParts = parts; }
        lines.push(`  ${id} flight PDF: ${parts ? parts + ' part(s) saved' : dry ? 'skipped (dry run)' : 'FAILED'}`);
      }
    }
    // an older "Check karo" entry for this PNR that is now fully matched: mark it resolved (never deleted)
    const reviewId = `${ticket.kind === 'flight' ? 'flight' : 'irctc'}-${ticket.docKey || ticket.pnr}-review`;
    const oldReview = existingById.get(reviewId);
    if (!docs[reviewId] && oldReview && oldReview.status === 'review') {
      if (!dry) await putDoc(`appTickets/${reviewId}`, { status: 'resolved', passengers: [], updatedAt: new Date().toISOString() });
      lines.push(`  ${reviewId}: all passengers matched now, removed from "Check karo"`);
    }
    for (const [id, d] of Object.entries(docs)) {
      const existing = existingById.get(id) || null;
      if (existing && existing.adminLocked) {
        if (d.pdfFile && !dry) await putDoc(`appTickets/${id}`, { pdfFile: d.pdfFile, pdfParts: d.pdfParts });
        lines.push(`  ${id}: confirmed by office earlier, left as is${d.pdfFile ? ' (branded PDF added)' : ''}`);
        continue;
      }
      if (d.status === 'review' && existing && existing.status === 'review' && Array.isArray(existing.passengers)) {
        // keep only passengers the office has not handled yet
        const done = new Set((existing.done || []).map((x) => String(x).toUpperCase()));
        d.passengers = d.passengers.filter((p) => !done.has(p.name.toUpperCase()));
        d.done = existing.done || [];
        if (!d.passengers.length) continue;
      }
      const who = d.status === 'ok' ? `${d.name} (${d.phone})` : 'NEEDS OFFICE CHECK';
      const how = d.status === 'ok' ? ` [${[...new Set((result.matched.find((g) => g.booking.id === d.bookingId)?.pax || []).map((p) => p.how))].join(', ')}]` : '';
      lines.push(`  ${d.status.toUpperCase()} ${who}: ${d.passengers.map((p) => `${p.name} ${p.age} ${p.coach}/${p.seat || p.status}`).join(', ')}${how}`);
      if (!dry) {
        const body = { ...d, emailId: msgId, updatedAt: new Date().toISOString() };
        await putDoc(`appTickets/${id}`, body);
        if (!existing) {
          // createdAt as a real timestamp so the admin list sorts it with older tickets
          await fetch(`${SITE}appTickets/${id}?key=${SITE_KEY}&updateMask.fieldPaths=createdAt`, {
            method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: { createdAt: now() } }),
          });
        }
      }
    }
    if (!dry) await putDoc(`ticketImports/${importId}`, { pnr: ticket.pnr, emailId: msgId, source, at: new Date().toISOString(), docs: Object.keys(docs) });
    summary.push(`PNR ${ticket.pnr} ${ticket.trainNo} ${ticket.journeyDate} ${ticket.from.code}->${ticket.to.code}\n${lines.join('\n')}`);
  }
  console.log((dry ? '[DRY RUN, nothing saved]\n' : '') + summary.join('\n'));
  if (!dry) {
    try { console.log((await checkPnrs()).join('\n')); } catch (e) { console.error('PNR check failed:', e.message); }
    try { const l = await refreshPdfs(); if (l.length) console.log(l.join('\n')); } catch (e) { console.error('status PDF update failed:', e.message); }
    try { await cleanup(); } catch (e) { console.error('PDF cleanup failed:', e.message); }
  }
}

main().catch((e) => { console.error(e); process.exit(1); });

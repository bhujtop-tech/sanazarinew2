#!/usr/bin/env node
// Put IRCTC train tickets into customers' app (My Trip).
//
//   node scripts/tickets/ingest.mjs [--dry] [--force] [--source gmail] <file>...
//
// Each <file> holds the plain-text body of one "Booking Confirmation on IRCTC" email
// (or text pulled out of an IRCTC e-ticket PDF). The first line may be "MESSAGE-ID: <gmail id>"
// so the same email is never imported twice.
//
// What it does, per ticket:
//  1. reads CRM tourBookings (READ ONLY, nothing is ever written to the CRM),
//  2. matches every passenger by NAME + AGE (the ticket's phone/email are the office's),
//  3. writes appTickets/irctc-<PNR>-<bookingId> (one per customer booking, only their passengers)
//     and appTickets/irctc-<PNR>-review for passengers that need a human to confirm,
//  4. records ticketImports/<id> so the email is skipped next time.
// Never deletes anything. Docs the office confirmed by hand (adminLocked) are never overwritten.

import fs from 'node:fs';
import { parseAny, matchTicket, ticketDocs } from '../../src/lib/irctc/tickets.mjs';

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

async function putDoc(path, obj) {
  const r = await fetch(`${SITE}${path}?key=${SITE_KEY}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, typed(v)])) }),
  });
  if (!r.ok) throw new Error(`write ${path}: HTTP ${r.status} ${await r.text()}`);
}

const now = () => ({ timestampValue: new Date().toISOString() });

async function main() {
  if (!files.length) {
    console.log('usage: node scripts/tickets/ingest.mjs [--dry] [--force] <email.txt>...');
    process.exit(1);
  }
  const bookings = await crmBookings();
  const summary = [];
  for (const f of files) {
    let text = fs.readFileSync(f, 'utf8');
    let msgId = '';
    const head = /^MESSAGE-ID:\s*(\S+)\s*\n/i.exec(text);
    if (head) { msgId = head[1]; text = text.slice(head[0].length); }
    const ticket = parseAny(text);
    if (!ticket || !ticket.pax.length) { summary.push(`${f}: not an IRCTC ticket, skipped`); continue; }
    const importId = (msgId || `pnr-${ticket.pnr}`).replace(/[^A-Za-z0-9_-]/g, '');
    if (!force && !dry && (await getDoc(`ticketImports/${importId}`))) { summary.push(`PNR ${ticket.pnr}: already imported, skipped`); continue; }

    const result = matchTicket(ticket, bookings);
    const docs = ticketDocs(ticket, result, source);
    const lines = [];
    for (const [id, d] of Object.entries(docs)) {
      const existing = dry ? null : await getDoc(`appTickets/${id}`);
      if (existing && existing.adminLocked) { lines.push(`  ${id}: confirmed by office earlier, left as is`); continue; }
      if (d.status === 'review' && existing && existing.status === 'review' && Array.isArray(existing.passengers)) {
        // keep only passengers the office has not handled yet
        const done = new Set((existing.done || []).map((x) => String(x).toUpperCase()));
        d.passengers = d.passengers.filter((p) => !done.has(p.name.toUpperCase()));
        d.done = existing.done || [];
        if (!d.passengers.length) continue;
      }
      const who = d.status === 'ok' ? `${d.name} (${d.phone})` : 'NEEDS OFFICE CHECK';
      lines.push(`  ${d.status.toUpperCase()} ${who}: ${d.passengers.map((p) => `${p.name} ${p.age} ${p.coach}/${p.seat || p.status}`).join(', ')}`);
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
}

main().catch((e) => { console.error(e); process.exit(1); });

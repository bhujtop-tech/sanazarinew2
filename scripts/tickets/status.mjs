#!/usr/bin/env node
// RAC / waiting tickets: when the office (or a PNR check) changes a passenger's status, remake the
// Sanzari branded PDF with the new coach + berth.
//
//   node scripts/tickets/status.mjs [--dry]
//
// The office fills the new coach/seat in website CRM admin → App Tickets; that writes the passengers
// on appTickets and sets pdfStale = true. The app card changes at once. This job (also run at the end of
// ingest.mjs, so twice a day) finds pdfStale tickets, takes the original IRCTC pages back out of the stored
// branded PDF, makes a new cover with the new seats ("Status updated · <date>") and saves it over the
// old one in appTicketFiles/<PNR>-<i>. Nothing is deleted.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SITE = 'https://firestore.googleapis.com/v1/projects/studio-8549149181-bd755/databases/(default)/documents/';
const KEY = 'AIzaSyAMRtmmNzSGLN3Hf7qFef4L1P8iDFOJEbo';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const CHUNK = 700000;

function plain(v) {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(plain);
  if ('mapValue' in v) return obj(v.mapValue.fields);
  return null;
}
const obj = (f) => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, plain(v)]));
function typed(x) {
  if (x === null || x === undefined) return { nullValue: null };
  if (typeof x === 'boolean') return { booleanValue: x };
  if (typeof x === 'number') return Number.isInteger(x) ? { integerValue: String(x) } : { doubleValue: x };
  if (Array.isArray(x)) return { arrayValue: { values: x.map(typed) } };
  if (typeof x === 'object') return { mapValue: { fields: Object.fromEntries(Object.entries(x).map(([k, v]) => [k, typed(v)])) } };
  return { stringValue: String(x) };
}
export async function put(p, o) {
  const mask = Object.keys(o).map((k) => 'updateMask.fieldPaths=' + encodeURIComponent(k)).join('&');
  const r = await fetch(`${SITE}${p}?key=${KEY}&${mask}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typed(v)])) }),
  });
  if (!r.ok) throw new Error(`write ${p}: HTTP ${r.status}`);
}
export async function get(p) {
  const r = await fetch(`${SITE}${p}?key=${KEY}`);
  if (!r.ok) throw new Error(`read ${p}: HTTP ${r.status}`);
  return obj((await r.json()).fields);
}
export async function tickets() {
  const out = [];
  let token = '';
  do {
    const r = await fetch(`${SITE}appTickets?pageSize=300&key=${KEY}${token ? '&pageToken=' + token : ''}`);
    if (!r.ok) throw new Error(`appTickets list ${r.status}`);
    const j = await r.json();
    for (const d of j.documents || []) out.push({ id: d.name.split('/').pop(), ...obj(d.fields) });
    token = j.nextPageToken || '';
  } while (token);
  return out;
}

const day = () => new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', timeZone: 'Asia/Kolkata' });

/** Remake every branded train PDF whose ticket has pdfStale. Returns report lines. */
export async function refreshPdfs({ dry = false } = {}) {
  const all = await tickets();
  const stale = new Set(all.filter((t) => t.pdfStale && t.type !== 'flight' && t.pdfFile).map((t) => t.pdfFile));
  const lines = [];
  for (const file of stale) {
    const docs = all.filter((t) => t.pdfFile === file);
    const pax = docs.flatMap((t) => t.passengers || []);
    try {
      const n = Math.max(1, ...docs.map((t) => Number(t.pdfParts) || 1));
      let b64 = '';
      for (let i = 0; i < n; i++) b64 += (await get(`appTicketFiles/${file}-${i}`)).data || '';
      const work = fs.mkdtempSync(path.join(os.tmpdir(), 'szst-'));
      fs.mkdirSync(path.join(work, 'in'));
      const old = path.join(work, 'old.pdf');
      const orig = path.join(work, 'in', 'ticket.pdf');
      fs.writeFileSync(old, Buffer.from(b64, 'base64'));
      // page 1 is the old Sanzari cover; the rest are IRCTC's own pages
      execFileSync('python3', ['-I', '-c', 'import sys\nfrom pypdf import PdfReader, PdfWriter\nr = PdfReader(sys.argv[1]); w = PdfWriter()\nfor p in r.pages[1:]: w.add_page(p)\nw.write(sys.argv[2])', old, orig]);
      fs.writeFileSync(orig + '.status.json', JSON.stringify({ updated: day(), pax }));
      execFileSync('python3', ['-I', path.join(HERE, 'branded', 'sanzari_ticket.py'), path.join(work, 'in'), path.join(work, 'out'), path.join(HERE, 'branded', 'logo.png'), '+91 63551 35992'], { stdio: 'pipe' });
      const made = fs.readdirSync(path.join(work, 'out')).find((x) => x.startsWith('Sanzari_Ticket_'));
      if (!made) throw new Error('no PDF made');
      const nb = fs.readFileSync(path.join(work, 'out', made)).toString('base64');
      const parts = Math.ceil(nb.length / CHUNK);
      const seats = pax.map((p) => (p.coach && p.seat ? `${p.coach}/${p.seat}` : p.status || 'WL')).join(', ');
      lines.push(`PNR ${file}: PDF remade (${seats})${dry ? ' [dry, not saved]' : ''}`);
      if (dry) continue;
      for (let i = 0; i < parts; i++) {
        await put(`appTicketFiles/${file}-${i}`, { pnr: file, i, n: parts, name: made, data: nb.slice(i * CHUNK, (i + 1) * CHUNK), at: new Date().toISOString() });
      }
      for (const t of docs) await put(`appTickets/${t.id}`, { pdfParts: parts, pdfStale: false, pdfUpdatedAt: new Date().toISOString() });
    } catch (e) {
      lines.push(`PNR ${file}: PDF update FAILED (${e.message.split('\n')[0]})`);
    }
  }
  return lines;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const lines = await refreshPdfs({ dry: process.argv.includes('--dry') });
  console.log(lines.length ? lines.join('\n') : 'Koi status update nahi');
}

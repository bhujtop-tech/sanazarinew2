#!/usr/bin/env node
// Free Firestore space: remove the branded ticket PDF 3 months after that train's journey.
//
//   node scripts/tickets/cleanup.mjs [--dry] [--days 90]
//
// User decision 2026-12-08: "Auto clean kardo 3 month wala". Only the PDF parts in
// appTicketFiles/<PNR>-<i> are deleted. The ticket card itself (appTickets: train, coach, seat)
// stays forever; it just gets pdfFile '' and pdfCleaned <date>, so the app draws its simple PDF
// instead. Nothing else is ever deleted.

const SITE = 'https://firestore.googleapis.com/v1/projects/studio-8549149181-bd755/databases/(default)/documents/';
const KEY = 'AIzaSyAMRtmmNzSGLN3Hf7qFef4L1P8iDFOJEbo';

const args = process.argv.slice(2);
const dry = args.includes('--dry');
const di = args.indexOf('--days');
const DAYS = di >= 0 ? Number(args[di + 1]) : 90;

const str = (f, k) => (f && f[k] && (f[k].stringValue ?? String(f[k].integerValue ?? ''))) || '';

/** Journey end of one ticket: arrival date, else departure, else travelDate (YYYY-MM-DD). */
function endDate(f) {
  const s = str(f, 'arr') || str(f, 'dep') || str(f, 'travelDate');
  const d = /^(\d{4}-\d{2}-\d{2})/.exec(s);
  return d ? d[1] : '';
}

async function listTickets() {
  const out = [];
  let token = '';
  do {
    const r = await fetch(`${SITE}appTickets?pageSize=300&key=${KEY}${token ? '&pageToken=' + token : ''}`);
    if (!r.ok) throw new Error(`appTickets list ${r.status}`);
    const j = await r.json();
    for (const d of j.documents || []) out.push({ id: d.name.split('/').pop(), f: d.fields || {} });
    token = j.nextPageToken || '';
  } while (token);
  return out;
}

export async function cleanup() {
  const cutoff = new Date(Date.now() - DAYS * 86400000).toISOString().slice(0, 10);
  const tickets = await listTickets();
  // A PDF (one per PNR) is shared by every customer doc of that PNR: clean only when all are past.
  const byPdf = new Map();
  for (const t of tickets) {
    const pdf = str(t.f, 'pdfFile');
    if (!pdf) continue;
    if (!byPdf.has(pdf)) byPdf.set(pdf, []);
    byPdf.get(pdf).push(t);
  }
  const lines = [];
  for (const [pdf, list] of byPdf) {
    const ends = list.map((t) => endDate(t.f));
    if (ends.some((e) => !e || e > cutoff)) continue; // unknown date or still recent: keep
    const parts = Math.max(1, ...list.map((t) => Number(str(t.f, 'pdfParts')) || 1));
    lines.push(`PNR ${pdf}: journey ${ends.sort().pop()}, removing ${parts} PDF part(s), ${list.length} ticket card(s) kept`);
    if (dry) continue;
    for (let i = 0; i < parts; i++) {
      const r = await fetch(`${SITE}appTicketFiles/${pdf}-${i}?key=${KEY}`, { method: 'DELETE' });
      if (!r.ok && r.status !== 404) throw new Error(`delete ${pdf}-${i}: ${r.status}`);
    }
    const today = new Date().toISOString().slice(0, 10);
    for (const t of list) {
      const mask = ['pdfFile', 'pdfParts', 'pdfCleaned'].map((k) => `updateMask.fieldPaths=${k}`).join('&');
      const r = await fetch(`${SITE}appTickets/${t.id}?key=${KEY}&${mask}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields: { pdfFile: { stringValue: '' }, pdfParts: { integerValue: '0' }, pdfCleaned: { stringValue: today } } }),
      });
      if (!r.ok) throw new Error(`update ${t.id}: ${r.status}`);
    }
  }
  console.log(`${dry ? '[DRY RUN] ' : ''}PDF cleanup (older than ${DAYS} days, before ${cutoff}): ${lines.length ? '\n' + lines.join('\n') : 'nothing to remove'}`);
}

// Run directly: node scripts/tickets/cleanup.mjs. ingest.mjs also calls cleanup() after every import.
if (import.meta.url === `file://${process.argv[1]}`) cleanup().catch((e) => { console.error(e); process.exit(1); });

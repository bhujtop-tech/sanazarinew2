#!/usr/bin/env node
// Auto PNR check for RAC / waiting tickets (free ConfirmTkt PNR service, no key).
//
//   node scripts/tickets/pnr.mjs [--dry]
//
// For every train ticket in appTickets that departs in the next 10 days and still has a passenger
// without a confirmed seat, ask the live PNR status. When a passenger's status changes (WL -> RAC,
// RAC -> CNF S4/41, ...) the passengers on the ticket are updated (app card changes at once) and
// once the chart is prepared, pdfStale is set so refreshPdfs() remakes the Sanzari PDF with the final seats.
//
// A shared ticket is split over several bookings, so passengers are matched to the IRCTC passenger
// number by name + age from the original IRCTC pages behind the stored PDF. The number is then kept
// on the passenger (`n`). A seat the office already filled in by hand is never downgraded.
// Needs host cttrainsapi.confirmtkt.com allowed in the cloud environment.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { get, put, tickets, refreshPdfs } from './status.mjs';

const API = 'https://cttrainsapi.confirmtkt.com/api/v2/ctpro/mweb/';
const DAYS_AHEAD = 10;

export async function pnrStatus(pnr) {
  // curl, not fetch: curl goes through the cloud's HTTPS proxy, Node's fetch does not
  const raw = execFileSync('curl', ['-s', '-m', '25', '-X', 'POST', '-H', 'Content-Type: application/json',
    '--data-raw', JSON.stringify({ proPlanName: 'CP7' }), API + String(pnr).replace(/\D/g, '')]).toString();
  let d;
  try { d = JSON.parse(raw)?.data?.pnrResponse; } catch { throw new Error(`PNR ${pnr}: bad reply`); }
  if (!d || !Array.isArray(d.passengerStatus) || !d.passengerStatus.length) throw new Error(`PNR ${pnr}: no data`);
  return d;
}

/** ConfirmTkt passenger -> our {status, coach, seat}. */
export function fromApi(p) {
  const cur = String(p.currentStatus || '').toUpperCase().replace(/\s+/g, ' ').trim();
  const coach = String(p.currentCoachId || p.coach || '').toUpperCase().trim();
  const berth = String(p.currentBerthNo ?? '').trim();
  if (cur.startsWith('CNF') && coach && /^\d+$/.test(berth) && berth !== '0') return { status: 'CNF', coach, seat: berth };
  if (cur.startsWith('CNF')) return null; // confirmed but no seat yet (chart not out): wait
  const m = /^(RAC|RLWL|PQWL|GNWL|RSWL|WL|TQWL)\s*(\d+)/.exec(cur);
  if (m) return { status: `${m[1] === 'RAC' ? 'RAC' : 'WL'} ${m[2]}`, coach: '', seat: '' };
  if (/^(CAN|CANCEL)/.test(cur)) return { status: 'CAN', coach: '', seat: '' };
  return null;
}

const key = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '');

/** IRCTC passenger order (n -> name, age) from the original pages behind the stored branded PDF. */
async function order(file, parts) {
  let b64 = '';
  for (let i = 0; i < Math.max(1, parts); i++) b64 += (await get(`appTicketFiles/${file}-${i}`)).data || '';
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'szpnr-'));
  const pdf = path.join(work, 't.pdf');
  fs.writeFileSync(pdf, Buffer.from(b64, 'base64'));
  const t = execFileSync('pdftotext', ['-f', '2', '-layout', pdf, '-']).toString();
  const out = [];
  for (const m of t.matchAll(/^\s*(\d+)\.\s+(.+?)\s{2,}(\d+)\s+(MALE|FEMALE|TRANSGENDER)\s/gm)) {
    out.push({ n: Number(m[1]), name: m[2].trim(), age: Number(m[3]) });
  }
  return out;
}

export async function checkPnrs({ dry = false, all = null } = {}) {
  all = all || (await tickets());
  const now = Date.now();
  const lines = [];
  const due = all.filter((t) => {
    if (t.type === 'flight' || !t.pnr || !Array.isArray(t.passengers)) return false;
    const dep = Date.parse(String(t.dep || '').replace(' ', 'T') + ':00+05:30');
    if (!(dep > now - 3600e3 && dep < now + DAYS_AHEAD * 864e5)) return false;
    return t.passengers.some((p) => !(p.status === 'CNF' && p.coach));
  });
  const byPnr = new Map();
  for (const t of due) byPnr.set(t.pnr, [...(byPnr.get(t.pnr) || []), t]);
  for (const [pnr, docs] of byPnr) {
    try {
      const live = await pnrStatus(pnr);
      let ord = null;
      let changedAny = false;
      for (const t of docs) {
        let changed = false;
        const pax = [];
        for (const p of t.passengers) {
          let n = Number(p.n) || 0;
          if (!n) {
            ord = ord || (t.pdfFile ? await order(t.pdfFile, Number(t.pdfParts) || 1) : []);
            const hit = ord.filter((o) => key(o.name) === key(p.name) && (!p.age || o.age === Number(p.age)));
            if (hit.length === 1) n = hit[0].n;
          }
          const q = n ? live.passengerStatus.find((x) => Number(x.number) === n) : null;
          const now2 = q ? fromApi(q) : null;
          const np = { ...p };
          if (n && !p.n) { np.n = n; changed = true; }
          const hand = p.status === 'CNF' && p.coach; // office already gave a seat: keep it
          if (now2 && !hand && (now2.status !== p.status || now2.coach !== (p.coach || '') || now2.seat !== String(p.seat || ''))) {
            Object.assign(np, now2);
            changed = true;
            changedAny = true;
            lines.push(`PNR ${pnr} ${p.name}: ${p.status}${p.seat ? ' ' + p.seat : ''} -> ${now2.coach ? `${now2.coach}/${now2.seat}` : now2.status}`);
          }
          if (!q) lines.push(`PNR ${pnr} ${p.name}: passenger number not found, check by hand`);
          pax.push(np);
        }
        const patch = { pnrCheckedAt: new Date().toISOString(), chartPrepared: !!live.chartPrepared };
        // the app card changes on every check; the PDF is remade only once, when the chart is out (final seats)
        const seatChange = changed && pax.some((p, i) => p.status !== t.passengers[i].status || (p.coach || '') !== (t.passengers[i].coach || ''));
        if (changed) Object.assign(patch, { passengers: pax });
        if (seatChange) patch.statusUpdatedAt = new Date().toISOString();
        if (live.chartPrepared && !t.chartPdf) Object.assign(patch, { pdfStale: true, chartPdf: true });
        if (!dry) await put(`appTickets/${t.id}`, patch);
      }
      if (!changedAny) lines.push(`PNR ${pnr}: no change (${live.passengerStatus.map((x) => String(x.currentStatus).replace(/\s+/g, ' ')).join(', ')})`);
    } catch (e) {
      lines.push(`PNR ${pnr}: check FAILED (${String(e.message).split('\n')[0]})`);
    }
  }
  if (!byPnr.size) lines.push('Koi RAC/WL ticket check karne ko nahi');
  return lines;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const dry = process.argv.includes('--dry');
  const lines = await checkPnrs({ dry });
  console.log(lines.join('\n'));
  if (!dry) {
    const l = await refreshPdfs();
    if (l.length) console.log(l.join('\n'));
  }
}

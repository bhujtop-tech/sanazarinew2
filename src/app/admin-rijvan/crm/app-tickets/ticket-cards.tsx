'use client';

import * as React from 'react';
import { doc, getDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import { Check, FileText, Loader2, Pencil, Plane, Train, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';

export type Pax = { name: string; age: number; gender?: string; coach: string; seat: string; status: string };
export type AdminTicket = {
  id: string;
  phone: string;
  name?: string;
  type: 'train' | 'flight';
  title?: string;
  travelDate?: string;
  url: string;
  auto?: boolean;
  status?: string;
  pnr?: string;
  bookingNumber?: string;
  trainNo?: string;
  trainName?: string;
  cls?: string;
  fromName?: string;
  fromCode?: string;
  toName?: string;
  toCode?: string;
  dep?: string;
  arr?: string;
  pdfFile?: string;
  pdfParts?: number;
  pdfCleaned?: string;
  pdfStale?: boolean;
  passengers?: Pax[];
};

const GREEN = '#0B7A3E';
const SAFFRON = '#EF7B10';

/** "2026-12-12 14:35" -> { time: "14:35", date: "12 Dec" } */
function when(s?: string) {
  if (!s) return { time: '--:--', date: '' };
  const [d, t] = s.split(' ');
  const dt = new Date(`${d}T00:00:00`);
  const date = isNaN(dt.getTime()) ? d : dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  return { time: t || '--:--', date };
}

/** Opens the branded PDF stored as base64 parts in appTicketFiles/<PNR>-<i>. */
async function openPdf(t: AdminTicket) {
  const win = window.open('', '_blank');
  try {
    const n = t.pdfParts || 1;
    let b64 = '';
    for (let i = 0; i < n; i++) {
      const snap = await getDoc(doc(db, 'appTicketFiles', `${t.pdfFile}-${i}`));
      if (!snap.exists()) throw new Error(`part ${i} missing`);
      b64 += (snap.data().data as string) || '';
    }
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    if (win) win.location.href = url;
    else window.open(url, '_blank');
  } catch (e) {
    win?.close();
    alert(`Could not open the PDF: ${String(e)}`);
  }
}

/**
 * RAC / waiting -> confirmed: the office fills the coach + berth after the chart. The app card changes at once;
 * pdfStale makes the next ticket run (scripts/tickets/status.mjs) remake the branded PDF with the new seat.
 */
function SeatEdit({ t, i, onDone }: { t: AdminTicket; i: number; onDone: () => void }) {
  const p = (t.passengers || [])[i];
  const [status, setStatus] = React.useState(p.coach && p.seat ? p.status || 'CNF' : 'CNF');
  const [coach, setCoach] = React.useState(p.coach || '');
  const [seat, setSeat] = React.useState(p.seat || '');
  const [busy, setBusy] = React.useState(false);
  const confirmed = status === 'CNF';
  const save = async () => {
    if (confirmed && (!coach.trim() || !/^\d+$/.test(seat.trim()))) {
      alert('Enter the coach (e.g. S4, B2) and berth number');
      return;
    }
    setBusy(true);
    try {
      const passengers = (t.passengers || []).map((q, k) =>
        k === i ? { ...q, status: status.trim().toUpperCase(), coach: coach.trim().toUpperCase(), seat: seat.trim() } : q,
      );
      await updateDoc(doc(db, 'appTickets', t.id), { passengers, pdfStale: true, statusUpdatedAt: serverTimestamp() });
      onDone();
    } catch (e) {
      alert(`Could not save: ${String(e)}`);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mt-1 flex flex-wrap items-center gap-1.5 rounded-xl bg-muted/50 p-2">
      <select className="h-8 rounded-md border bg-white px-2 text-xs" value={confirmed ? 'CNF' : 'other'} onChange={(e) => setStatus(e.target.value === 'CNF' ? 'CNF' : p.status || 'RAC')}>
        <option value="CNF">Confirmed</option>
        <option value="other">RAC / WL</option>
      </select>
      {confirmed ? (
        <>
          <Input className="h-8 w-16 text-xs" placeholder="S4" value={coach} onChange={(e) => setCoach(e.target.value)} />
          <Input className="h-8 w-16 text-xs" placeholder="41" inputMode="numeric" value={seat} onChange={(e) => setSeat(e.target.value)} />
        </>
      ) : (
        <Input className="h-8 w-24 text-xs" placeholder="RAC 3 / WL 5" value={status} onChange={(e) => setStatus(e.target.value)} />
      )}
      <Button size="sm" className="h-8 text-white" style={{ background: GREEN }} disabled={busy} onClick={save}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
      </Button>
      <button className="text-xs text-muted-foreground" onClick={onDone}>Cancel</button>
    </div>
  );
}

function Station({ code, name, w, right }: { code?: string; name?: string; w: { time: string; date: string }; right?: boolean }) {
  return (
    <div className={`min-w-0 flex-1 ${right ? 'text-right' : ''}`}>
      <p className="text-xl font-black leading-none">{code || '---'}</p>
      <p className="truncate text-[11px] text-muted-foreground">{name || ''}</p>
      <p className="mt-1 text-sm font-bold">{w.time}</p>
      <p className="text-[11px] text-muted-foreground">{w.date}</p>
    </div>
  );
}

/** One ticket, same look as the customer's My Trip card in the app. */
export function TicketCard({ t, onRemove }: { t: AdminTicket; onRemove?: (t: AdminTicket) => void }) {
  const [busy, setBusy] = React.useState(false);
  const [editing, setEditing] = React.useState(-1);
  const pax = t.passengers || [];
  const hasPdf = !!t.pdfFile;

  if (!t.auto) {
    return (
      <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
        <div className="flex items-center gap-3 p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Train className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold">{t.title || 'Ticket'}</p>
            <p className="truncate text-xs text-muted-foreground">
              {t.name ? `${t.name} · ` : ''}{t.phone}{t.travelDate ? ` · ${t.travelDate}` : ''}
            </p>
            <p className="text-[11px] text-muted-foreground">Purana tareeka (PDF link)</p>
          </div>
          {t.url && (
            <a href={t.url} target="_blank" rel="noreferrer" className="text-primary" title="Open PDF">
              <FileText className="h-5 w-5" />
            </a>
          )}
          {onRemove && (
            <Button variant="ghost" size="icon" onClick={() => onRemove(t)} title="Remove">
              <Trash2 className="h-5 w-5 text-destructive" />
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
      <div className="flex items-center justify-between gap-2 px-4 py-2.5 text-white" style={{ background: GREEN }}>
        <div className="min-w-0">
          <p className="truncate text-sm font-black">{t.trainNo} {t.trainName}</p>
          <p className="text-[11px] opacity-90">{t.cls}</p>
        </div>
        {t.type === 'flight' ? <Plane className="h-5 w-5 shrink-0 opacity-90" /> : <Train className="h-5 w-5 shrink-0 opacity-90" />}
      </div>

      <div className="space-y-3 p-4">
        <div className="rounded-xl bg-muted/40 px-3 py-2">
          <p className="truncate text-sm font-bold">{t.name || 'Customer'}</p>
          <p className="truncate text-[11px] text-muted-foreground">
            {t.phone}{t.bookingNumber ? ` · ${t.bookingNumber}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Station code={t.fromCode} name={t.fromName} w={when(t.dep)} />
          <div className="flex shrink-0 flex-col items-center text-muted-foreground">
            <span className="text-lg">→</span>
          </div>
          <Station code={t.toCode} name={t.toName} w={when(t.arr)} right />
        </div>

        <div className="space-y-1.5">
          {pax.map((p, i) => {
            const ok = (!!p.coach && !!p.seat) || t.type === 'flight';
            return (
              <div key={`${p.name}-${i}`}>
              <div className="flex items-center gap-2">
                <p className="min-w-0 flex-1 truncate text-sm">
                  {p.name} <span className="text-xs text-muted-foreground">{p.age ? p.age : ''}{p.gender ? ` ${p.gender[0]}` : ''}</span>
                </p>
                <span
                  className="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold text-white"
                  style={{ background: ok ? SAFFRON : '#9CA3AF' }}
                >
                  {t.type === 'flight' ? p.seat || 'Web check-in' : ok ? `${p.coach} · ${p.seat}` : p.status || 'WL'}
                </span>
                {t.type !== 'flight' && t.status !== 'review' && (
                  <button title="Status / seat update" className="shrink-0 text-muted-foreground" onClick={() => setEditing(editing === i ? -1 : i)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              {editing === i && <SeatEdit t={t} i={i} onDone={() => setEditing(-1)} />}
              </div>
            );
          })}
          {pax.length === 0 && <p className="text-xs text-muted-foreground">No passengers found</p>}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-dashed pt-3">
          <p className="text-xs text-muted-foreground">
            PNR <span className="font-bold text-foreground">{t.pnr}</span>
            {t.pdfStale && <span className="ml-1 text-[10px] text-amber-600">· new PDF in the next run</span>}
          </p>
          {hasPdf ? (
            <Button
              size="sm"
              className="h-8 rounded-full text-white"
              style={{ background: GREEN }}
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                await openPdf(t);
                setBusy(false);
              }}
            >
              {busy ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <FileText className="mr-1 h-4 w-4" />}
              View PDF
            </Button>
          ) : (
            t.pdfCleaned ? (
            <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-semibold text-gray-600">PDF 3 mahine baad hata di</span>
          ) : (
            <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800">PDF not ready yet</span>
          )
          )}
        </div>
      </div>
    </div>
  );
}

/** Grid of all customer tickets, newest trip first, grouped by travel date. */
export default function TicketCards({ tickets, onRemove }: { tickets: AdminTicket[]; onRemove?: (t: AdminTicket) => void }) {
  const auto = tickets.filter((t) => t.auto);
  const total = auto.length;
  const withPdf = auto.filter((t) => t.pdfFile).length;
  const pax = auto.reduce((n, t) => n + (t.passengers || []).length, 0);
  const sorted = [...tickets].sort((a, b) => (a.dep || a.travelDate || '').localeCompare(b.dep || b.travelDate || ''));
  const groups = new Map<string, AdminTicket[]>();
  for (const t of sorted) {
    const k = (t.dep || t.travelDate || '').slice(0, 10) || 'Bina date';
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(t);
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {[
          ['Tickets', total],
          ['Passengers', pax],
          ['PDF ready', `${withPdf}/${total}`],
        ].map(([k, v]) => (
          <div key={k} className="rounded-2xl border bg-white p-3 text-center">
            <p className="text-xl font-black" style={{ color: GREEN }}>{v}</p>
            <p className="text-[11px] text-muted-foreground">{k}</p>
          </div>
        ))}
      </div>
      {[...groups.entries()].map(([day, list]) => (
        <div key={day} className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            {day === 'Bina date' ? day : new Date(`${day}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            {list.map((t) => (
              <TicketCard key={t.id} t={t} onRemove={onRemove} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

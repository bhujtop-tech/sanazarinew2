'use client';

import * as React from 'react';
import { arrayUnion, collection, doc, getDoc, onSnapshot, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
// @ts-ignore plain JS module shared with scripts/tickets/ingest.mjs
import { parseAny, matchTicket, ticketDocs, ticketFields, titleCase } from '@/lib/irctc/tickets.mjs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { AlertTriangle, CheckCircle2, FileUp, Train, UserCheck, X } from 'lucide-react';

const CRM = 'https://firestore.googleapis.com/v1/projects/gen-lang-client-0782309990/databases/(default)/documents/';
const CRM_KEY = 'AIzaSyBFBpg8UBk3Tfzj0cvEIjn34nP6Fn9StPc';

type Pax = { name: string; age: number; gender: string; status: string; coach: string; seat: string; member?: string; suggestions?: Sugg[] };
type Sugg = { bookingId: string; bookingNumber: string; customerName: string; tourDate: string; member: string; memberAge: string; score: number };
type AutoTicket = Record<string, any> & { id: string; passengers: Pax[] };
type Booking = Record<string, any> & { id: string; members: { name: string; age: string }[] };

function plain(v: any): any {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(plain);
  if ('mapValue' in v) return Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, plain(x)]));
  return null;
}

/** CRM bookings, READ ONLY (the CRM is never written from here). */
async function loadCrm(): Promise<Booking[]> {
  const out: Booking[] = [];
  let token = '';
  do {
    const r = await fetch(`${CRM}tourBookings?pageSize=300&key=${CRM_KEY}${token ? '&pageToken=' + token : ''}`);
    const j = await r.json();
    for (const d of j.documents || []) out.push({ id: d.name.split('/').pop(), ...Object.fromEntries(Object.entries(d.fields || {}).map(([k, x]) => [k, plain(x)])) } as Booking);
    token = j.nextPageToken || '';
  } while (token);
  return out;
}

/** Text of an IRCTC PDF, one line per row, columns split by 2+ spaces (same shape as pdftotext -layout). */
async function pdfText(file: File): Promise<string> {
  const url = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.min.mjs';
  const pdfjs: any = await import(/* webpackIgnore: true */ url);
  pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs';
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const lines: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const tc = await page.getTextContent();
    const rows = new Map<number, { x: number; s: string; w: number }[]>();
    for (const it of tc.items as any[]) {
      if (!it.str || !it.str.trim()) continue;
      const y = Math.round(it.transform[5] / 3) * 3;
      if (!rows.has(y)) rows.set(y, []);
      rows.get(y)!.push({ x: it.transform[4], s: it.str, w: it.width });
    }
    [...rows.entries()].sort((a, b) => b[0] - a[0]).forEach(([, items]) => {
      items.sort((a, b) => a.x - b.x);
      let line = '';
      let end = -1;
      for (const it of items) {
        if (end >= 0) line += it.x - end > 6 ? '   ' : it.x - end > 1.5 ? ' ' : '';
        line += it.s;
        end = it.x + it.w;
      }
      lines.push(line);
    });
  }
  return lines.join('\n');
}

const paxLine = (p: Pax) => `${p.coach || p.status}${p.seat ? ' / ' + p.seat : ''}`;

export default function AutoTickets() {
  const { toast } = useToast();
  const [review, setReview] = React.useState<AutoTicket[]>([]);
  const [crm, setCrm] = React.useState<Booking[] | null>(null);
  const [text, setText] = React.useState('');
  const [preview, setPreview] = React.useState<{ ticket: any; docs: Record<string, any> } | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [pick, setPick] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    const q = query(collection(db, 'appTickets'), where('status', '==', 'review'));
    return onSnapshot(q, (s) => setReview(s.docs.map((d) => ({ id: d.id, ...(d.data() as any) })).filter((t) => (t.passengers || []).length > 0)));
  }, []);

  const crmList = async () => {
    if (crm) return crm;
    const c = await loadCrm();
    setCrm(c);
    return c;
  };
  React.useEffect(() => { crmList().catch(() => {}); }, []); // eslint-disable-line

  const runParse = async (raw: string) => {
    const ticket = parseAny(raw);
    if (!ticket || !ticket.pax.length) {
      toast({ title: 'This does not look like an IRCTC ticket', description: 'Paste the IRCTC mail text from Gmail or upload the IRCTC PDF.', variant: 'destructive' });
      return;
    }
    const docs = ticketDocs(ticket, matchTicket(ticket, await crmList()), 'admin');
    setPreview({ ticket, docs });
  };

  const onFile = async (f?: File | null) => {
    if (!f) return;
    setBusy(true);
    try { await runParse(await pdfText(f)); } catch (e) { toast({ title: 'Could not read the PDF', description: String(e), variant: 'destructive' }); }
    finally { setBusy(false); }
  };

  const savePreview = async () => {
    if (!preview) return;
    setBusy(true);
    try {
      for (const [id, d] of Object.entries(preview.docs)) {
        const ref = doc(db, 'appTickets', id);
        const old = await getDoc(ref);
        if (old.exists() && old.data().adminLocked) continue;
        await setDoc(ref, { ...d, updatedAt: new Date().toISOString(), ...(old.exists() ? {} : { createdAt: serverTimestamp() }) }, { merge: true });
      }
      await setDoc(doc(db, 'ticketImports', `pnr-${preview.ticket.pnr}`), { pnr: preview.ticket.pnr, source: 'admin', at: new Date().toISOString() }, { merge: true });
      toast({ title: 'Ticket saved', description: 'Matched customers will see it in My Trip in the app.' });
      setPreview(null);
      setText('');
    } catch (e) {
      toast({ title: 'Could not save', description: String(e), variant: 'destructive' });
    } finally { setBusy(false); }
  };

  /** Office confirms one passenger belongs to a booking: add them to that booking's ticket. */
  const confirm = async (t: AutoTicket, p: Pax, bookingId: string) => {
    const b = (await crmList()).find((x) => x.id === bookingId);
    if (!b) return;
    setBusy(true);
    try {
      const id = `irctc-${t.pnr}-${b.id}`;
      const ref = doc(db, 'appTickets', id);
      const old = await getDoc(ref);
      const pax = { name: p.name, age: p.age, gender: p.gender, status: p.status, coach: p.coach, seat: p.seat, member: 'confirmed by office' };
      const list: Pax[] = old.exists() ? (old.data().passengers || []).filter((x: Pax) => x.name !== p.name) : [];
      const ticket = { pnr: t.pnr, trainNo: t.trainNo, trainName: t.trainName, cls: t.cls, from: { name: t.fromName, code: t.fromCode }, to: { name: t.toName, code: t.toCode }, dep: t.dep, arr: t.arr, journeyDate: t.travelDate };
      await setDoc(ref, {
        ...ticketFields(ticket, old.exists() ? old.data().source || 'gmail' : t.source || 'gmail'),
        status: 'ok',
        phone: String(b.customerPhone || '').replace(/[^0-9]/g, '').slice(-10),
        name: b.customerName || '',
        bookingId: b.id,
        bookingNumber: b.bookingNumber || '',
        tourDate: b.tourDate || '',
        passengers: [...list, pax],
        ...(t.pdfFile ? { pdfFile: t.pdfFile, pdfParts: t.pdfParts } : {}),
        adminLocked: true,
        updatedAt: new Date().toISOString(),
        ...(old.exists() ? {} : { createdAt: serverTimestamp() }),
      }, { merge: true });
      await markDone(t, p);
      toast({ title: `${p.name} → ${b.customerName}`, description: 'The customer will see the seat in the app.' });
    } catch (e) {
      toast({ title: 'Could not save', description: String(e), variant: 'destructive' });
    } finally { setBusy(false); }
  };

  /** Take a passenger off the "check karo" list (handled or not our customer). Nothing is deleted. */
  const markDone = async (t: AutoTicket, p: Pax) => {
    await updateDoc(doc(db, 'appTickets', t.id), {
      passengers: t.passengers.filter((x) => x.name !== p.name),
      done: arrayUnion(p.name),
      updatedAt: new Date().toISOString(),
    });
  };

  const searchBookings = (t: AutoTicket) => {
    const list = crm || [];
    const d = Date.parse(t.travelDate || '');
    return list
      .filter((b) => !/cancel/i.test(String(b.bookingStatus || '')))
      .filter((b) => !d || !b.tourDate || Math.abs(d - Date.parse(b.tourDate)) <= 14 * 86400000)
      .sort((a, b) => String(a.customerName || '').localeCompare(String(b.customerName || '')));
  };

  return (
    <div className="space-y-6">
      {/* ---------- needs a check ---------- */}
      <Card className="rounded-3xl border-amber-300">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg"><AlertTriangle className="h-5 w-5 text-amber-500" /> Needs check ({review.reduce((n, t) => n + t.passengers.length, 0)})</CardTitle>
          <CardDescription>These passengers did not match a CRM booking by name + age for sure. Pick the right booking so the customer sees the seat.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {review.length === 0 && <p className="text-sm text-muted-foreground">All tickets matched. Nothing to check.</p>}
          {review.map((t) => (
            <div key={t.id} className="rounded-2xl border p-3">
              <p className="flex items-center gap-2 text-sm font-bold"><Train className="h-4 w-4" /> {t.trainNo} · {t.fromCode} → {t.toCode} · {t.travelDate} · PNR {t.pnr}</p>
              <div className="mt-2 space-y-3">
                {t.passengers.map((p) => {
                  const key = t.id + p.name;
                  return (
                    <div key={key} className="rounded-xl bg-muted/40 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-bold">{titleCase(p.name)} <span className="font-normal text-muted-foreground">· {p.age} · {p.gender}</span></p>
                        <span className="rounded-lg bg-white px-2 py-1 text-xs font-bold">{paxLine(p)}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {(p.suggestions || []).map((s) => (
                          <Button key={s.bookingId} size="sm" variant="outline" disabled={busy} onClick={() => confirm(t, p, s.bookingId)}>
                            <UserCheck className="mr-1 h-4 w-4" /> {s.customerName} ({s.member}, {s.memberAge})
                          </Button>
                        ))}
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <select className="h-9 min-w-0 flex-1 rounded-md border bg-white px-2 text-sm" value={pick[key] || ''} onChange={(e) => setPick({ ...pick, [key]: e.target.value })}>
                          <option value="">Pick another booking…</option>
                          {searchBookings(t).map((b) => (
                            <option key={b.id} value={b.id}>{b.customerName} · {b.tourDate} · {(b.members || []).map((m) => `${m.name} ${m.age}`).join(', ')}</option>
                          ))}
                        </select>
                        <Button size="sm" disabled={busy || !pick[key]} onClick={() => confirm(t, p, pick[key])}>Confirm</Button>
                        <Button size="sm" variant="ghost" disabled={busy} onClick={() => markDone(t, p)} title="Not our customer / later"><X className="mr-1 h-4 w-4" /> Skip</Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* ---------- manual upload ---------- */}
      <Card className="rounded-3xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg"><FileUp className="h-5 w-5" /> Ticket upload</CardTitle>
          <CardDescription>Tickets come in from Gmail automatically. If one is missed, upload the IRCTC PDF here or paste the IRCTC mail text. Customers are matched by name + age.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Input type="file" accept="application/pdf" disabled={busy} onChange={(e) => onFile(e.target.files?.[0])} />
          <Textarea rows={4} placeholder="Or paste the full text of the IRCTC 'Booking Confirmation' mail here" value={text} onChange={(e) => setText(e.target.value)} />
          <Button disabled={busy || !text.trim()} onClick={() => runParse(text)}>Check</Button>
          {preview && (
            <div className="space-y-2 rounded-2xl border p-3">
              <p className="text-sm font-bold">PNR {preview.ticket.pnr} · {preview.ticket.trainNo} · {preview.ticket.journeyDate} · {preview.ticket.from.code} → {preview.ticket.to.code}</p>
              {Object.entries(preview.docs).map(([id, d]: [string, any]) => (
                <div key={id} className={`rounded-xl p-2 text-sm ${d.status === 'ok' ? 'bg-emerald-50' : 'bg-amber-50'}`}>
                  <p className="flex items-center gap-1 font-bold">
                    {d.status === 'ok' ? <><CheckCircle2 className="h-4 w-4 text-emerald-600" /> {d.name} ({d.phone})</> : <><AlertTriangle className="h-4 w-4 text-amber-500" /> Check karna padega</>}
                  </p>
                  {d.passengers.map((p: Pax) => <p key={p.name}>{p.name}, {p.age} · {paxLine(p)}{p.member ? ` · CRM: ${p.member}` : ''}</p>)}
                </div>
              ))}
              <Button disabled={busy} onClick={savePreview}>Save</Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

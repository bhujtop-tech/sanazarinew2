'use client';

import * as React from 'react';
import { collection, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import AdminHeader from '@/components/admin/admin-header';
import CrmBottomNavigation from '@/components/admin/crm-bottom-navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Pencil, Smartphone, Trash2 } from 'lucide-react';

type Trip = {
  phone: string;
  name: string;
  group: string;
  tourDate: string;
  plan: string;
  people: string;
  seat: string;
  notes: string;
};

const EMPTY: Trip = { phone: '', name: '', group: '', tourDate: '', plan: 'Sleeper', people: '', seat: '', notes: '' };
const COLS: (keyof Trip)[] = ['phone', 'name', 'group', 'tourDate', 'plan', 'people', 'seat', 'notes'];

/** Last 10 digits, the same way the Android app matches a customer's number. */
const cleanPhone = (p: string) => String(p || '').replace(/[^0-9]/g, '').slice(-10);

/** Accepts 2026-12-15, 15-12-2026, 15/12/2026 or 15.12.2026 and returns YYYY-MM-DD ('' if unreadable). */
function cleanDate(d: string): string {
  const s = String(d || '').trim();
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return '';
}

/** Split one CSV / tab-separated line (Excel paste) into cells, keeping quoted commas. */
function cells(line: string): string[] {
  if (line.includes('\t')) return line.split('\t').map((c) => c.trim());
  const out: string[] = [];
  let cur = '';
  let q = false;
  for (const ch of line) {
    if (ch === '"') q = !q;
    else if (ch === ',' && !q) { out.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

/**
 * Trip records for the customer Android app, one per mobile number (document id = last 10 digits).
 * In My Trip the customer types their number and the app fills in name, group, date, plan, people and seat.
 */
export default function AppTripsPage() {
  const { toast } = useToast();
  const [trips, setTrips] = React.useState<Trip[]>([]);
  const [form, setForm] = React.useState<Trip>(EMPTY);
  const [saving, setSaving] = React.useState(false);
  const [csv, setCsv] = React.useState('');
  const [search, setSearch] = React.useState('');

  React.useEffect(() => {
    return onSnapshot(collection(db, 'appTrips'), (snap) =>
      setTrips(
        snap.docs
          .map((d) => {
            const v = d.data() as Record<string, unknown>;
            const t = { ...EMPTY };
            COLS.forEach((k) => { t[k] = v[k] == null ? '' : String(v[k]); });
            t.phone = d.id;
            return t;
          })
          .sort((a, b) => (a.tourDate + a.group + a.name).localeCompare(b.tourDate + b.group + b.name)),
      ),
    );
  }, []);

  const write = async (t: Trip) => {
    const phone = cleanPhone(t.phone);
    const tourDate = cleanDate(t.tourDate);
    if (phone.length !== 10) throw new Error(`${t.phone || '(khali)'}: mobile number 10 digit ka hona chahiye`);
    if (!tourDate) throw new Error(`${phone}: tour date samajh nahi aayi (${t.tourDate || 'khali'})`);
    await setDoc(
      doc(db, 'appTrips', phone),
      {
        phone,
        name: t.name.trim(),
        group: t.group.trim(),
        tourDate,
        plan: t.plan.trim() || 'Sleeper',
        people: t.people.trim(),
        seat: t.seat.trim(),
        notes: t.notes.trim(),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await write(form);
      toast({ title: 'Save ho gaya', description: 'Customer app me number daalte hi trip aa jayegi.' });
      setForm({ ...EMPTY, group: form.group, tourDate: form.tourDate, plan: form.plan });
    } catch (err) {
      toast({ title: 'Save nahi hua', description: String((err as Error).message || err), variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const importCsv = async () => {
    const lines = csv.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return;
    // a first line without any 10-digit number is treated as the header row
    const rows = cleanPhone(cells(lines[0])[0]).length === 10 ? lines : lines.slice(1);
    setSaving(true);
    let ok = 0;
    const bad: string[] = [];
    for (const line of rows) {
      const c = cells(line);
      const t = { ...EMPTY };
      COLS.forEach((k, i) => { t[k] = c[i] || ''; });
      try { await write(t); ok++; } catch (err) { bad.push(String((err as Error).message || err)); }
    }
    setSaving(false);
    toast({
      title: `${ok} trip import hui`,
      description: bad.length ? `${bad.length} line chhoot gayi: ${bad.slice(0, 3).join('; ')}` : 'Sab theek.',
      variant: bad.length ? 'destructive' : undefined,
    });
    if (!bad.length) setCsv('');
  };

  const remove = async (t: Trip) => {
    if (!confirm(`${t.name || t.phone} ki trip hatani hai?`)) return;
    await deleteDoc(doc(db, 'appTrips', t.phone));
  };

  const s = search.trim().toLowerCase();
  const shown = trips.filter(
    (t) => !s || t.phone.includes(cleanPhone(s) || s) || t.name.toLowerCase().includes(s) || t.group.toLowerCase().includes(s),
  );

  const set = (k: keyof Trip) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="flex flex-col min-h-screen bg-muted/20 pb-20 lg:pb-10">
      <AdminHeader />
      <main className="space-y-6 p-4 md:p-8 max-w-4xl w-full">
        <div>
          <h1 className="text-2xl font-black">App Trips</h1>
          <p className="text-sm text-muted-foreground">
            Customer apne app me My Trip pe mobile number daalega, to yahan ki details (naam, group, date, plan, log, seat) apne aap aa jayengi.
          </p>
        </div>

        <Card className="rounded-3xl">
          <CardHeader>
            <CardTitle className="text-lg">Ek customer add / badlo</CardTitle>
            <CardDescription>Same number dobara save karoge to purani details update ho jayengi.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={save} className="grid gap-3 md:grid-cols-2">
              <Input placeholder="Mobile number" value={form.phone} onChange={set('phone')} inputMode="tel" />
              <Input placeholder="Customer naam" value={form.name} onChange={set('name')} />
              <Input placeholder="Group (jaise: Kashmir 15 Dec Group)" value={form.group} onChange={set('group')} />
              <Input type="date" value={cleanDate(form.tourDate)} onChange={set('tourDate')} />
              <select
                value={form.plan}
                onChange={(e) => setForm({ ...form, plan: e.target.value })}
                className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option>Sleeper</option>
                <option>3AC</option>
                <option>Other</option>
              </select>
              <Input placeholder="Kitne log" value={form.people} onChange={set('people')} inputMode="numeric" />
              <Input placeholder="Seat / coach (optional)" value={form.seat} onChange={set('seat')} />
              <Input placeholder="Note (optional)" value={form.notes} onChange={set('notes')} />
              <Button type="submit" disabled={saving} className="md:col-span-2">
                {saving ? 'Save ho raha hai…' : 'Save karo'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="rounded-3xl">
          <CardHeader>
            <CardTitle className="text-lg">Excel / CSV se import</CardTitle>
            <CardDescription>
              Excel se rows copy karke yahan paste karo. Column is order me: mobile, naam, group, tour date, plan (Sleeper/3AC/Other), log, seat, note.
              Date 15-12-2026 ya 2026-12-15 dono chalegi.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Textarea
              rows={6}
              placeholder={'9825012345, Ramesh Patel, Kashmir 15 Dec Group, 15-12-2026, 3AC, 4, B2 21-24, '}
              value={csv}
              onChange={(e) => setCsv(e.target.value)}
              className="font-mono text-xs"
            />
            <Button onClick={importCsv} disabled={saving || !csv.trim()} variant="secondary" className="w-full">
              {saving ? 'Import ho raha hai…' : 'Import karo'}
            </Button>
          </CardContent>
        </Card>

        <div className="space-y-3">
          <Input placeholder="Number, naam ya group se dhoondho" value={search} onChange={(e) => setSearch(e.target.value)} />
          <p className="text-xs text-muted-foreground">{shown.length} customer</p>
          {shown.map((t) => (
            <Card key={t.phone} className="rounded-2xl">
              <CardContent className="flex items-center gap-3 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                  <Smartphone className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{t.name || 'Customer'} <span className="font-normal text-muted-foreground">· {t.phone}</span></p>
                  <p className="truncate text-xs text-muted-foreground">
                    {[t.group, t.tourDate, t.plan, t.people && `${t.people} log`, t.seat].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => { setForm(t); window.scrollTo({ top: 0, behavior: 'smooth' }); }} title="Badlo">
                  <Pencil className="h-5 w-5" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => remove(t)} title="Hatao">
                  <Trash2 className="h-5 w-5 text-destructive" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
      <CrmBottomNavigation />
    </div>
  );
}

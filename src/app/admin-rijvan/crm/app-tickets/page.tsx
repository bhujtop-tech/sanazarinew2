'use client';

import * as React from 'react';
import { addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import AdminHeader from '@/components/admin/admin-header';
import CrmBottomNavigation from '@/components/admin/crm-bottom-navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { FileText, Plane, Train, Trash2 } from 'lucide-react';

type Ticket = {
  id: string;
  phone: string;
  name?: string;
  type: 'train' | 'flight';
  title?: string;
  travelDate?: string;
  url: string;
};

/** Last 10 digits, the same way the Android app matches a customer's number. */
const cleanPhone = (p: string) => p.replace(/[^0-9]/g, '').slice(-10);

/**
 * Ticket PDFs for the customer Android app. The office pastes a PDF link (Google Drive share link
 * or any direct link) against the customer's mobile number; the app shows it in My Trip with a
 * Download button for the guest who saved that number.
 */
export default function AppTicketsPage() {
  const { toast } = useToast();
  const [tickets, setTickets] = React.useState<Ticket[]>([]);
  const [saving, setSaving] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [form, setForm] = React.useState({ phone: '', name: '', type: 'train' as 'train' | 'flight', title: '', travelDate: '', url: '' });

  React.useEffect(() => {
    const q = query(collection(db, 'appTickets'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => setTickets(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Ticket, 'id'>) }))));
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const phone = cleanPhone(form.phone);
    if (phone.length !== 10) {
      toast({ title: 'Mobile number 10 digit ka hona chahiye', variant: 'destructive' });
      return;
    }
    if (!/^https?:\/\//.test(form.url.trim())) {
      toast({ title: 'PDF ka link daalo (Google Drive share link chalega)', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      await addDoc(collection(db, 'appTickets'), {
        phone,
        name: form.name.trim(),
        type: form.type,
        title: form.title.trim() || (form.type === 'flight' ? 'Flight ticket' : 'Train ticket'),
        travelDate: form.travelDate,
        url: form.url.trim(),
        createdAt: serverTimestamp(),
      });
      toast({ title: 'Ticket add ho gayi', description: 'Customer ke app me My Trip pe dikhegi.' });
      setForm({ ...form, title: '', url: '' });
    } catch (err) {
      toast({ title: 'Save nahi hua', description: String(err), variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (t: Ticket) => {
    if (!confirm(`${t.title || 'Ticket'} (${t.phone}) hatana hai?`)) return;
    await deleteDoc(doc(db, 'appTickets', t.id));
  };

  const s = cleanPhone(search) || search.toLowerCase();
  const shown = tickets.filter((t) => !search || t.phone.includes(s) || (t.name || '').toLowerCase().includes(s));

  return (
    <div className="flex flex-col min-h-screen bg-muted/20 pb-20 lg:pb-10">
    <AdminHeader />
    <main className="space-y-6 p-4 md:p-8 max-w-4xl w-full">
      <div>
        <h1 className="text-2xl font-black">App Tickets</h1>
        <p className="text-sm text-muted-foreground">
          Train ya flight ticket ki PDF yahan add karo. Customer apne app me My Trip pe wahi mobile number save karega to ticket download kar sakega.
        </p>
      </div>

      <Card className="rounded-3xl">
        <CardHeader>
          <CardTitle className="text-lg">Nayi ticket</CardTitle>
          <CardDescription>PDF ko Google Drive pe daalo, &quot;Anyone with the link&quot; share karo, aur link yahan paste karo.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={save} className="grid gap-3 md:grid-cols-2">
            <Input placeholder="Customer mobile number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} inputMode="tel" />
            <Input placeholder="Customer naam (optional)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <div className="flex gap-2">
              <Button type="button" variant={form.type === 'train' ? 'default' : 'outline'} className="flex-1" onClick={() => setForm({ ...form, type: 'train' })}>
                <Train className="mr-2 h-4 w-4" /> Train
              </Button>
              <Button type="button" variant={form.type === 'flight' ? 'default' : 'outline'} className="flex-1" onClick={() => setForm({ ...form, type: 'flight' })}>
                <Plane className="mr-2 h-4 w-4" /> Flight
              </Button>
            </div>
            <Input type="date" value={form.travelDate} onChange={(e) => setForm({ ...form, travelDate: e.target.value })} />
            <Input placeholder="Title (jaise: Bhuj → Jammu, Sleeper)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="md:col-span-2" />
            <Input placeholder="PDF link (Google Drive)" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} className="md:col-span-2" />
            <Button type="submit" disabled={saving} className="md:col-span-2">
              {saving ? 'Save ho raha hai…' : 'Ticket add karo'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <Input placeholder="Number ya naam se dhoondho" value={search} onChange={(e) => setSearch(e.target.value)} />
        {shown.length === 0 && <p className="text-sm text-muted-foreground">Abhi koi ticket nahi.</p>}
        {shown.map((t) => (
          <Card key={t.id} className="rounded-2xl">
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                {t.type === 'flight' ? <Plane className="h-5 w-5" /> : <Train className="h-5 w-5" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{t.title || 'Ticket'}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {t.name ? `${t.name} · ` : ''}{t.phone}{t.travelDate ? ` · ${t.travelDate}` : ''}
                </p>
              </div>
              <a href={t.url} target="_blank" rel="noreferrer" className="text-primary" title="PDF kholo">
                <FileText className="h-5 w-5" />
              </a>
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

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
import AutoTickets from './auto-tickets';
import TicketCards, { type AdminTicket } from './ticket-cards';

type Ticket = AdminTicket;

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
      toast({ title: 'Mobile number must be 10 digits', variant: 'destructive' });
      return;
    }
    if (!/^https?:\/\//.test(form.url.trim())) {
      toast({ title: 'Add the PDF link (a Google Drive share link works)', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      await addDoc(collection(db, 'appTickets'), {
        phone,
        name: form.name.trim(),
        type: form.type,
        title: form.title.trim() || 'Train ticket',
        travelDate: form.travelDate,
        url: form.url.trim(),
        createdAt: serverTimestamp(),
      });
      toast({ title: 'Ticket added', description: 'The customer will see it in My Trip in the app.' });
      setForm({ ...form, title: '', url: '' });
    } catch (err) {
      toast({ title: 'Could not save', description: String(err), variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (t: Ticket) => {
    if (!confirm(`Remove ${t.title || 'ticket'} (${t.phone})?`)) return;
    await deleteDoc(doc(db, 'appTickets', t.id));
  };

  const s = cleanPhone(search) || search.toLowerCase();
  const shown = tickets.filter((t) => !['review', 'resolved', 'moved'].includes(t.status || '')).filter((t) => !search || t.phone.includes(s) || (t.name || '').toLowerCase().includes(s) || (t.pnr || '').includes(search.trim()));

  return (
    <div className="flex flex-col min-h-screen bg-muted/20 pb-20 lg:pb-10">
    <AdminHeader />
    <main className="space-y-6 p-4 md:p-8 max-w-4xl w-full">
      <div>
        <h1 className="text-2xl font-black">App Tickets</h1>
        <p className="text-sm text-muted-foreground">
          Train and flight tickets come in from Gmail automatically twice a day. Each passenger is matched to a CRM booking by name + age, and the customer sees their own coach and seat in My Trip. RAC / waiting tickets are checked against live PNR status 3 times a day.
        </p>
      </div>

      <AutoTickets />

      <Card className="rounded-3xl">
        <CardHeader>
          <CardTitle className="text-lg">Purana tareeka: PDF link</CardTitle>
          <CardDescription>Put the PDF on Google Drive, share it as &quot;Anyone with the link&quot; and paste the link here.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={save} className="grid gap-3 md:grid-cols-2">
            <Input placeholder="Customer mobile number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} inputMode="tel" />
            <Input placeholder="Customer name (optional)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input type="date" value={form.travelDate} onChange={(e) => setForm({ ...form, travelDate: e.target.value })} />
            <Input placeholder="Title (e.g. Bhuj → Jammu, Sleeper)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="md:col-span-2" />
            <Input placeholder="PDF link (Google Drive)" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} className="md:col-span-2" />
            <Button type="submit" disabled={saving} className="md:col-span-2">
              {saving ? 'Saving…' : 'Add ticket'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <Input placeholder="Search by number, name or PNR" value={search} onChange={(e) => setSearch(e.target.value)} />
        {shown.length === 0 && <p className="text-sm text-muted-foreground">No tickets yet.</p>}
        <TicketCards tickets={shown} onRemove={remove} />
      </div>
    </main>
    <CrmBottomNavigation />
    </div>
  );
}

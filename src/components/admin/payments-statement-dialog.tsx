'use client';

import * as React from 'react';
import { endOfDay, format, startOfDay, startOfMonth, endOfMonth, subMonths, startOfYear } from 'date-fns';
import { Check, FileDown, FileSpreadsheet, FileText, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import type { PaymentAccount, Transaction } from '@/lib/firebase/payments';
import { buildStatement, downloadStatementExcel, downloadStatementPdf, type StatementOptions } from '@/lib/payments-statement';

const ymd = (d: Date) => format(d, 'yyyy-MM-dd');
const parseYmd = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };

interface Props {
  accounts: PaymentAccount[];
  transactions: Transaction[];
  defaultAccountId?: string;
  children: React.ReactNode;
}

export default function PaymentsStatementDialog({ accounts, transactions, defaultAccountId, children }: Props) {
  const { toast } = useToast();
  const [open, setOpen] = React.useState(false);
  // Only active (not archived) ledgers, latest created first
  const ledgers = React.useMemo(() => {
    const list = accounts.length === 1 ? accounts : accounts.filter(a => !a.archived);
    return [...list].sort((a, b) => (b.timestamp?.toMillis?.() || 0) - (a.timestamp?.toMillis?.() || 0));
  }, [accounts]);
  const [picked, setPicked] = React.useState<Set<string> | null>(defaultAccountId ? new Set([defaultAccountId]) : null); // null = all
  const selected = React.useMemo(() => picked ?? new Set(ledgers.map(a => a.id)), [picked, ledgers]);
  const toggle = (id: string) => setPicked(() => { const n = new Set(selected); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const [mode, setMode] = React.useState<'all' | 'online' | 'cash'>('all');
  const [from, setFrom] = React.useState(ymd(startOfMonth(new Date())));
  const [to, setTo] = React.useState(ymd(new Date()));
  const [busy, setBusy] = React.useState<'pdf' | 'xlsx' | null>(null);

  const presets: { label: string; f: Date; t: Date }[] = React.useMemo(() => {
    const now = new Date();
    const lm = subMonths(now, 1);
    let first = now;
    transactions.forEach(t => { const d = t.timestamp?.toDate?.(); if (d && d < first) first = d; });
    return [
      { label: 'This month', f: startOfMonth(now), t: now },
      { label: 'Last month', f: startOfMonth(lm), t: endOfMonth(lm) },
      { label: 'Last 3 months', f: startOfMonth(subMonths(now, 2)), t: now },
      { label: 'This year', f: startOfYear(now), t: now },
      { label: 'All time', f: first, t: now },
    ];
  }, [transactions]);

  const options: StatementOptions | null = React.useMemo(() => {
    if (!from || !to) return null;
    const f = startOfDay(parseYmd(from)), t = endOfDay(parseYmd(to));
    const ids = ledgers.filter(a => selected.has(a.id)).map(a => a.id);
    const title = ids.length === ledgers.length && ledgers.length > 1
      ? 'All active ledgers'
      : ids.length === 1 ? (ledgers.find(a => a.id === ids[0])?.name || 'Ledger') : `${ids.length} ledgers`;
    return { from: f, to: t, accountIds: ids, mode, title };
  }, [from, to, selected, mode, ledgers]);

  const preview = React.useMemo(() => (options ? buildStatement(accounts, transactions, options) : null), [options, accounts, transactions]);
  const badRange = !!options && options.from > options.to;
  const noLedger = !!options && options.accountIds.length === 0;

  const run = async (kind: 'pdf' | 'xlsx') => {
    if (!options || !preview || badRange || noLedger) return;
    setBusy(kind);
    try {
      if (kind === 'pdf') await downloadStatementPdf(preview, options);
      else await downloadStatementExcel(preview, options);
      toast({ title: 'Statement ready', description: `${kind === 'pdf' ? 'PDF' : 'Excel'} download started.` });
    } catch (e) {
      console.error(e);
      toast({ title: 'Error', description: 'Could not make the statement.', variant: 'destructive' });
    } finally {
      setBusy(null);
    }
  };

  const rs = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
  const chip = 'text-[10px] font-black uppercase tracking-wider px-2.5 py-1.5 rounded-lg border transition-all active:scale-95';

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-sm w-[92%] rounded-[2.5rem] border-none p-6 space-y-1">
        <DialogHeader>
          <DialogTitle className="text-lg font-black text-slate-800 flex items-center gap-2">
            <FileDown className="w-5 h-5 text-emerald-800" /> Statement Download
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-400">Bank-statement style PDF or Excel, kab se kab tak chuno.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <label className="text-xs font-black text-slate-500 uppercase tracking-wider">Ledger / Group</label>
            {ledgers.length === 1 ? (
              <p className="w-full rounded-xl bg-slate-50 font-bold h-11 px-3 text-slate-700 text-sm flex items-center truncate">{ledgers[0].name}</p>
            ) : (
              <div className="rounded-xl bg-slate-50 border border-slate-100">
                <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100">
                  <span className="text-[11px] font-bold text-slate-500">{selected.size} / {ledgers.length} selected</span>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setPicked(null)} className="text-[10px] font-black uppercase text-emerald-800">All</button>
                    <button type="button" onClick={() => setPicked(new Set())} className="text-[10px] font-black uppercase text-rose-600">Clear</button>
                  </div>
                </div>
                <div className="max-h-48 overflow-y-auto p-1.5 space-y-0.5">
                  {ledgers.map(a => {
                    const on = selected.has(a.id);
                    const created = a.timestamp?.toDate?.();
                    return (
                      <button key={a.id} type="button" onClick={() => toggle(a.id)}
                        className={cn('w-full flex items-center gap-2.5 px-2 py-2 rounded-lg text-left transition-colors', on ? 'bg-emerald-50' : 'hover:bg-white')}>
                        <span className={cn('w-4 h-4 rounded-[5px] border-2 flex items-center justify-center shrink-0', on ? 'bg-emerald-800 border-emerald-800' : 'border-slate-300 bg-white')}>
                          {on && <Check className="w-3 h-3 text-white stroke-[3.5px]" />}
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="block text-xs font-bold text-slate-700 truncate">{a.name}</span>
                          {created && <span className="block text-[10px] font-semibold text-slate-400">Created {format(created, 'dd MMM yyyy')}</span>}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-black text-slate-500 uppercase tracking-wider">Period</label>
            <div className="flex flex-wrap gap-1.5">
              {presets.map(p => {
                const on = from === ymd(p.f) && to === ymd(p.t);
                return (
                  <button key={p.label} type="button" onClick={() => { setFrom(ymd(p.f)); setTo(ymd(p.t)); }}
                    className={cn(chip, on ? 'bg-emerald-800 text-white border-emerald-800' : 'bg-white text-slate-500 border-slate-200 hover:text-slate-800')}>
                    {p.label}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div>
                <span className="text-[10px] font-bold text-slate-400">From</span>
                <input type="date" value={from} max={to} onChange={e => setFrom(e.target.value)} className="w-full rounded-xl bg-slate-50 border-none font-semibold h-11 px-3 text-slate-700 text-sm" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400">To</span>
                <input type="date" value={to} min={from} onChange={e => setTo(e.target.value)} className="w-full rounded-xl bg-slate-50 border-none font-semibold h-11 px-3 text-slate-700 text-sm" />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-black text-slate-500 uppercase tracking-wider">Payment Mode</label>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/50">
              {(['all', 'online', 'cash'] as const).map(m => (
                <button key={m} type="button" onClick={() => setMode(m)}
                  className={cn('py-2 text-xs font-black rounded-lg transition-all', mode === m ? 'bg-emerald-800 text-white shadow-xs' : 'text-slate-500 hover:text-slate-800')}>
                  {m === 'all' ? 'All' : m === 'online' ? 'Online' : 'Cash'}
                </button>
              ))}
            </div>
          </div>

          {preview && !badRange && (
            <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-50 rounded-2xl p-3 border border-slate-100">
              <div><span className="block text-[9px] font-black text-slate-400 uppercase">Opening</span><b className="text-slate-800">{rs(preview.opening)}</b></div>
              <div><span className="block text-[9px] font-black text-slate-400 uppercase">Closing</span><b className="text-slate-800">{rs(preview.closing)}</b></div>
              <div><span className="block text-[9px] font-black text-slate-400 uppercase">Cash In</span><b className="text-emerald-800">{rs(preview.totalIn)}</b></div>
              <div><span className="block text-[9px] font-black text-slate-400 uppercase">Cash Out</span><b className="text-rose-600">{rs(preview.totalOut)}</b></div>
              <div className="col-span-2 text-[10px] font-bold text-slate-400">{preview.rows.length} entries</div>
            </div>
          )}
          {noLedger && <p className="text-xs font-bold text-rose-600">Kam se kam ek ledger chuno.</p>}
          {badRange && <p className="text-xs font-bold text-rose-600">From date, To date se pehle honi chahiye.</p>}

          <div className="grid grid-cols-2 gap-3 pt-1">
            <Button type="button" disabled={!!busy || badRange || noLedger} onClick={() => run('pdf')} className="bg-gradient-to-r from-emerald-800 to-emerald-950 text-white font-extrabold h-11 rounded-xl border-none gap-1.5 text-xs">
              {busy === 'pdf' ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />} PDF
            </Button>
            <Button type="button" disabled={!!busy || badRange || noLedger} onClick={() => run('xlsx')} className="bg-[#EF7B10] hover:bg-[#d96d0b] text-white font-extrabold h-11 rounded-xl border-none gap-1.5 text-xs">
              {busy === 'xlsx' ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileSpreadsheet className="w-4 h-4" />} Excel
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

'use client';

import * as React from 'react';
import { endOfDay, format, startOfDay, startOfMonth, endOfMonth, subMonths, startOfYear } from 'date-fns';
import { FileDown, FileSpreadsheet, FileText, Loader2 } from 'lucide-react';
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
  const [ledger, setLedger] = React.useState<string>(defaultAccountId || (accounts.length === 1 ? accounts[0].id : 'active'));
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
    let ids: string[], title: string;
    if (ledger === 'active') { ids = accounts.filter(a => !a.archived).map(a => a.id); title = 'All active ledgers'; }
    else if (ledger === 'all') { ids = accounts.map(a => a.id); title = 'All ledgers (incl. archived)'; }
    else { ids = [ledger]; title = accounts.find(a => a.id === ledger)?.name || 'Ledger'; }
    return { from: f, to: t, accountIds: ids, mode, title };
  }, [from, to, ledger, mode, accounts]);

  const preview = React.useMemo(() => (options ? buildStatement(accounts, transactions, options) : null), [options, accounts, transactions]);
  const badRange = !!options && options.from > options.to;

  const run = async (kind: 'pdf' | 'xlsx') => {
    if (!options || !preview || badRange) return;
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
            {accounts.length === 1 ? (
              <p className="w-full rounded-xl bg-slate-50 font-bold h-11 px-3 text-slate-700 text-sm flex items-center truncate">{accounts[0].name}</p>
            ) : (
            <select value={ledger} onChange={e => setLedger(e.target.value)} className="w-full rounded-xl bg-slate-50 border-none font-semibold h-11 px-3 text-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-800/20">
              <option value="active">All active ledgers</option>
              <option value="all">All ledgers (incl. archived)</option>
              {accounts.map(a => <option key={a.id} value={a.id}>{a.name}{a.archived ? ' (archived)' : ''}</option>)}
            </select>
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
          {badRange && <p className="text-xs font-bold text-rose-600">From date, To date se pehle honi chahiye.</p>}

          <div className="grid grid-cols-2 gap-3 pt-1">
            <Button type="button" disabled={!!busy || badRange} onClick={() => run('pdf')} className="bg-gradient-to-r from-emerald-800 to-emerald-950 text-white font-extrabold h-11 rounded-xl border-none gap-1.5 text-xs">
              {busy === 'pdf' ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />} PDF
            </Button>
            <Button type="button" disabled={!!busy || badRange} onClick={() => run('xlsx')} className="bg-[#EF7B10] hover:bg-[#d96d0b] text-white font-extrabold h-11 rounded-xl border-none gap-1.5 text-xs">
              {busy === 'xlsx' ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileSpreadsheet className="w-4 h-4" />} Excel
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

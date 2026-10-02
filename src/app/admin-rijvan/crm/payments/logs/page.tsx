'use client';

import * as React from 'react';
import AdminHeader from '@/components/admin/admin-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, ArrowLeft, History, IndianRupee, Calendar } from 'lucide-react';
import { collection, query, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { PaymentAccount, Transaction } from '@/lib/firebase/payments';
import CrmBottomNavigation from '@/components/admin/crm-bottom-navigation';
import { format } from 'date-fns';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export default function PaymentLogsPage() {
    const [accounts, setAccounts] = React.useState<PaymentAccount[]>([]);
    const [transactions, setTransactions] = React.useState<Transaction[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [searchQuery, setSearchQuery] = React.useState('');
    const [typeFilter, setTypeFilter] = React.useState<'all' | 'income' | 'expense'>('all');

    React.useEffect(() => {
        setIsLoading(true);
        const accQuery = query(collection(db, 'paymentAccounts'));
        const unsubAccounts = onSnapshot(accQuery, (snapshot) => {
            const allAccounts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PaymentAccount));
            setAccounts(allAccounts);
        }, (error) => {
            console.error("Error fetching accounts for logs:", error);
        });
        
        return () => unsubAccounts();
    }, []);

    React.useEffect(() => {
        const txQuery = query(collection(db, 'transactions'));
        const unsubTx = onSnapshot(txQuery, (snapshot) => {
            const allTx = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Transaction))
                .sort((a, b) => (b.timestamp?.toMillis() || 0) - (a.timestamp?.toMillis() || 0));
            setTransactions(allTx);
            setIsLoading(false);
        }, (err) => {
            console.error("Error fetching transactions for logs:", err);
            setIsLoading(false);
        });
        return () => unsubTx();
    }, []);

    const accountMap = React.useMemo(() => {
        const map: Record<string, string> = {};
        accounts.forEach(acc => {
            map[acc.id] = acc.name;
        });
        return map;
    }, [accounts]);

    const txMap = React.useMemo(() => {
        const map: Record<string, Transaction> = {};
        transactions.forEach(tx => {
            map[tx.id] = tx;
        });
        return map;
    }, [transactions]);

    const groupedLogs = React.useMemo(() => {
        const groupsMap: Map<string, Transaction[]> = new Map();
        
        const filteredTx = transactions.filter(tx => {
            // Filter by transaction type
            if (typeFilter !== 'all' && tx.type !== typeFilter) return false;

            // Filter by search query
            if (!searchQuery.trim()) return true;
            const q = searchQuery.toLowerCase();
            const accName = (accountMap[tx.accountId] || '').toLowerCase();
            const custName = (tx.customerName || '').toLowerCase();
            const desc = (tx.description || '').toLowerCase();
            return accName.includes(q) || custName.includes(q) || desc.includes(q);
        });

        filteredTx.forEach(tx => {
            const dateObj = tx.timestamp 
                ? (typeof tx.timestamp.toDate === 'function' ? tx.timestamp.toDate() : new Date(tx.timestamp as any)) 
                : null;
            
            let groupKey = 'No Date';
            if (dateObj) {
                const today = new Date();
                const yesterday = new Date();
                yesterday.setDate(today.getDate() - 1);
                
                if (dateObj.toDateString() === today.toDateString()) {
                    groupKey = 'Today';
                } else if (dateObj.toDateString() === yesterday.toDateString()) {
                    groupKey = 'Yesterday';
                } else {
                    groupKey = format(dateObj, 'dd MMMM yyyy');
                }
            }
            
            if (!groupsMap.has(groupKey)) {
                groupsMap.set(groupKey, []);
            }
            groupsMap.get(groupKey)!.push(tx);
        });
        
        const list: { dateLabel: string; items: Transaction[] }[] = [];
        groupsMap.forEach((items, dateLabel) => {
            list.push({ dateLabel, items });
        });
        return list;
    }, [transactions, searchQuery, typeFilter, accountMap]);

    const getLogMessage = (tx: Transaction) => {
        const accName = accountMap[tx.accountId] || 'Unknown Ledger';
        const custName = tx.customerName || 'Jerry';
        const amt = tx.amount.toLocaleString('en-IN');
        const mode = tx.paymentMode === 'online' ? 'online' : 'cash';
        
        if (tx.type === 'income') {
            return `"${accName}" me ${custName} ke ₹${amt} add hue (${mode} mode).`;
        } else {
            if (tx.relatedTransactionId && txMap[tx.relatedTransactionId]) {
                const parentTx = txMap[tx.relatedTransactionId];
                const parentCustName = parentTx.customerName || 'Jerry';
                return `"${accName}" me ${custName} ke ₹${amt} deduct hue (${parentCustName} ke payment se).`;
            }
            return `"${accName}" me ${custName} ke ₹${amt} deduct hue (General Expense).`;
        }
    };

    return (
        <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 antialiased font-sans pb-24 max-w-full overflow-x-hidden">
            <AdminHeader />
            <main className="flex-1 p-4 max-w-lg mx-auto w-full space-y-6">
                
                {/* Header Section */}
                <div className="flex items-center gap-3">
                    <Link href="/admin-rijvan/crm/payments">
                        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl hover:bg-slate-100 text-slate-500">
                            <ArrowLeft className="w-5 h-5" />
                        </Button>
                    </Link>
                    <div className="flex flex-col gap-0.5">
                        <span className="text-[10px] font-black tracking-widest text-slate-500 uppercase bg-slate-200/60 px-3 py-1 rounded-full w-fit">
                            SYSTEM LOGS
                        </span>
                        <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-1">Activity History</h1>
                    </div>
                </div>

                {/* Search Bar */}
                <div className="relative w-full">
                    <input 
                        type="text"
                        placeholder="Search by customer, ledger, or description..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full rounded-2xl bg-white border border-slate-150 font-semibold text-xs h-11 px-4 text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-800/10 shadow-3xs"
                    />
                    {searchQuery && (
                        <button 
                            onClick={() => setSearchQuery('')}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-black text-rose-600 hover:text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg active:scale-95 transition-all"
                        >
                            Clear
                        </button>
                    )}
                </div>

                {/* Quick filter tabs */}
                <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200/40 w-full justify-between items-center">
                    {(['all', 'income', 'expense'] as const).map((tab) => (
                        <button
                            key={tab}
                            type="button"
                            onClick={() => setTypeFilter(tab)}
                            className={cn(
                                "flex-1 text-[10px] font-black uppercase tracking-wider py-2 rounded-xl transition-all cursor-pointer text-center",
                                typeFilter === tab 
                                    ? "bg-white text-slate-800 shadow-3xs font-extrabold"
                                    : "text-slate-400 hover:text-slate-600"
                            )}
                        >
                            {tab === 'all' ? 'All Logs' : tab === 'income' ? 'Cash In' : 'Cash Out'}
                        </button>
                    ))}
                </div>

                {/* Logs List */}
                <div className="space-y-3">
                    {isLoading ? (
                        <div className="flex justify-center items-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin text-emerald-800" />
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {groupedLogs.length > 0 ? (
                                groupedLogs.map((group) => (
                                    <div key={group.dateLabel} className="bg-white rounded-[2rem] border border-slate-100 shadow-2xs overflow-hidden">
                                        {/* Day Header */}
                                        <div className="bg-slate-50/75 border-b border-slate-100/60 px-5 py-3 flex items-center justify-between">
                                            <span className="text-xs font-black text-slate-800 tracking-tight flex items-center gap-2">
                                                <Calendar className="w-3.5 h-3.5 text-emerald-800" />
                                                {group.dateLabel}
                                            </span>
                                            <span className="text-[10px] font-black text-slate-400 bg-slate-250/50 px-2 py-0.5 rounded-md">
                                                {group.items.length} {group.items.length === 1 ? 'log' : 'logs'}
                                            </span>
                                        </div>
                                        
                                        {/* Transactions in this Day */}
                                        <div className="divide-y divide-slate-100/70">
                                            {group.items.map((tx) => {
                                                const dateObj = tx.timestamp 
                                                    ? (typeof tx.timestamp.toDate === 'function' ? tx.timestamp.toDate() : new Date(tx.timestamp as any)) 
                                                    : null;
                                                const timeStr = dateObj 
                                                    ? format(dateObj, 'hh:mm a') 
                                                    : '';
                                                const isIncome = tx.type === 'income';

                                                return (
                                                    <div 
                                                        key={tx.id} 
                                                        className={cn(
                                                            "p-4 flex items-start gap-3.5 transition-colors duration-150 hover:bg-slate-50/40",
                                                            isIncome ? "border-l-[3.5px] border-l-emerald-500" : "border-l-[3.5px] border-l-rose-500"
                                                        )}
                                                    >
                                                        <div className={cn(
                                                            "p-1.5 rounded-lg shrink-0 border mt-0.5", 
                                                            isIncome ? 'bg-emerald-50 text-emerald-805 border-emerald-100/40' : 'bg-rose-50/80 text-rose-600 border-rose-100/40'
                                                        )}>
                                                            <IndianRupee className="w-3.5 h-3.5 stroke-[2.2px]" />
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <p className="text-xs font-bold text-slate-700 leading-relaxed">
                                                                {getLogMessage(tx)}
                                                            </p>
                                                            {timeStr && (
                                                                <span className="text-[9px] text-slate-400 font-semibold block mt-0.5">
                                                                    {timeStr}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <Card className="text-center py-12 rounded-[2rem] border border-slate-100 bg-white p-6 shadow-xs">
                                    <CardContent className="p-0 flex flex-col items-center justify-center">
                                        <History className="h-10 w-10 text-slate-300 stroke-[1.5px] bg-slate-50 p-2.5 rounded-full" />
                                        <p className="mt-4 text-xs font-semibold text-slate-400">No logs found yet.</p>
                                    </CardContent>
                                </Card>
                            )}
                        </div>
                    )}
                </div>

            </main>
            <div className="lg:hidden">
                <CrmBottomNavigation />
            </div>
        </div>
    );
}

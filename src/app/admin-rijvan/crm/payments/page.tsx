'use client';

import * as React from 'react';
import AdminHeader from '@/components/admin/admin-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { PlusCircle, Loader2, IndianRupee, Trash2, ArrowUpCircle, ArrowDownCircle, Edit, Calendar, Info, ChevronDown, Check, MoreVertical, Archive, History, Eye, EyeOff, FileDown } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { collection, query, onSnapshot, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { PaymentAccount, Transaction, deleteAccount, deleteTransaction, archiveAccount } from '@/lib/firebase/payments';
import { AccountForm, TransactionForm } from '@/components/admin/payment-forms';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import CrmBottomNavigation from '@/components/admin/crm-bottom-navigation';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import PaymentsStatementDialog from '@/components/admin/payments-statement-dialog';

const TransactionRow = ({ 
    tx, 
    accountName, 
    linkedExpenses, 
    sourceIncome,
    customerBalance
}: { 
    tx: Transaction; 
    accountName: string;
    linkedExpenses?: Transaction[];
    sourceIncome?: Transaction;
    customerBalance?: number;
}) => {
    const { toast } = useToast();
    const isExpense = tx.type === 'expense';
    const [isDetailsOpen, setIsDetailsOpen] = React.useState(false);
    const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
    const [isExpanded, setIsExpanded] = React.useState(false);
    
    const remainingBalance = React.useMemo(() => {
        if (tx.type !== 'income') return 0;
        const totalDeducted = (linkedExpenses || []).reduce((sum, exp) => sum + exp.amount, 0);
        return tx.amount - totalDeducted;
    }, [tx, linkedExpenses]);

     const handleDelete = async () => {
        try {
            await deleteTransaction(tx.id, tx.accountId, tx.amount, tx.type);
            toast({
                title: 'Transaction Deleted',
                description: `The transaction has been successfully deleted and account balance updated.`,
            });
            setIsDeleteDialogOpen(false);
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to delete transaction.',
                variant: 'destructive',
            });
        }
    };

    return (
        <>
            <div 
                onClick={() => setIsDetailsOpen(true)}
                className={cn(
                    "flex flex-col gap-2 p-3 rounded-2xl border transition-all duration-200 hover:shadow-xs cursor-pointer hover:bg-slate-50/20 active:scale-[0.99]", 
                    isExpense 
                        ? 'border-red-50 bg-red-50/10 hover:border-red-100' 
                        : 'border-emerald-50 bg-emerald-50/10 hover:border-emerald-100'
                )}
            >
                <div className="flex items-start justify-between gap-4 w-full">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className={cn("p-2 rounded-xl shrink-0 border", isExpense ? 'bg-rose-50 text-rose-600 border-rose-100/50' : 'bg-emerald-50 text-emerald-800 border-emerald-100/50')}>
                            {isExpense ? <ArrowDownCircle className="w-5 h-5 stroke-[2.2px]" /> : <ArrowUpCircle className="w-5 h-5 stroke-[2.2px]" />}
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-extrabold text-slate-800 text-sm leading-tight truncate">
                                    {tx.customerName || 'Initial Setup'}
                                </span>
                                {customerBalance !== undefined && (
                                    <span className={cn(
                                        "text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md border select-none",
                                        customerBalance >= 0 
                                            ? "bg-emerald-50 text-emerald-700 border-emerald-100/40"
                                            : "bg-rose-50 text-rose-750 border-rose-100/40"
                                    )}>
                                        Bal: ₹{customerBalance.toLocaleString('en-IN')}
                                    </span>
                                )}
                                <span className={cn(
                                    "text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md border select-none",
                                    tx.paymentMode === 'online'
                                        ? "bg-blue-50 text-blue-700 border-blue-100/40"
                                        : "bg-amber-50 text-amber-700 border-amber-100/40"
                                )}>
                                    {tx.paymentMode === 'online' ? 'online' : 'cash'}
                                </span>
                            </div>
                            <p className="text-xs font-semibold text-slate-400 mt-0.5 truncate">{tx.description}</p>
                            
                            {/* Display source income payment details for Cash Out records */}
                            {isExpense && sourceIncome && (
                                <p className="text-[10px] font-bold text-slate-500 mt-1.5 flex items-center gap-1 bg-slate-100/70 border border-slate-200/20 w-fit px-2 py-0.5 rounded-md">
                                    <span className="text-slate-400">Deducted from:</span>
                                    <span>{sourceIncome.customerName || 'Initial Setup'} (₹{sourceIncome.amount.toLocaleString('en-IN')})</span>
                                </p>
                            )}

                            <p className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1 flex-wrap">
                                <span>{accountName}</span>
                                {tx.timestamp && (
                                    <>
                                        <span className="text-slate-300 font-bold">•</span>
                                        <span>{format(tx.timestamp.toDate(), 'PP, p')}</span>
                                    </>
                                )}
                                {linkedExpenses && linkedExpenses.length > 0 && (
                                    <>
                                        <span className="text-slate-300 font-bold">•</span>
                                        <button 
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setIsExpanded(!isExpanded);
                                            }}
                                            className="text-[9px] font-extrabold text-rose-600 hover:text-rose-700 transition-colors flex items-center gap-0.5 active:scale-95 bg-rose-50/50 border border-rose-100/40 px-1.5 py-0.5 rounded-md"
                                        >
                                            {linkedExpenses.length} {linkedExpenses.length === 1 ? 'Deduction' : 'Deductions'}
                                            <ChevronDown className={cn("w-3 h-3 transition-transform duration-200 text-rose-500 shrink-0", isExpanded && "rotate-180")} />
                                        </button>
                                    </>
                                )}
                            </p>
                        </div>
                    </div>
                    <div className="text-right flex flex-col items-end shrink-0">
                        <p className={cn("font-black text-sm tracking-tight", isExpense ? 'text-rose-600' : 'text-emerald-800')}>
                            {isExpense ? '-' : '+'}₹{tx.amount.toLocaleString('en-IN')}
                        </p>
                        {!isExpense && (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    if (linkedExpenses && linkedExpenses.length > 0) {
                                        setIsExpanded(!isExpanded);
                                    }
                                }}
                                disabled={!linkedExpenses || linkedExpenses.length === 0}
                                className={cn(
                                    "text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md border mt-1 select-none flex items-center gap-0.5 transition-all duration-200",
                                    remainingBalance === 0
                                        ? "bg-slate-100 text-slate-500 border-slate-200/50"
                                        : "bg-emerald-50 text-emerald-800 border-emerald-100/50",
                                    linkedExpenses && linkedExpenses.length > 0
                                        ? "cursor-pointer hover:bg-emerald-100/55 hover:border-emerald-200/80 active:scale-95"
                                        : "cursor-default"
                                )}
                            >
                                <span>
                                    {remainingBalance === 0 ? "Fully Used" : `Avl: ₹${remainingBalance.toLocaleString('en-IN')}`}
                                </span>
                                {linkedExpenses && linkedExpenses.length > 0 && (
                                    <ChevronDown className={cn("w-2.5 h-2.5 transition-transform duration-200 shrink-0 text-emerald-700/60", isExpanded && "rotate-180")} />
                                )}
                            </button>
                        )}
                         <div className="flex items-center gap-1 mt-1" onClick={(e) => e.stopPropagation()}>
                            <Button 
                                onClick={() => setIsEditDialogOpen(true)}
                                variant="ghost" 
                                size="icon" 
                                className="h-7 w-7 rounded-lg hover:bg-slate-50 text-slate-400 hover:text-slate-600"
                            >
                                <Edit className="w-3.5 h-3.5" />
                            </Button>

                            <Button 
                                onClick={() => setIsDeleteDialogOpen(true)}
                                variant="ghost" 
                                size="icon" 
                                className="h-7 w-7 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Linked cash outs indentation */}
                {linkedExpenses && linkedExpenses.length > 0 && (
                    <div className={cn(
                        "overflow-hidden transition-all duration-300 ease-in-out pl-11 space-y-1.5 w-full",
                        isExpanded 
                            ? "max-h-[500px] mt-1 pt-2 border-t border-emerald-100/30 opacity-100" 
                            : "max-h-0 mt-0 pt-0 opacity-0 border-t-0 pointer-events-none"
                    )}>
                        {linkedExpenses.map(expense => (
                            <div key={expense.id} className="text-[10px] font-semibold text-slate-500 flex items-center gap-1.5 flex-wrap">
                                <span className="text-rose-500 font-extrabold">↳</span>
                                <span className="text-[8px] font-black uppercase tracking-wider bg-rose-50 border border-rose-100/40 text-rose-700 px-1 py-0.2 rounded-sm shrink-0">
                                    Cash Out
                                </span>
                                <span className="text-slate-400">Deducted:</span>
                                <span className="text-rose-600 font-black">₹{expense.amount.toLocaleString('en-IN')}</span>
                                <span className="text-slate-400 font-bold">({expense.customerName})</span>
                                {expense.description && <span className="text-slate-400 italic font-medium truncate max-w-[130px]">- {expense.description}</span>}
                            </div>
                        ))}
                        
                        {/* Remaining Available Balance Line */}
                        <div className="text-[10px] font-bold text-emerald-800 flex items-center gap-1.5 mt-1 pt-1.5 border-t border-dashed border-emerald-100/30">
                            <span className="text-emerald-600">↳</span>
                            <span className="text-[8px] font-black uppercase tracking-wider bg-emerald-50 border border-emerald-100/40 text-emerald-700 px-1 py-0.2 rounded-sm shrink-0">
                                Balance
                            </span>
                            <span className="text-emerald-700/70">Remaining Available:</span>
                            <span className={cn("font-black", remainingBalance === 0 ? "text-slate-400" : "text-emerald-800")}>
                                ₹{remainingBalance.toLocaleString('en-IN')}
                            </span>
                        </div>
                    </div>
                )}
            </div>

            {/* Premium Details Dialog */}
            <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
                <DialogContent className="max-w-sm w-[90%] rounded-[2.5rem] border-none p-6 space-y-5 animate-in fade-in duration-200">
                    <DialogHeader className="space-y-1">
                        <DialogTitle className="text-xs font-black uppercase tracking-widest text-slate-400">
                            Transaction Details
                        </DialogTitle>
                        <DialogDescription className="text-xs font-bold text-slate-500">
                            {tx.timestamp ? format(tx.timestamp.toDate(), 'PP, p') : 'No Date'}
                        </DialogDescription>
                    </DialogHeader>

                    {/* Center amount block */}
                    <div className="flex flex-col items-center justify-center p-6 bg-slate-50/80 rounded-[2rem] border border-slate-100/40 relative overflow-hidden">
                        <span className={cn(
                            "text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border mb-3 select-none",
                            isExpense
                                ? "bg-red-50 text-red-700 border-red-100/50"
                                : "bg-emerald-50 text-emerald-700 border-emerald-100/50"
                        )}>
                            {isExpense ? 'Cash Outward (Expense)' : 'Cash Inward (Income)'}
                        </span>
                        <h3 className={cn("text-3xl font-black tracking-tight", isExpense ? 'text-rose-600' : 'text-emerald-800')}>
                            {isExpense ? '-' : '+'}₹{tx.amount.toLocaleString('en-IN')}
                        </h3>
                        <p className="text-[10px] text-slate-400 font-extrabold mt-1 uppercase tracking-wider">
                            via {tx.paymentMode === 'online' ? 'Online (UPI/Bank)' : 'Cash (Offline)'}
                        </p>
                    </div>

                    {/* Info items */}
                    <div className="space-y-3.5">
                        <div className="flex flex-col pl-1">
                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Customer Name</span>
                            <span className="text-sm font-extrabold text-slate-800 mt-0.5">{tx.customerName || 'Initial Setup'}</span>
                        </div>
                        
                        <div className="flex flex-col pl-1">
                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Description / Remarks</span>
                            <span className="text-xs font-bold text-slate-600 mt-0.5">{tx.description || 'No description provided'}</span>
                        </div>

                        {isExpense && sourceIncome && (
                            <div className="flex flex-col p-3 bg-rose-50/20 border border-rose-100/50 rounded-2xl">
                                <span className="text-[9px] font-black text-rose-700 uppercase tracking-wider">Deducted From</span>
                                <span className="text-xs font-extrabold text-slate-800 mt-1">
                                    {sourceIncome.customerName || 'Initial Setup'} (₹{sourceIncome.amount.toLocaleString('en-IN')})
                                </span>
                                <span className="text-[10px] text-slate-500 font-medium mt-0.5">{sourceIncome.description}</span>
                            </div>
                        )}

                        {tx.type === 'income' && linkedExpenses && linkedExpenses.length > 0 && (
                            <div className="flex flex-col p-3 bg-emerald-50/20 border border-emerald-100/50 rounded-2xl space-y-2">
                                <div className="flex justify-between items-center">
                                    <span className="text-[9px] font-black text-emerald-800 uppercase tracking-wider">Linked Deductions</span>
                                    <span className="text-[10px] font-black text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md">
                                        Remaining: ₹{remainingBalance.toLocaleString('en-IN')}
                                    </span>
                                </div>
                                <div className="max-h-24 overflow-y-auto space-y-1.5 pr-1">
                                    {linkedExpenses.map(expense => (
                                        <div key={expense.id} className="text-[10px] font-semibold text-slate-600 flex justify-between items-center">
                                            <span className="truncate max-w-[160px]">{expense.customerName} ({expense.description})</span>
                                            <span className="font-extrabold text-rose-600 shrink-0">-₹{expense.amount.toLocaleString('en-IN')}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Footer Actions */}
                    <div className="grid grid-cols-2 gap-3 pt-2">
                        <Button 
                            onClick={() => {
                                setIsDetailsOpen(false);
                                setTimeout(() => setIsEditDialogOpen(true), 150);
                            }}
                            className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold h-11 rounded-xl flex items-center justify-center gap-1.5 text-xs border-none"
                        >
                            <Edit className="w-4 h-4" /> Edit
                        </Button>
                        <Button 
                            onClick={() => {
                                setIsDetailsOpen(false);
                                setTimeout(() => setIsDeleteDialogOpen(true), 150);
                            }}
                            className="bg-rose-600 hover:bg-rose-700 text-white font-extrabold h-11 rounded-xl flex items-center justify-center gap-1.5 text-xs border-none"
                        >
                            <Trash2 className="w-4 h-4" /> Delete
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Controlled Edit Dialog */}
            <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                <DialogContent className="max-w-sm w-[90%] rounded-[2.5rem] border-none p-6">
                    <DialogHeader>
                        <DialogTitle className="text-lg font-black text-slate-800">Edit Transaction</DialogTitle>
                        <DialogDescription className="text-xs text-slate-400">
                            Update transaction amount or payment specifications.
                        </DialogDescription>
                    </DialogHeader>
                    <TransactionForm 
                        accountId={tx.accountId} 
                        type={tx.type} 
                        onSave={() => setIsEditDialogOpen(false)}
                        initialData={tx}
                    />
                </DialogContent>
            </Dialog>

            {/* Controlled Delete Alert Dialog */}
            <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <AlertDialogContent className="rounded-[2rem] max-w-sm w-[90%] border-none p-6">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="text-slate-800 font-extrabold text-base">Delete this transaction?</AlertDialogTitle>
                        <AlertDialogDescription className="text-slate-400 text-xs">
                            This will permanently delete this transaction and update the account balance. This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="mt-4 gap-2">
                        <AlertDialogCancel className="rounded-xl border-slate-100 font-bold text-slate-500 text-xs h-10">Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} className="bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs h-10 border-none">
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

const WhatsAppIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.517 2.266 2.27 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.455L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.625 1.451 5.437.002 9.861-4.416 9.863-9.864.001-2.639-1.03-5.122-2.905-6.999-1.875-1.877-4.374-2.91-7.018-2.911-5.441 0-9.87 4.426-9.873 9.876-.001 1.562.415 3.09 1.202 4.448l-.992 3.613 3.701-.971zm11.367-5.64c-.327-.164-1.938-.957-2.239-1.067-.301-.11-.522-.164-.74.164-.219.328-.849 1.067-1.04 1.286-.192.219-.383.246-.71.082-.327-.164-1.38-.508-2.63-1.623-.972-.867-1.628-1.939-1.819-2.267-.191-.328-.02-.505.143-.668.147-.146.328-.383.493-.574.164-.192.219-.328.328-.547.11-.219.055-.41-.027-.574-.082-.164-.74-1.785-1.014-2.443-.267-.641-.539-.553-.74-.564-.191-.01-.41-.012-.628-.012-.219 0-.574.082-.875.41-.301.328-1.148 1.12-1.148 2.733 0 1.613 1.175 3.172 1.339 3.391.164.219 2.313 3.532 5.6 4.951.782.338 1.392.54 1.868.692.787.25 1.503.214 2.068.13.632-.094 1.938-.792 2.211-1.558.273-.766.273-1.422.191-1.558-.082-.136-.3-.219-.627-.383z"/>
    </svg>
);

const AccountDetailsDialog = ({ account, children }: { account: PaymentAccount, children: React.ReactNode }) => {
    const [transactions, setTransactions] = React.useState<Transaction[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [isIncomeOpen, setIsIncomeOpen] = React.useState(false);
    const [isExpenseOpen, setIsExpenseOpen] = React.useState(false);
    const [paymentModeFilter, setPaymentModeFilter] = React.useState<'all' | 'online' | 'cash'>('all');
    const [searchQuery, setSearchQuery] = React.useState('');
    const [typeFilter, setTypeFilter] = React.useState<'all' | 'income' | 'expense'>('all');
    const { toast } = useToast();

     React.useEffect(() => {
        if (!account.id) return;
        setIsLoading(true);
        const txQuery = query(
            collection(db, 'transactions'),
            where('accountId', '==', account.id),
        );
        
        const unsubTransactions = onSnapshot(txQuery, (snapshot) => {
            const allTransactions = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Transaction))
                .sort((a, b) => {
                    const timeA = a.timestamp ? a.timestamp.toMillis() : 0;
                    const timeB = b.timestamp ? b.timestamp.toMillis() : 0;
                    return timeB - timeA;
                });
            setTransactions(allTransactions);
            setIsLoading(false);
        }, (error) => {
          console.error("Error fetching transactions:", error);
          toast({ title: 'Error', description: 'Could not fetch transactions.', variant: 'destructive'});
          setIsLoading(false);
        });
        
        return () => unsubTransactions();
    }, [account.id, toast]);

    const accountStats = React.useMemo(() => {
        let online = 0;
        let offline = 0;
        transactions.forEach(t => {
            const amt = t.amount || 0;
            const isOnline = t.paymentMode === 'online';
            if (t.type === 'income') {
                if (isOnline) online += amt;
                else offline += amt;
            } else {
                if (isOnline) online -= amt;
                else offline -= amt;
            }
        });
        return { online, offline };
    }, [transactions]);

    const filteredTransactions = React.useMemo(() => {
        return transactions.filter(t => {
            // 1. Payment Mode Filter
            if (paymentModeFilter === 'online' && t.paymentMode !== 'online') return false;
            if (paymentModeFilter === 'cash' && t.paymentMode === 'online') return false;
            
            // 2. Type Filter
            if (typeFilter === 'income' && t.type !== 'income') return false;
            if (typeFilter === 'expense' && t.type !== 'expense') return false;

            // 3. Search Query Filter (customerName or description)
            if (searchQuery.trim() !== '') {
                const queryStr = searchQuery.toLowerCase();
                const custName = (t.customerName || '').toLowerCase();
                const desc = (t.description || '').toLowerCase();
                if (!custName.includes(queryStr) && !desc.includes(queryStr)) return false;
            }

            return true;
        });
    }, [transactions, paymentModeFilter, typeFilter, searchQuery]);

    const linkedExpensesMap = React.useMemo(() => {
        const map: Record<string, Transaction[]> = {};
        transactions.forEach(t => {
            if (t.type === 'expense' && t.relatedTransactionId) {
                if (!map[t.relatedTransactionId]) {
                    map[t.relatedTransactionId] = [];
                }
                map[t.relatedTransactionId].push(t);
            }
        });
        return map;
    }, [transactions]);

    const transactionLookup = React.useMemo(() => {
        const lookup: Record<string, Transaction> = {};
        transactions.forEach(t => {
            lookup[t.id] = t;
        });
        return lookup;
    }, [transactions]);

    const customerBalances = React.useMemo(() => {
        const balances: Record<string, number> = {};
        const txMap: Record<string, Transaction> = {};
        transactions.forEach(t => {
            txMap[t.id] = t;
        });

        // First process incomes
        transactions.forEach(t => {
            if (t.type === 'income') {
                const name = (t.customerName || '').trim().toLowerCase();
                if (name) {
                    balances[name] = (balances[name] || 0) + (t.amount || 0);
                }
            }
        });

        // Second process expenses (deductions)
        transactions.forEach(t => {
            if (t.type === 'expense') {
                const amt = t.amount || 0;
                if (t.relatedTransactionId && txMap[t.relatedTransactionId]) {
                    const sourceTx = txMap[t.relatedTransactionId];
                    const sourceName = (sourceTx.customerName || '').trim().toLowerCase();
                    if (sourceName) {
                        balances[sourceName] = (balances[sourceName] || 0) - amt;
                    }
                } else {
                    const name = (t.customerName || '').trim().toLowerCase();
                    if (name) {
                        balances[name] = (balances[name] || 0) - amt;
                    }
                }
            }
        });
        return balances;
    }, [transactions]);

    const handleShareWhatsApp = () => {
        const online = accountStats.online;
        const offline = accountStats.offline;
        
        let report = `*📒 LEDGER REPORT: ${account.name.toUpperCase()}*\n`;
        if (account.remarks) {
            report += `_${account.remarks}_\n`;
        }
        report += `\n*💰 Available Balance:* ₹${account.currentBalance.toLocaleString('en-IN')}\n`;
        report += `*🟢 Online Net:* ₹${online.toLocaleString('en-IN')}\n`;
        report += `*🟡 Cash Net:* ₹${offline.toLocaleString('en-IN')}\n`;
        if (account.initialAmount > 0) {
            report += `*💵 Initial Amount:* ₹${account.initialAmount.toLocaleString('en-IN')}\n`;
        }
        report += `\n----------------------------------\n`;
        report += `*📜 TRANSACTION HISTORY*\n`;
        report += `----------------------------------\n\n`;

        if (transactions.length === 0) {
            report += `_No transactions recorded yet._\n`;
        } else {
            report += transactions.map((t, idx) => {
                const dateStr = t.timestamp ? format(t.timestamp.toDate(), 'dd MMM yyyy, p') : 'No Date';
                const typeLabel = t.type === 'income' ? '🟢 CASH IN' : '🔴 CASH OUT';
                const amountVal = `₹${t.amount.toLocaleString('en-IN')}`;
                const mode = t.paymentMode ? `[${t.paymentMode.toUpperCase()}]` : '[CASH]';
                
                let details = `${idx + 1}. *${t.customerName || 'Initial Setup'}* (${typeLabel})\n`;
                details += `   *Amount:* ${amountVal} ${mode}\n`;
                details += `   *Date:* ${dateStr}`;
                if (t.description) {
                    details += `\n   *Desc:* _${t.description}_`;
                }

                // Linked deductions (Cash Outs) for Income card
                const linked = linkedExpensesMap[t.id];
                if (t.type === 'income' && linked && linked.length > 0) {
                    details += `\n   *Deductions:*`;
                    linked.forEach(exp => {
                        details += `\n     ↳ 🔴 ₹${exp.amount.toLocaleString('en-IN')} (${exp.customerName})${exp.description ? ` - _${exp.description}_` : ''}`;
                    });
                    const totalDeducted = linked.reduce((sum, exp) => sum + exp.amount, 0);
                    const rem = t.amount - totalDeducted;
                    details += `\n     ↳ 🔑 *Available:* ₹${rem.toLocaleString('en-IN')}`;
                }

                // Expense card linking back
                if (t.type === 'expense' && t.relatedTransactionId && transactionLookup[t.relatedTransactionId]) {
                    const source = transactionLookup[t.relatedTransactionId];
                    details += `\n   ↳ _Deducted from: ${source.customerName || 'Initial Setup'} (₹${source.amount.toLocaleString('en-IN')})_`;
                }
                
                return details;
            }).join('\n\n');
        }

        report += `\n\n----------------------------------\n`;
        report += `_Generated on: ${format(new Date(), 'dd MMM yyyy, p')}_\n`;
        report += `Shared via *Sanazari Tourism* 🏔️`;

        const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(report)}`;
        window.open(whatsappUrl, '_blank');
    };

    return (
        <Dialog>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="max-w-md w-[92%] h-[88vh] flex flex-col p-0 gap-0 rounded-[2.5rem] border-none overflow-hidden animate-in fade-in duration-200">
                 <DialogHeader className="p-5 border-b border-slate-100 shrink-0 relative pr-36">
                    <DialogTitle className="truncate text-lg font-black text-slate-800 leading-snug">{account.name}</DialogTitle>
                    <DialogDescription className="truncate text-xs font-semibold text-slate-400 mt-1">{account.remarks || 'No remarks added'}</DialogDescription>
                    <div className="absolute right-12 top-5 flex items-center gap-1.5">
                    <PaymentsStatementDialog accounts={[account]} transactions={transactions} defaultAccountId={account.id}>
                        <button
                            className="flex items-center gap-1.5 bg-orange-50 hover:bg-orange-100 text-[#EF7B10] px-2.5 py-1.5 rounded-xl border border-orange-100/60 transition-all active:scale-95 cursor-pointer"
                            title="Download statement (PDF / Excel)"
                        >
                            <FileDown className="w-3.5 h-3.5" />
                        </button>
                    </PaymentsStatementDialog>
                    <button
                        onClick={handleShareWhatsApp}
                        className="flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 hover:text-emerald-800 px-2.5 py-1.5 rounded-xl border border-emerald-100/50 transition-all active:scale-95 shadow-3xs cursor-pointer animate-in fade-in duration-300"
                        title="Share Ledger on WhatsApp"
                    >
                        <WhatsAppIcon className="w-3.5 h-3.5 fill-current text-emerald-600" />
                        <span className="text-[10px] font-black uppercase tracking-wider hidden sm:inline">Share</span>
                    </button>
                    </div>
                 </DialogHeader>
                 
                <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-slate-50/50">
                     {/* Net Balance & Online/Offline summary card */}
                     <div className="space-y-3">
                         <div className="bg-white p-4 rounded-[2rem] border border-slate-100 shadow-2xs">
                             <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Available Balance</span>
                             <h3 className="text-3xl font-black text-slate-900 tracking-tight mt-1">₹{account.currentBalance.toLocaleString('en-IN')}</h3>
                              {account.initialAmount > 0 && (
                                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-1.5">
                                      Initial Amount: ₹{account.initialAmount.toLocaleString('en-IN')}
                                  </p>
                              )}
                         </div>

                         {/* Mode Breakdown Row */}
                          <div className="grid grid-cols-2 gap-3">
                               <button 
                                   type="button"
                                   onClick={() => setPaymentModeFilter(prev => prev === 'online' ? 'all' : 'online')}
                                   className={cn(
                                       "bg-white p-3.5 rounded-2xl border text-left transition-all duration-200 active:scale-[0.97] cursor-pointer shadow-3xs hover:shadow-2xs w-full relative overflow-hidden",
                                       paymentModeFilter === 'online'
                                           ? "border-blue-500 ring-2 ring-blue-500/20 bg-blue-50/10"
                                           : "border-slate-100 hover:border-slate-200"
                                   )}
                               >
                                   <div className="flex items-center justify-between w-full">
                                       <span className={cn(
                                           "text-[8px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider block transition-all",
                                           paymentModeFilter === 'online' ? "bg-blue-600 text-white animate-pulse" : "text-blue-600 bg-blue-50"
                                       )}>
                                           Online Bal
                                       </span>
                                       {paymentModeFilter === 'online' && (
                                           <Check className="w-3.5 h-3.5 text-blue-600 stroke-[3px] animate-in zoom-in duration-200" />
                                       )}
                                   </div>
                                   <span className="text-sm font-black text-slate-800 block mt-2">₹{accountStats.online.toLocaleString('en-IN')}</span>
                               </button>
                               
                               <button 
                                   type="button"
                                   onClick={() => setPaymentModeFilter(prev => prev === 'cash' ? 'all' : 'cash')}
                                   className={cn(
                                       "bg-white p-3.5 rounded-2xl border text-left transition-all duration-200 active:scale-[0.97] cursor-pointer shadow-3xs hover:shadow-2xs w-full relative overflow-hidden",
                                       paymentModeFilter === 'cash'
                                           ? "border-amber-500 ring-2 ring-amber-500/20 bg-amber-50/10"
                                           : "border-slate-100 hover:border-slate-200"
                                   )}
                               >
                                   <div className="flex items-center justify-between w-full">
                                       <span className={cn(
                                           "text-[8px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider block transition-all",
                                           paymentModeFilter === 'cash' ? "bg-amber-700 text-white animate-pulse" : "text-amber-700 bg-amber-50"
                                       )}>
                                           Cash Bal
                                       </span>
                                       {paymentModeFilter === 'cash' && (
                                           <Check className="w-3.5 h-3.5 text-amber-700 stroke-[3px] animate-in zoom-in duration-200" />
                                       )}
                                   </div>
                                   <span className="text-sm font-black text-slate-800 block mt-2">₹{accountStats.offline.toLocaleString('en-IN')}</span>
                               </button>
                          </div>
                     </div>

                     {/* Action Controls */}
                     <div className="grid grid-cols-2 gap-3 shrink-0">
                        <Dialog open={isIncomeOpen} onOpenChange={setIsIncomeOpen}>
                            <DialogTrigger asChild>
                                <Button className="bg-emerald-800 hover:bg-emerald-950 text-white font-extrabold h-11 px-4 rounded-xl shadow-md shadow-emerald-800/10 flex items-center justify-center gap-1.5 transition-all text-xs border-none">
                                    <PlusCircle className="w-4 h-4 stroke-[2.5px]" /> Cash In
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-sm w-[90%] rounded-[2.5rem] border-none p-6">
                                <DialogHeader>
                                    <DialogTitle className="text-lg font-black text-slate-800">Record Cash In (Income)</DialogTitle>
                                    <DialogDescription className="text-xs text-slate-400">Add an incoming payment to this ledger.</DialogDescription>
                                </DialogHeader>
                                <TransactionForm accountId={account.id} type="income" onSave={() => setIsIncomeOpen(false)} />
                            </DialogContent>
                        </Dialog>

                         <Dialog open={isExpenseOpen} onOpenChange={setIsExpenseOpen}>
                            <DialogTrigger asChild>
                                <Button className="bg-rose-600 hover:bg-rose-700 text-white font-extrabold h-11 px-4 rounded-xl shadow-md shadow-rose-600/10 flex items-center justify-center gap-1.5 transition-all text-xs border-none">
                                    <PlusCircle className="w-4 h-4 stroke-[2.5px]" /> Cash Out
                                </Button>
                            </DialogTrigger>
                             <DialogContent className="max-w-sm w-[90%] rounded-[2.5rem] border-none p-6">
                                <DialogHeader>
                                    <DialogTitle className="text-lg font-black text-slate-800">Record Cash Out (Expense)</DialogTitle>
                                    <DialogDescription className="text-xs text-slate-400">Add an outgoing expense or payment to this ledger.</DialogDescription>
                                </DialogHeader>
                                <TransactionForm accountId={account.id} type="expense" onSave={() => setIsExpenseOpen(false)} />
                            </DialogContent>
                        </Dialog>
                    </div>

                    {/* Transaction History List */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between pl-1 pr-0.5">
                            <h2 className="text-xs font-black uppercase text-slate-400 tracking-widest leading-none">Ledger History</h2>
                            {(paymentModeFilter !== 'all' || typeFilter !== 'all' || searchQuery !== '') && (
                                <button 
                                    onClick={() => {
                                        setPaymentModeFilter('all');
                                        setTypeFilter('all');
                                        setSearchQuery('');
                                    }}
                                    className="text-[9px] font-black uppercase tracking-wider text-rose-600 hover:text-rose-700 bg-rose-50 border border-rose-100/40 px-1.5 py-0.5 rounded-md cursor-pointer active:scale-95 transition-all"
                                >
                                    Clear Filters
                                </button>
                            )}
                        </div>

                        {/* Search & Filter Controls Card */}
                        <div className="bg-white p-3 rounded-2xl border border-slate-100 shadow-3xs space-y-2.5">
                            {/* Search Input */}
                            <input 
                                type="text"
                                placeholder="Search customer or description..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full rounded-xl bg-slate-50 border-none font-semibold text-xs h-9 px-3 text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-800/20"
                            />

                            {/* Type Tabs & Payment Mode Options */}
                            <div className="flex flex-wrap gap-2 items-center justify-between">
                                {/* Type Tab Buttons */}
                                <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200/40">
                                    {(['all', 'income', 'expense'] as const).map((tab) => (
                                        <button
                                            key={tab}
                                            type="button"
                                            onClick={() => setTypeFilter(tab)}
                                            className={cn(
                                                "text-[9px] font-black uppercase tracking-wider px-2 py-1 rounded-md transition-all cursor-pointer",
                                                typeFilter === tab 
                                                    ? "bg-white text-slate-800 shadow-3xs font-extrabold"
                                                    : "text-slate-500 hover:text-slate-800"
                                            )}
                                        >
                                            {tab === 'all' ? 'All' : tab === 'income' ? 'Cash In' : 'Cash Out'}
                                        </button>
                                    ))}
                                </div>

                                {/* Mode Select Option */}
                                <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200/40">
                                    {(['all', 'online', 'cash'] as const).map((mode) => (
                                        <button
                                            key={mode}
                                            type="button"
                                            onClick={() => setPaymentModeFilter(mode)}
                                            className={cn(
                                                "text-[9px] font-black uppercase tracking-wider px-2 py-1 rounded-md transition-all cursor-pointer",
                                                paymentModeFilter === mode 
                                                    ? "bg-white text-slate-800 shadow-3xs font-extrabold"
                                                    : "text-slate-500 hover:text-slate-800"
                                            )}
                                        >
                                            {mode === 'all' ? 'All Modes' : mode === 'online' ? 'Online' : 'Cash'}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                        {isLoading ? (
                             <div className="flex justify-center items-center py-12">
                                <Loader2 className="h-8 w-8 animate-spin text-emerald-800" />
                            </div>
                        ) : (
                            <div className="space-y-2.5">
                                {filteredTransactions.length > 0 ? (
                                    filteredTransactions.map(tx => {
                                        const cName = (tx.customerName || '').trim().toLowerCase();
                                        const customerBalance = cName ? customerBalances[cName] : undefined;
                                        return (
                                            <TransactionRow 
                                                key={tx.id} 
                                                tx={tx} 
                                                accountName={account.name} 
                                                linkedExpenses={linkedExpensesMap[tx.id]}
                                                sourceIncome={tx.relatedTransactionId ? transactionLookup[tx.relatedTransactionId] : undefined}
                                                customerBalance={customerBalance}
                                            />
                                        );
                                    })
                                ) : (
                                    paymentModeFilter !== 'all' ? (
                                        <div className="text-center py-10 bg-white rounded-3xl border border-slate-100 p-6 shadow-3xs animate-in fade-in duration-200">
                                            <span className="text-2xl block mb-1">🔍</span>
                                            <p className="text-xs font-bold text-slate-400">No {paymentModeFilter} transactions found.</p>
                                            <button 
                                                onClick={() => setPaymentModeFilter('all')}
                                                className="text-[10px] font-black uppercase text-blue-600 hover:text-blue-700 mt-2.5 bg-blue-50 px-2.5 py-1.5 rounded-md border border-blue-100/50 cursor-pointer active:scale-95 transition-all"
                                            >
                                                Show All Transactions
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="text-center py-10 bg-white rounded-3xl border border-slate-100 p-6">
                                            <span className="text-2xl block mb-1">📒</span>
                                            <p className="text-xs font-semibold text-slate-400">No transactions recorded yet.</p>
                                        </div>
                                    )
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}

const AccountCard = ({ account, index, hideAmounts = false }: { account: PaymentAccount, index: number, hideAmounts?: boolean }) => {
    const { toast } = useToast();
    const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);

    const handleDelete = async () => {
        try {
            await deleteAccount(account.id);
            toast({
                title: 'Account Deleted',
                description: `The account "${account.name}" and all its transactions have been deleted.`,
            });
            setIsDeleteDialogOpen(false);
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to delete account.',
                variant: 'destructive',
            });
        }
    };
    
    return (
        <>
            <AccountDetailsDialog account={account}>
                <Card className={cn(
                    "shadow-xs hover:shadow-md transition-all cursor-pointer rounded-[2rem] overflow-hidden active:scale-[0.99] group border",
                    index % 2 === 0
                        ? "bg-white border-slate-200/80 hover:border-emerald-800/25"
                        : "bg-emerald-50/15 border-emerald-800/25 hover:border-emerald-800/40"
                )}>
                    <CardHeader className="flex flex-row items-start justify-between pb-2 p-5">
                        <div className="min-w-0 flex-1">
                            <CardTitle className="text-sm font-black text-slate-800 truncate leading-snug group-hover:text-emerald-800 transition-colors flex items-center gap-2">
                                <span>{account.name}</span>
                                {account.archived && (
                                    <span className="text-[8px] font-black text-slate-400 bg-slate-100 border border-slate-200/50 px-1.5 py-0.5 rounded-md uppercase shrink-0">
                                        Archived
                                    </span>
                                )}
                            </CardTitle>
                            <CardDescription className="text-xs font-semibold text-slate-400 truncate mt-0.5">
                                {account.remarks || 'No remarks'}
                            </CardDescription>
                        </div>
                        
                        <div className="flex items-center shrink-0 -mr-2 -mt-1.5" onClick={(e) => e.stopPropagation()}>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className="text-slate-400 hover:text-slate-650 hover:bg-slate-50 h-8 w-8 rounded-xl">
                                        <MoreVertical className="w-4 h-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="rounded-2xl border border-slate-100 bg-white shadow-md p-1.5 min-w-[145px]">
                                    <DropdownMenuItem onClick={() => setIsEditDialogOpen(true)} className="rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer p-2 border-none">
                                        <Edit className="w-3.5 h-3.5 text-slate-400" />
                                        Edit Account
                                    </DropdownMenuItem>
                                    
                                    <DropdownMenuItem 
                                        onClick={async () => {
                                            try {
                                                await archiveAccount(account.id, !account.archived);
                                                toast({
                                                    title: account.archived ? 'Account Restored' : 'Account Archived',
                                                    description: `The account "${account.name}" has been ${account.archived ? 'restored' : 'archived'}.`,
                                                });
                                            } catch (err) {
                                                toast({
                                                    title: 'Error',
                                                    description: 'Failed to update account archive status.',
                                                    variant: 'destructive'
                                                });
                                            }
                                        }}
                                        className="rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer p-2 border-none"
                                    >
                                        <Archive className="w-3.5 h-3.5 text-slate-400" />
                                        {account.archived ? 'Unarchive' : 'Archive'}
                                    </DropdownMenuItem>
                                    
                                    <DropdownMenuSeparator className="bg-slate-100 my-1" />
                                    
                                    <DropdownMenuItem onClick={() => setIsDeleteDialogOpen(true)} className="rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer p-2 border-none">
                                        <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                                        Delete Account
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </CardHeader>
                    <CardContent className="px-5 pb-5 pt-0">
                        <div className="flex justify-between items-end mt-2">
                            <div>
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Balance</span>
                                <p className="text-2xl font-black text-slate-800 tracking-tight">{hideAmounts ? '₹ ••••••' : `₹${account.currentBalance.toLocaleString('en-IN')}`}</p>
                            </div>
                            {!hideAmounts && account.initialAmount > 0 && (
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50 border px-2 py-0.5 rounded-md shrink-0 mb-1">
                                    Initial: ₹{account.initialAmount.toLocaleString('en-IN')}
                                </p>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </AccountDetailsDialog>

            {/* Controlled modals placed outside details trigger wrapper context to prevent bubbling conflicts */}
            <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                <DialogContent className="max-w-sm w-[90%] rounded-[2.5rem] border-none p-6" onClick={(e) => e.stopPropagation()}>
                    <DialogHeader>
                        <DialogTitle className="text-lg font-black text-slate-800">Edit Account</DialogTitle>
                        <DialogDescription className="text-xs text-slate-400">Update parameters for "{account.name}".</DialogDescription>
                    </DialogHeader>
                    <AccountForm onSave={() => setIsEditDialogOpen(false)} initialData={account} />
                </DialogContent>
            </Dialog>

            <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <AlertDialogContent onClick={(e) => e.stopPropagation()} className="rounded-[2rem] max-w-sm w-[90%] border-none p-6">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="text-slate-800 font-extrabold text-base">Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription className="text-slate-400 text-xs">
                            This will permanently delete the account "{account.name}" and all its transactions. This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="mt-4 gap-2">
                        <AlertDialogCancel className="rounded-xl border-slate-100 font-bold text-slate-500 text-xs h-10">Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} className="bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs h-10 border-none">
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
};

export default function AdminPaymentsPage() {
    const [accounts, setAccounts] = React.useState<PaymentAccount[]>([]);
    const [transactions, setTransactions] = React.useState<Transaction[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [isAddAccountOpen, setIsAddAccountOpen] = React.useState(false);
    // Stats hide/show: UI only, saved on this device (default hidden)
    const [showStats, setShowStats] = React.useState(false);

    React.useEffect(() => {
        try { setShowStats(localStorage.getItem('crmPaymentsShowStats') === '1'); } catch {}
    }, []);

    const toggleStats = () => {
        setShowStats(prev => {
            const next = !prev;
            try { localStorage.setItem('crmPaymentsShowStats', next ? '1' : '0'); } catch {}
            return next;
        });
    };

    React.useEffect(() => {
        setIsLoading(true);
        const accQuery = query(collection(db, 'paymentAccounts'));

        const unsubAccounts = onSnapshot(accQuery, (snapshot) => {
            const allAccounts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PaymentAccount))
                .sort((a, b) => (b.timestamp?.toMillis() || 0) - (a.timestamp?.toMillis() || 0));
            setAccounts(allAccounts);
            setIsLoading(false);
        }, (error) => {
          console.error("Error fetching accounts:", error);
          setIsLoading(false);
        });
        
        return () => {
            unsubAccounts();
        };
    }, []);

    React.useEffect(() => {
        const txQuery = query(collection(db, 'transactions'));
        const unsubTx = onSnapshot(txQuery, (snapshot) => {
            const allTx = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Transaction));
            setTransactions(allTx);
        }, (err) => {
            console.error("Error fetching transactions:", err);
        });
        return () => unsubTx();
    }, []);

    const totals = React.useMemo(() => {
        let online = 0;
        let offline = 0;
        const activeAccountIds = new Set(
            accounts.filter(a => !a.archived).map(a => a.id)
        );

        transactions.forEach(t => {
            if (!activeAccountIds.has(t.accountId)) return;
            const amt = t.amount || 0;
            const isOnline = t.paymentMode === 'online';
            if (t.type === 'income') {
                if (isOnline) online += amt;
                else offline += amt;
            } else {
                if (isOnline) online -= amt;
                else offline -= amt;
            }
        });
        return { online, offline };
    }, [transactions, accounts]);
    
    const totalBalance = React.useMemo(() => {
        return accounts
            .filter(account => !account.archived)
            .reduce((acc, account) => acc + account.currentBalance, 0);
    }, [accounts]);

    return (
        <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 antialiased font-sans pb-24 max-w-full overflow-x-hidden">
            <AdminHeader />
            <main className="flex-1 p-4 max-w-lg mx-auto w-full space-y-6">
                {/* Elegant Dashboard Title */}
                <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-black tracking-widest text-emerald-800 uppercase bg-emerald-50 px-3 py-1 rounded-full w-fit">
                        CRM LEDGER
                    </span>
                    <div className="flex items-center justify-between mt-1 w-full gap-4">
                        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Payments Dashboard</h1>
                        <div className="flex items-center gap-2 shrink-0">
                            <Button variant="outline" size="icon" onClick={toggleStats} className="h-10 w-10 rounded-2xl border-slate-200/80 hover:bg-slate-50 text-slate-500 hover:text-emerald-800" title={showStats ? 'Hide statistics' : 'Show statistics'} aria-label={showStats ? 'Hide statistics' : 'Show statistics'}>
                                {showStats ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </Button>
                            <Link href="/admin-rijvan/crm/payments/logs">
                                <Button variant="outline" size="icon" className="h-10 w-10 rounded-2xl border-slate-200/80 hover:bg-slate-50 text-slate-500 hover:text-emerald-800" title="Activity Logs">
                                    <History className="w-5 h-5" />
                                </Button>
                            </Link>
                            <Link href="/admin-rijvan/crm/payments/archive">
                                <Button variant="outline" size="icon" className="h-10 w-10 rounded-2xl border-slate-200/80 hover:bg-slate-50 text-slate-500 hover:text-emerald-800" title="Archived Ledgers">
                                    <Archive className="w-5 h-5" />
                                </Button>
                            </Link>
                        </div>
                    </div>
                    <p className="text-xs font-semibold text-slate-400">Track digital cashflows, online/offline splits, and total revenue.</p>
                </div>

                {/* Premium iOS style balance metrics cards */}
                {!showStats ? (
                    <button type="button" onClick={toggleStats} className="w-full flex items-center justify-between gap-3 bg-gradient-to-tr from-emerald-800 to-emerald-950 text-white px-5 py-4 rounded-[2rem] shadow-md active:scale-[0.99] transition-all">
                        <span className="flex flex-col items-start">
                            <span className="text-[10px] font-bold text-emerald-300 uppercase tracking-widest">Statistics hidden</span>
                            <span className="text-lg font-black tracking-widest mt-0.5">₹ ••••••</span>
                        </span>
                        <span className="flex items-center gap-1.5 text-[11px] font-bold bg-white/10 px-3 py-1.5 rounded-full">
                            <Eye className="w-4 h-4" /> Show
                        </span>
                    </button>
                ) : (
                <div className="grid grid-cols-1 gap-3">
                    {/* Combined Balance Card */}
                    <div className="bg-gradient-to-tr from-emerald-800 to-emerald-950 p-5 rounded-[2rem] text-white shadow-xl flex flex-col justify-between h-36 relative overflow-hidden group active:scale-[0.99] transition-all duration-200">
                        <div className="absolute right-4 bottom-4 text-white/5 group-hover:scale-110 transition-transform duration-300 pointer-events-none">
                            <IndianRupee className="w-24 h-24 stroke-[1px]" />
                        </div>
                        <div>
                            <span className="text-[10px] font-bold text-emerald-300 uppercase tracking-widest bg-white/10 px-3 py-1 rounded-full w-fit">
                                Combined Net Balance
                            </span>
                        </div>
                        <div className="mt-4">
                            <h3 className="text-3xl font-black tracking-tight">₹{totalBalance.toLocaleString('en-IN')}</h3>
                            <p className="text-[10px] text-emerald-200/70 font-semibold mt-0.5">Total active Kashmir Packages ledger</p>
                        </div>
                    </div>

                    {/* Online and Offline Side-by-Side Cards */}
                    <div className="grid grid-cols-2 gap-3">
                        {/* Online Collection Card */}
                        <div className="bg-white p-4 rounded-[2rem] border border-slate-100 shadow-sm flex flex-col justify-between h-28 hover:shadow-md transition-all active:scale-[0.99]">
                            <span className="text-[9px] font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md uppercase tracking-wider w-fit">
                                Online Net
                            </span>
                            <div>
                                <h4 className="text-lg font-black text-slate-800 tracking-tight">₹{totals.online.toLocaleString('en-IN')}</h4>
                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">UPI / Bank</p>
                            </div>
                        </div>

                        {/* Offline (Cash) Collection Card */}
                        <div className="bg-white p-4 rounded-[2rem] border border-slate-100 shadow-sm flex flex-col justify-between h-28 hover:shadow-md transition-all active:scale-[0.99]">
                            <span className="text-[9px] font-black text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md uppercase tracking-wider w-fit">
                                Cash (Offline)
                            </span>
                            <div>
                                <h4 className="text-lg font-black text-slate-800 tracking-tight">₹{totals.offline.toLocaleString('en-IN')}</h4>
                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Physical Cash</p>
                            </div>
                        </div>
                    </div>
                </div>
                )}

                {/* Add Account Modal Trigger */}
                <Dialog open={isAddAccountOpen} onOpenChange={setIsAddAccountOpen}>
                    <DialogTrigger asChild>
                        <Button className="w-full bg-white hover:bg-slate-50 border border-slate-200/80 hover:border-slate-300 text-slate-700 font-extrabold h-12 rounded-2xl shadow-xs flex items-center justify-center gap-1.5 transition-all text-xs">
                            <PlusCircle className="w-4 h-4 text-emerald-800 stroke-[2.5px]" />
                            Add Payment Account
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-sm w-[90%] rounded-[2.5rem] border-none p-6">
                        <DialogHeader>
                            <DialogTitle className="text-lg font-black text-slate-800">Add Payment Account</DialogTitle>
                            <DialogDescription className="text-xs text-slate-400">Create a new ledger for tracking custom package collections.</DialogDescription>
                        </DialogHeader>
                        <AccountForm onSave={() => setIsAddAccountOpen(false)} />
                    </DialogContent>
                </Dialog>

                {/* Bank-statement style export */}
                <PaymentsStatementDialog accounts={accounts} transactions={transactions}>
                    <Button className="w-full -mt-3 bg-white hover:bg-orange-50/60 border border-orange-200/80 text-slate-700 font-extrabold h-12 rounded-2xl shadow-xs flex items-center justify-center gap-1.5 transition-all text-xs">
                        <FileDown className="w-4 h-4 text-[#EF7B10] stroke-[2.5px]" />
                        Statement Download (PDF / Excel)
                    </Button>
                </PaymentsStatementDialog>

                {/* Accounts list section */}
                <div className="space-y-3">
                    <h2 className="text-xs font-black uppercase text-slate-400 tracking-widest pl-1">Payment Ledgers</h2>
                    {isLoading ? (
                        <div className="flex justify-center items-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin text-emerald-800" />
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {accounts.filter(acc => !acc.archived).length > 0 ? (
                                accounts.filter(acc => !acc.archived).map((acc, index) => <AccountCard key={acc.id} account={acc} index={index} hideAmounts={!showStats} />)
                            ) : (
                                <Card className="text-center py-12 rounded-[2rem] border border-slate-100 bg-white shadow-xs p-6">
                                    <CardContent className="p-0">
                                        <IndianRupee className="mx-auto h-12 w-12 text-slate-300 stroke-[1.5px] bg-slate-50 p-2.5 rounded-full" />
                                        <p className="mt-4 text-xs font-semibold text-slate-400">No active payment accounts yet. Click "Add Payment Account" to start.</p>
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

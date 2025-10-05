
'use client';

import * as React from 'react';
import AdminHeader from '@/components/admin/admin-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { PlusCircle, Loader2, IndianRupee, Trash2, ArrowUpCircle, ArrowDownCircle, Edit } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { collection, query, onSnapshot, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { PaymentAccount, Transaction, deleteAccount, deleteTransaction } from '@/lib/firebase/payments';
import { AccountForm, TransactionForm } from '@/components/admin/payment-forms';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import CrmBottomNavigation from '@/components/admin/crm-bottom-navigation';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

const TransactionRow = ({ tx, accountName }: { tx: Transaction; accountName: string }) => {
    const { toast } = useToast();
    const isExpense = tx.type === 'expense';
    const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
    
     const handleDelete = async () => {
        try {
            await deleteTransaction(tx.id, tx.accountId, tx.amount, tx.type);
            toast({
                title: 'Transaction Deleted',
                description: `The transaction has been successfully deleted and account balance updated.`,
            });
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to delete transaction.',
                variant: 'destructive',
            });
        }
    };

    return (
        <div className="flex items-start justify-between gap-4 p-2.5 rounded-lg border bg-muted/30">
            <div className="flex items-center gap-3">
                <div className={cn("p-1.5 rounded-full", isExpense ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600')}>
                    {isExpense ? <ArrowDownCircle className="w-4 h-4" /> : <ArrowUpCircle className="w-4 h-4" />}
                </div>
                <div className="flex-1">
                    <p className="font-semibold text-sm leading-tight">{tx.description}</p>
                    <p className="text-xs text-muted-foreground">{accountName}</p>
                     {tx.timestamp && <p className="text-xs text-muted-foreground mt-0.5">{format(tx.timestamp.toDate(), 'PP, p')}</p>}
                </div>
            </div>
            <div className="text-right flex flex-col items-end">
                <p className={cn("font-bold text-base", isExpense ? 'text-red-600' : 'text-green-600')}>
                    {isExpense ? '-' : '+'}₹{tx.amount.toLocaleString('en-IN')}
                </p>
                 <div className="flex items-center mt-0.5">
                    <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                        <DialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground">
                                <Edit className="w-3 h-3" />
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-xs w-[90%] rounded-2xl">
                            <DialogHeader>
                                <DialogTitle>Edit Transaction</DialogTitle>
                            </DialogHeader>
                            <TransactionForm 
                                accountId={tx.accountId} 
                                type={tx.type} 
                                onSave={() => setIsEditDialogOpen(false)}
                                initialData={tx}
                            />
                        </DialogContent>
                    </Dialog>
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground">
                                <Trash2 className="w-3 h-3" />
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Delete this transaction?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This will permanently delete this transaction and update the account balance. This action cannot be undone.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
            </div>
        </div>
    );
}

const AccountDetailsDialog = ({ account, children }: { account: PaymentAccount, children: React.ReactNode }) => {
    const [transactions, setTransactions] = React.useState<Transaction[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [isIncomeOpen, setIsIncomeOpen] = React.useState(false);
    const [isExpenseOpen, setIsExpenseOpen] = React.useState(false);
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


    return (
        <Dialog>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="max-w-md w-[90%] h-[85vh] flex flex-col p-0 gap-0 rounded-2xl">
                 <DialogHeader className="p-4 border-b">
                    <DialogTitle className="truncate">{account.name}</DialogTitle>
                    <DialogDescription className="truncate">{account.remarks}</DialogDescription>
                 </DialogHeader>
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                     <Card>
                        <CardHeader>
                            <CardDescription>Current Balance</CardDescription>
                            <CardTitle className="text-3xl">₹{account.currentBalance.toLocaleString('en-IN')}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-xs text-muted-foreground">
                                Initial Amount: ₹{account.initialAmount.toLocaleString('en-IN')}
                            </p>
                        </CardContent>
                    </Card>
                     <div className="grid grid-cols-2 gap-4">
                        <Dialog open={isIncomeOpen} onOpenChange={setIsIncomeOpen}>
                            <DialogTrigger asChild>
                                <Button variant="outline" className="bg-green-50 text-green-700 border-green-200 hover:bg-green-100 hover:text-green-800">
                                    <PlusCircle className="mr-2 h-4 w-4" /> Cash In
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-xs w-[90%] rounded-2xl">
                                <DialogHeader>
                                    <DialogTitle>Add Income</DialogTitle>
                                </DialogHeader>
                                <TransactionForm accountId={account.id} type="income" onSave={() => setIsIncomeOpen(false)} />
                            </DialogContent>
                        </Dialog>
                         <Dialog open={isExpenseOpen} onOpenChange={setIsExpenseOpen}>
                            <DialogTrigger asChild>
                                <Button variant="outline" className="bg-red-50 text-red-700 border-red-200 hover:bg-red-100 hover:text-red-800">
                                <PlusCircle className="mr-2 h-4 w-4" /> Cash Out
                                </Button>
                            </DialogTrigger>
                             <DialogContent className="max-w-xs w-[90%] rounded-2xl">
                                <DialogHeader>
                                    <DialogTitle>Add Expense</DialogTitle>
                                </DialogHeader>
                                <TransactionForm accountId={account.id} type="expense" onSave={() => setIsExpenseOpen(false)} />
                            </DialogContent>
                        </Dialog>
                    </div>

                    <div>
                        <h2 className="text-base font-bold mb-2">Recent Transactions</h2>
                        {isLoading ? (
                             <div className="flex justify-center items-center py-8">
                                <Loader2 className="h-8 w-8 animate-spin" />
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {transactions.length > 0 ? (
                                    transactions.map(tx => (
                                        <TransactionRow key={tx.id} tx={tx} accountName={account.name} />
                                    ))
                                ) : (
                                    <p className="text-muted-foreground text-center py-8">No transactions recorded yet.</p>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}

const AccountCard = ({ account }: { account: PaymentAccount }) => {
    const { toast } = useToast();
    const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);

    const handleDelete = async (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        try {
            await deleteAccount(account.id);
            toast({
                title: 'Account Deleted',
                description: `The account "${account.name}" and all its transactions have been deleted.`,
            });
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to delete account.',
                variant: 'destructive',
            });
        }
    };
    
    return (
        <AccountDetailsDialog account={account}>
            <Card className="hover:bg-card/95 transition-shadow cursor-pointer">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <div>
                        <CardTitle className="text-base font-bold truncate">{account.name}</CardTitle>
                        <CardDescription>{account.remarks || 'No remarks'}</CardDescription>
                    </div>
                     <div className="flex items-center -mr-2">
                        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                            <DialogTrigger asChild onClick={(e) => e.stopPropagation()}>
                                <Button variant="ghost" size="icon" className="text-muted-foreground h-8 w-8">
                                    <Edit className="w-4 h-4" />
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-sm w-[90%] rounded-2xl">
                                <DialogHeader>
                                    <DialogTitle>Edit Account</DialogTitle>
                                    <DialogDescription>Update the details for "{account.name}".</DialogDescription>
                                </DialogHeader>
                                <AccountForm onSave={() => setIsEditDialogOpen(false)} initialData={account} />
                            </DialogContent>
                        </Dialog>
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="text-destructive h-8 w-8" onClick={(e) => { e.stopPropagation(); }}>
                                    <Trash2 className="w-4 h-4" />
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        This will permanently delete the account "{account.name}" and all its transactions. This action cannot be undone.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="flex justify-between items-center">
                        <p className="text-2xl font-bold">₹{account.currentBalance.toLocaleString('en-IN')}</p>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                        Initial: ₹{account.initialAmount.toLocaleString('en-IN')}
                    </p>
                </CardContent>
            </Card>
        </AccountDetailsDialog>
    );
};


export default function AdminPaymentsPage() {
    const [accounts, setAccounts] = React.useState<PaymentAccount[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [isAddAccountOpen, setIsAddAccountOpen] = React.useState(false);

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
    
    const totalBalance = React.useMemo(() => {
        return accounts.reduce((acc, account) => acc + account.currentBalance, 0);
    }, [accounts]);

    return (
        <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
            <AdminHeader />
            <main className="flex-1 p-4 md:p-6 space-y-6">
                <div className="flex justify-between items-center">
                    <h1 className="text-2xl font-bold">Payments</h1>
                     {!isLoading && (
                        <div className="bg-primary/10 text-primary font-bold p-2 px-4 rounded-full">
                           <span className="text-sm">Avl. Balance:</span> ₹{totalBalance.toLocaleString('en-IN')}
                        </div>
                    )}
                </div>
                
                <Dialog open={isAddAccountOpen} onOpenChange={setIsAddAccountOpen}>
                    <DialogTrigger asChild>
                        <Button className="w-full"><PlusCircle className="mr-2 h-4 w-4" /> Add Account</Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-sm w-[90%] rounded-2xl">
                        <DialogHeader>
                            <DialogTitle>Add New Payment Account</DialogTitle>
                            <DialogDescription>Create a new ledger for incoming payments.</DialogDescription>
                        </DialogHeader>
                        <AccountForm onSave={() => setIsAddAccountOpen(false)} />
                    </DialogContent>
                </Dialog>

                {isLoading ? (
                    <div className="flex justify-center items-center py-8">
                        <Loader2 className="h-8 w-8 animate-spin" />
                    </div>
                ) : (
                    <div className="space-y-4">
                        {accounts.length > 0 ? (
                            accounts.map(acc => <AccountCard key={acc.id} account={acc} />)
                        ) : (
                            <Card className="col-span-1 text-center py-8">
                                <CardContent>
                                    <IndianRupee className="mx-auto h-10 w-10 text-muted-foreground" />
                                    <p className="mt-4 text-sm text-muted-foreground">No payment accounts yet. Click "Add Account" to start.</p>
                                </CardContent>
                            </Card>
                        )}
                    </div>
                )}

            </main>
            <CrmBottomNavigation />
        </div>
    );
}

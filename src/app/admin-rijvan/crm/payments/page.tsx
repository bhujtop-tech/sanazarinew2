
'use client';

import * as React from 'react';
import AdminHeader from '@/components/admin/admin-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { PlusCircle, Loader2, IndianRupee, Trash2, ChevronRight } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { PaymentAccount, deleteAccount } from '@/lib/firebase/payments';
import { AccountForm } from '@/components/admin/payment-forms';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import CrmBottomNavigation from '@/components/admin/crm-bottom-navigation';
import Link from 'next/link';

const AccountCard = ({ account }: { account: PaymentAccount }) => {
    const { toast } = useToast();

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
        <Card className="hover:bg-card/95 transition-shadow">
          <Link href={`/admin-rijvan/crm/payments/${account.id}`} className="contents">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                    <CardTitle className="text-base font-bold truncate">{account.name}</CardTitle>
                    <CardDescription>{account.remarks || 'No remarks'}</CardDescription>
                </div>
                <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="flex justify-between items-center">
                    <p className="text-2xl font-bold">₹{account.currentBalance.toLocaleString('en-IN')}</p>
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="text-destructive h-8 w-8" onClick={(e) => e.stopPropagation()}>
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
                 <p className="text-xs text-muted-foreground mt-1">
                    Initial: ₹{account.initialAmount.toLocaleString('en-IN')}
                </p>
            </CardContent>
           </Link>
        </Card>
    );
};


export default function AdminPaymentsPage() {
    const [accounts, setAccounts] = React.useState<PaymentAccount[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [isAddAccountOpen, setIsAddAccountOpen] = React.useState(false);

    React.useEffect(() => {
        setIsLoading(true);
        const accQuery = query(collection(db, 'paymentAccounts'), orderBy('timestamp', 'desc'));

        const unsubAccounts = onSnapshot(accQuery, (snapshot) => {
            const allAccounts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PaymentAccount));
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

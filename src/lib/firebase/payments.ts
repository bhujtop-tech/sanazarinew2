
import { db } from '@/lib/firebase';
import { collection, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, Timestamp, runTransaction, writeBatch, query, where, getDocs } from 'firebase/firestore';

export interface PaymentAccount {
  id: string;
  name: string;
  remarks?: string;
  initialAmount: number;
  currentBalance: number;
  timestamp: Timestamp;
  archived?: boolean;
}

export interface Transaction {
    id: string;
    accountId: string;
    customerName?: string;
    paymentMode?: 'online' | 'offline';
    description: string;
    amount: number;
    type: 'income' | 'expense';
    timestamp: Timestamp;
    relatedTransactionId?: string;
}

const accountsCollection = collection(db, 'paymentAccounts');
const transactionsCollection = collection(db, 'transactions');

// Add a new Payment Account (e.g., a new tour package payment)
export async function addAccount(name: string, initialAmount: number, remarks: string): Promise<void> {
  const accountData = {
    name,
    remarks,
    initialAmount,
    currentBalance: initialAmount,
    timestamp: serverTimestamp(),
  };
  const accountDocRef = await addDoc(accountsCollection, accountData);
  
  // Also create an initial income transaction
  if (initialAmount > 0) {
      const transactionData = {
          accountId: accountDocRef.id,
          description: `Initial payment for ${name}`,
          customerName: 'Initial Account Setup',
          paymentMode: 'offline' as const,
          amount: initialAmount,
          type: 'income' as const,
          timestamp: serverTimestamp(),
      };
      await addDoc(transactionsCollection, transactionData);
  }
}

// Update a Payment Account's details (name, remarks)
export async function updateAccount(accountId: string, newData: { name: string; remarks?: string }): Promise<void> {
  const accountDocRef = doc(db, 'paymentAccounts', accountId);
  try {
    await updateDoc(accountDocRef, {
      name: newData.name,
      remarks: newData.remarks || '',
    });
  } catch (error) {
    console.error("Error updating account: ", error);
    throw new Error("Failed to update account details.");
  }
}

// Add a new transaction (income or expense)
export async function addTransaction(
  accountId: string, 
  description: string, 
  amount: number, 
  type: 'income' | 'expense',
  customerName?: string,
  paymentMode?: 'online' | 'offline',
  relatedTransactionId?: string,
  when?: Date
): Promise<void> {
    const accountDocRef = doc(db, 'paymentAccounts', accountId);

    try {
        await runTransaction(db, async (transaction) => {
            const accountDoc = await transaction.get(accountDocRef);
            if (!accountDoc.exists()) {
                throw "Account does not exist!";
            }

            const oldBalance = accountDoc.data().currentBalance;
            const newBalance = type === 'income' ? oldBalance + amount : oldBalance - amount;
            
            transaction.update(accountDocRef, { currentBalance: newBalance });

            const newTransactionRef = doc(collection(db, 'transactions'));
            transaction.set(newTransactionRef, {
                accountId,
                description,
                amount,
                type,
                customerName: customerName || '',
                paymentMode: paymentMode || 'offline',
                relatedTransactionId: relatedTransactionId || '',
                timestamp: when ? Timestamp.fromDate(when) : serverTimestamp(),
            });
        });
    } catch (e) {
        console.error("Transaction failed: ", e);
        throw new Error("Failed to add transaction.");
    }
}

// Update a transaction and adjust the account balance
export async function updateTransaction(
  transactionId: string,
  accountId: string,
  newData: { description: string; amount: number; customerName?: string; paymentMode?: 'online' | 'offline'; relatedTransactionId?: string; when?: Date }
): Promise<void> {
  const accountDocRef = doc(db, 'paymentAccounts', accountId);
  const transactionDocRef = doc(db, 'transactions', transactionId);

  try {
    await runTransaction(db, async (transaction) => {
      const transactionDoc = await transaction.get(transactionDocRef);
      const accountDoc = await transaction.get(accountDocRef);

      if (!transactionDoc.exists() || !accountDoc.exists()) {
        throw "Transaction or Account does not exist!";
      }

      const oldTransactionData = transactionDoc.data() as Transaction;
      const oldAmount = oldTransactionData.amount;
      const transactionType = oldTransactionData.type;

      // Calculate the difference to adjust the balance
      const amountDifference = newData.amount - oldAmount;
      
      const oldBalance = accountDoc.data().currentBalance;
      let newBalance;
      if (transactionType === 'income') {
        newBalance = oldBalance + amountDifference;
      } else { // expense
        newBalance = oldBalance - amountDifference;
      }
      
      transaction.update(accountDocRef, { currentBalance: newBalance });
      transaction.update(transactionDocRef, {
        description: newData.description,
        amount: newData.amount,
        customerName: newData.customerName || '',
        paymentMode: newData.paymentMode || 'offline',
        relatedTransactionId: newData.relatedTransactionId || '',
        ...(newData.when ? { timestamp: Timestamp.fromDate(newData.when) } : {}),
      });
    });
  } catch (e) {
    console.error("Transaction update failed: ", e);
    throw new Error("Failed to update transaction.");
  }
}

// Delete a Payment Account and all its transactions
export async function deleteAccount(accountId: string): Promise<void> {
    const batch = writeBatch(db);

    // 1. Delete the account document
    const accountDocRef = doc(db, 'paymentAccounts', accountId);
    batch.delete(accountDocRef);

    // 2. Find and delete all associated transactions
    const q = query(transactionsCollection, where("accountId", "==", accountId));
    const querySnapshot = await getDocs(q);
    querySnapshot.forEach((doc) => {
        batch.delete(doc.ref);
    });

    await batch.commit();
}


// Delete a single transaction and revert the balance
export async function deleteTransaction(transactionId: string, accountId: string, amount: number, type: 'income' | 'expense'): Promise<void> {
    const accountDocRef = doc(db, 'paymentAccounts', accountId);
    const transactionDocRef = doc(db, 'transactions', transactionId);

    try {
         await runTransaction(db, async (transaction) => {
            const accountDoc = await transaction.get(accountDocRef);
            if (!accountDoc.exists()) {
                // If account was deleted, just delete the transaction
                 transaction.delete(transactionDocRef);
                 return;
            }

            const oldBalance = accountDoc.data().currentBalance;
            // Revert the operation: if it was income, subtract; if expense, add back.
            const newBalance = type === 'income' ? oldBalance - amount : oldBalance + amount;
            
            transaction.update(accountDocRef, { currentBalance: newBalance });
            transaction.delete(transactionDocRef);
        });
    } catch (e) {
        console.error("Transaction deletion failed: ", e);
        throw new Error("Failed to delete transaction.");
    }
}

// Archive or unarchive a Payment Account
export async function archiveAccount(accountId: string, archived: boolean = true): Promise<void> {
  const accountDocRef = doc(db, 'paymentAccounts', accountId);
  try {
    await updateDoc(accountDocRef, { archived });
  } catch (error) {
    console.error("Error archiving account: ", error);
    throw new Error("Failed to archive account.");
  }
}


    
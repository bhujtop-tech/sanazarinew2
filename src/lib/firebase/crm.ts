
import { db } from '@/lib/firebase';
import { collection, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, Timestamp } from 'firebase/firestore';

export type CustomerStatus = 'New' | 'Contacted' | 'Converted' | 'Lost';
export type InterestLevel = 'Low' | 'Mid' | 'High';
export type TravelMode = 'Group' | 'Private' | 'Train' | 'Flight';

export interface Customer {
  id: string;
  // Basic Info
  name: string;
  whatsappNumber: string;
  location: string; // Village/City
  
  // Inquiry Details
  interestedTour: string;
  interestLevel: InterestLevel;
  travelDate?: Date | null;
  travelMode: TravelMode;
  members: string; // e.g., "4m-5m"
  
  // Tracking
  status: CustomerStatus;
  followUpNeeded: boolean;
  followUpNotes?: string;
  notes?: string; // General notes from original inquiry
  timestamp: Date;
}

export type NewCustomerData = Omit<Customer, 'id' | 'timestamp'> & {
  timestamp: ReturnType<typeof serverTimestamp>;
  travelDate?: Date | Timestamp | null;
};

const crmCollection = collection(db, 'crm');

// Add a new customer
export async function addCustomer(customerData: Omit<NewCustomerData, 'timestamp'>) {
  try {
    const dataToSave: NewCustomerData = {
      ...customerData,
      timestamp: serverTimestamp(),
    };
    const docRef = await addDoc(crmCollection, dataToSave);
    return docRef.id;
  } catch (error) {
    console.error("Error adding customer: ", error);
    throw new Error('Failed to add customer');
  }
}

// Update an existing customer
export async function updateCustomer(customerId: string, customerData: Partial<Omit<Customer, 'id' | 'timestamp'>>) {
  try {
    const customerDoc = doc(db, 'crm', customerId);
    await updateDoc(customerDoc, customerData);
  } catch (error) {
    console.error("Error updating customer: ", error);
    throw new Error('Failed to update customer');
  }
}

// Delete a customer
export async function deleteCustomer(customerId: string) {
  try {
    const customerDoc = doc(db, 'crm', customerId);
    await deleteDoc(customerDoc);
  } catch (error) {
    console.error("Error deleting customer: ", error);
    throw new Error('Failed to delete customer');
  }
}

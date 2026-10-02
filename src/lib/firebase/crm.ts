
import { db } from '@/lib/firebase';
import { collection, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, Timestamp, arrayUnion } from 'firebase/firestore';

export type CustomerStatus = 'New' | 'Contacted' | 'Converted' | 'Lost' | 'Confirmed' | 'Completed';
export type InterestLevel = 'Low' | 'Mid' | 'High';
export type TravelMode = 'Group' | 'Private' | 'Train' | 'Flight';

export interface FollowUp {
  note: string;
  timestamp: Timestamp;
}

export interface Customer {
  id: string;
  // Basic Info
  name: string;
  whatsappNumber: string;
  location: string; // Village/City
  
  // Inquiry Details
  interestedTour: string;
  interestLevel: InterestLevel;
  travelDate?: Timestamp | null;
  travelMode: TravelMode;
  members: string; // e.g., "4m-5m"
  
  // Tracking
  status: CustomerStatus;
  followUpNeeded: boolean;
  followUps: FollowUp[];
  notes?: string; // General notes from original inquiry
  timestamp: Timestamp;

  // Management
  folderId?: string;
  source: 'app' | 'manual' | 'ai_quotation';
  paymentDetails?: {
    totalAmount: number;
    advancePaid: number;
    balanceDue: number;
    dueDate?: any;
    status: 'pending' | 'partially_paid' | 'fully_paid';
  };
  nextFollowUpDate?: Timestamp | null;
}

export type NewCustomerData = Omit<Customer, 'id' | 'timestamp'> & {
  timestamp: ReturnType<typeof serverTimestamp>;
  travelDate?: Date | Timestamp | null;
};

const crmCollection = collection(db, 'crm');

// Add a new customer
export async function addCustomer(customerData: Omit<NewCustomerData, 'timestamp' | 'followUps'>) {
  try {
    const dataToSave: NewCustomerData = {
      ...customerData,
      followUps: [], // Initialize with an empty array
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
export async function updateCustomer(customerId: string, customerData: Partial<Omit<Customer, 'id' | 'timestamp' | 'followUps'>>) {
  try {
    const customerDoc = doc(db, 'crm', customerId);
    await updateDoc(customerDoc, customerData);
  } catch (error) {
    console.error("Error updating customer: ", error);
    throw new Error('Failed to update customer');
  }
}

// Add a new follow-up note to a customer
export async function addFollowUp(customerId: string, note: string) {
  try {
    const customerDoc = doc(db, 'crm', customerId);
    const newFollowUp: FollowUp = {
      note,
      timestamp: Timestamp.now(),
    };
    await updateDoc(customerDoc, {
      followUps: arrayUnion(newFollowUp)
    });
  } catch (error) {
    console.error("Error adding follow-up: ", error);
    throw new Error('Failed to add follow-up note');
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

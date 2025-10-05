
import { db } from '@/lib/firebase';
import { collection, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, Timestamp, arrayUnion } from 'firebase/firestore';

export interface VehicleRate {
  vehicleType: string;
  rate: string; // e.g., "2500/day" or "12/km"
}

export interface FollowUp {
  note: string;
  timestamp: Timestamp;
}

export interface Cab {
  id: string;
  name: string; // Vendor name
  location: string;
  imageUrl: string;
  contactPerson?: string;
  contactNumber: string;
  notes?: string;
  vehicleRates: VehicleRate[];
  followUps: FollowUp[];
  timestamp: Timestamp;
}

export type NewCabData = Omit<Cab, 'id' | 'timestamp'> & {
  timestamp: ReturnType<typeof serverTimestamp>;
};

const cabsCollection = collection(db, 'cabs');

// Add a new cab vendor
export async function addCab(cabData: Omit<NewCabData, 'timestamp' | 'followUps'>): Promise<string> {
  try {
    const dataToSave: NewCabData = {
      ...cabData,
      followUps: [],
      timestamp: serverTimestamp(),
    };
    const docRef = await addDoc(cabsCollection, dataToSave);
    return docRef.id;
  } catch (error) {
    console.error("Error adding cab vendor: ", error);
    throw new Error('Failed to add cab vendor');
  }
}

// Update an existing cab vendor
export async function updateCab(cabId: string, cabData: Partial<Omit<Cab, 'id' | 'timestamp' | 'followUps'>>): Promise<void> {
  try {
    const cabDoc = doc(db, 'cabs', cabId);
    await updateDoc(cabDoc, cabData);
  } catch (error) {
    console.error("Error updating cab vendor: ", error);
    throw new Error('Failed to update cab vendor');
  }
}

// Add a new follow-up note to a cab vendor
export async function addCabFollowUp(cabId: string, note: string) {
  try {
    const cabDoc = doc(db, 'cabs', cabId);
    const newFollowUp: FollowUp = {
      note,
      timestamp: Timestamp.now(),
    };
    await updateDoc(cabDoc, {
      followUps: arrayUnion(newFollowUp)
    });
  } catch (error) {
    console.error("Error adding cab follow-up: ", error);
    throw new Error('Failed to add cab follow-up note');
  }
}

// Delete a cab vendor
export async function deleteCab(cabId: string): Promise<void> {
  try {
    const cabDoc = doc(db, 'cabs', cabId);
    await deleteDoc(cabDoc);
  } catch (error) {
    console.error("Error deleting cab vendor: ", error);
    throw new Error('Failed to delete cab vendor');
  }
}

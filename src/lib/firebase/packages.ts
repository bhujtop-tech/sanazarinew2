
import { db } from '@/lib/firebase';
import { collection, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, Timestamp, getDoc } from 'firebase/firestore';

export interface ItineraryItem {
  day: number;
  title: string;
  details: string;
}

export interface Package {
  id: string;
  name: string;
  subtitle: string;
  duration: string;
  groupSize: string;
  price: string;
  image: string;
  imageHint?: string;
  offer?: string;
  about: string;
  itinerary: ItineraryItem[];
  gallery: string[];
  inclusions: string[];
  exclusions: string[];
  timestamp: Timestamp;
}

export type NewPackageData = Omit<Package, 'id' | 'timestamp'> & {
  timestamp: ReturnType<typeof serverTimestamp>;
};

const packagesCollection = collection(db, 'packages');

// Add a new package
export async function addPackage(packageData: Omit<NewPackageData, 'timestamp'>): Promise<string> {
  try {
    const dataToSave: NewPackageData = {
      ...packageData,
      timestamp: serverTimestamp(),
    };
    const docRef = await addDoc(packagesCollection, dataToSave);
    return docRef.id;
  } catch (error) {
    console.error("Error adding package: ", error);
    throw new Error('Failed to add package');
  }
}

// Update an existing package
export async function updatePackage(packageId: string, packageData: Partial<Omit<Package, 'id' | 'timestamp'>>): Promise<void> {
  try {
    const packageDoc = doc(db, 'packages', packageId);
    await updateDoc(packageDoc, packageData);
  } catch (error) {
    console.error("Error updating package: ", error);
    throw new Error('Failed to update package');
  }
}

// Delete a package
export async function deletePackage(packageId: string): Promise<void> {
  try {
    const packageDoc = doc(db, 'packages', packageId);
    await deleteDoc(packageDoc);
  } catch (error) {
    console.error("Error deleting package: ", error);
    throw new Error('Failed to delete package');
  }
}

// Duplicate a package
export async function duplicatePackage(packageId: string): Promise<string> {
  try {
    const packageDocRef = doc(db, 'packages', packageId);
    const packageSnap = await getDoc(packageDocRef);

    if (!packageSnap.exists()) {
      throw new Error("Package not found");
    }

    const originalData = packageSnap.data() as Omit<Package, 'id' | 'timestamp'>;

    const duplicatedData = {
      ...originalData,
      name: `[Copy] ${originalData.name}`,
    };

    // Use the existing addPackage function which handles the timestamp
    return await addPackage(duplicatedData);

  } catch (error) {
    console.error("Error duplicating package: ", error);
    throw new Error('Failed to duplicate package');
  }
}

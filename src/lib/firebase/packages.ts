
import { db } from '@/lib/firebase';
import { collection, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, Timestamp, getDoc, writeBatch, query, where, getDocs } from 'firebase/firestore';

function transformGoogleDriveUrl(url: string): string {
  if (!url || !url.includes('drive.google.com')) {
    return url;
  }
  const regex = /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/;
  const match = url.match(regex);
  if (match && match[1]) {
    const fileId = match[1];
    return `https://lh3.googleusercontent.com/d/${fileId}`;
  }
  return url;
}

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
  isFeatured?: boolean;
  specialNote?: string;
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
      image: transformGoogleDriveUrl(packageData.image),
      gallery: packageData.gallery.map(transformGoogleDriveUrl),
      isFeatured: false, // Default to not featured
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
    const dataToUpdate = { ...packageData };
    if (dataToUpdate.image) {
        dataToUpdate.image = transformGoogleDriveUrl(dataToUpdate.image);
    }
    if (dataToUpdate.gallery) {
        dataToUpdate.gallery = dataToUpdate.gallery.map(transformGoogleDriveUrl);
    }
    
    const packageDoc = doc(db, 'packages', packageId);
    await updateDoc(packageDoc, dataToUpdate);
  } catch (error) {
    console.error("Error updating package: ", error);
    throw new Error('Failed to update package');
  }
}

// Set a package as featured (and un-feature others)
export async function setFeaturedPackage(packageId: string, featuredStatus: boolean): Promise<void> {
    const batch = writeBatch(db);
    
    // 1. If we are setting a new package as featured, first un-feature all others.
    if (featuredStatus) {
        const q = query(packagesCollection, where("isFeatured", "==", true));
        const querySnapshot = await getDocs(q);
        querySnapshot.forEach((document) => {
            batch.update(document.ref, { isFeatured: false });
        });
    }

    // 2. Set the isFeatured status for the target package.
    const packageDoc = doc(db, 'packages', packageId);
    batch.update(packageDoc, { isFeatured: featuredStatus });

    // 3. Commit the batch write.
    await batch.commit();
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
      isFeatured: false, // Duplicates are never featured by default
      name: `[Copy] ${originalData.name}`,
    };

    // Use the existing addPackage function which handles the timestamp
    return await addPackage(duplicatedData);

  } catch (error) {
    console.error("Error duplicating package: ", error);
    throw new Error('Failed to duplicate package');
  }
}

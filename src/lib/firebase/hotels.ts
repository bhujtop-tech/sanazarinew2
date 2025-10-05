
import { db } from '@/lib/firebase';
import { collection, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, Timestamp } from 'firebase/firestore';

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

export type HotelCategory = '1-Star' | '2-Star' | '3-Star' | '4-Star' | '5-Star' | 'Other';

export interface Hotel {
  id: string;
  name: string;
  location: string;
  imageUrl: string;
  category: HotelCategory;
  contactPerson?: string;
  contactNumber: string;
  notes?: string;
  timestamp: Timestamp;
}

export type NewHotelData = Omit<Hotel, 'id' | 'timestamp'> & {
  timestamp: ReturnType<typeof serverTimestamp>;
};

const hotelsCollection = collection(db, 'hotels');

// Add a new hotel
export async function addHotel(hotelData: Omit<NewHotelData, 'timestamp'>): Promise<string> {
  try {
    const dataToSave: NewHotelData = {
      ...hotelData,
      imageUrl: transformGoogleDriveUrl(hotelData.imageUrl),
      timestamp: serverTimestamp(),
    };
    const docRef = await addDoc(hotelsCollection, dataToSave);
    return docRef.id;
  } catch (error) {
    console.error("Error adding hotel: ", error);
    throw new Error('Failed to add hotel');
  }
}

// Update an existing hotel
export async function updateHotel(hotelId: string, hotelData: Partial<Omit<Hotel, 'id' | 'timestamp'>>): Promise<void> {
  try {
    const dataToUpdate = { ...hotelData };
    if (dataToUpdate.imageUrl) {
        dataToUpdate.imageUrl = transformGoogleDriveUrl(dataToUpdate.imageUrl);
    }
    const hotelDoc = doc(db, 'hotels', hotelId);
    await updateDoc(hotelDoc, dataToUpdate);
  } catch (error) {
    console.error("Error updating hotel: ", error);
    throw new Error('Failed to update hotel');
  }
}

// Delete a hotel
export async function deleteHotel(hotelId: string): Promise<void> {
  try {
    const hotelDoc = doc(db, 'hotels', hotelId);
    await deleteDoc(hotelDoc);
  } catch (error) {
    console.error("Error deleting hotel: ", error);
    throw new Error('Failed to delete hotel');
  }
}

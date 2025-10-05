
import { db } from '@/lib/firebase';
import { collection, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, Timestamp, arrayUnion } from 'firebase/firestore';

export interface RoomRate {
  roomType: string;
  rate: string;
}

export type HotelCategory = '1-Star' | '2-Star' | '3-Star' | '4-Star' | '5-Star' | 'Other';

export interface FollowUp {
  note: string;
  timestamp: Timestamp;
}

export interface Hotel {
  id: string;
  name: string;
  location: string;
  imageUrl: string;
  category: HotelCategory;
  contactPerson?: string;
  contactNumber: string;
  notes?: string;
  roomRates: RoomRate[];
  followUps: FollowUp[];
  timestamp: Timestamp;
}

export type NewHotelData = Omit<Hotel, 'id' | 'timestamp'> & {
  timestamp: ReturnType<typeof serverTimestamp>;
};

const hotelsCollection = collection(db, 'hotels');

// Add a new hotel
export async function addHotel(hotelData: Omit<NewHotelData, 'timestamp' | 'followUps'>): Promise<string> {
  try {
    const dataToSave: NewHotelData = {
      ...hotelData,
      followUps: [],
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
export async function updateHotel(hotelId: string, hotelData: Partial<Omit<Hotel, 'id' | 'timestamp' | 'followUps'>>): Promise<void> {
  try {
    const dataToUpdate = { ...hotelData };
    const hotelDoc = doc(db, 'hotels', hotelId);
    await updateDoc(hotelDoc, dataToUpdate);
  } catch (error) {
    console.error("Error updating hotel: ", error);
    throw new Error('Failed to update hotel');
  }
}

// Add a new follow-up note to a hotel
export async function addHotelFollowUp(hotelId: string, note: string) {
  try {
    const hotelDoc = doc(db, 'hotels', hotelId);
    const newFollowUp: FollowUp = {
      note,
      timestamp: Timestamp.now(),
    };
    await updateDoc(hotelDoc, {
      followUps: arrayUnion(newFollowUp)
    });
  } catch (error) {
    console.error("Error adding hotel follow-up: ", error);
    throw new Error('Failed to add hotel follow-up note');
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


import { db } from '@/lib/firebase';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, query, where, orderBy } from 'firebase/firestore';
import { transformGoogleDriveUrl } from '../utils';

// Define the Trip type
export interface Trip {
  id: string;
  title: string;
  image: string;
  instagramReelUrl?: string;
  currentLocation: string;
  nextLocation: string;
  currentDay: number;
  totalDays: number;
  participants: number;
  status: 'live' | 'upcoming' | 'completed';
  
  // Fields for upcoming tours
  totalSeats: number;
  bookedSeats: number;
  startDate: string; // YYYY-MM-DD
  subtitle: string;
  icon?: string; // e.g., 'MountainSnow'
}

// Type for data being added (without ID)
export type NewTripData = Omit<Trip, 'id'>;

const tripsCollection = collection(db, 'trips');

// Get all trips
export async function getTrips(): Promise<Trip[]> {
  try {
    const q = query(tripsCollection, orderBy('startDate', 'desc'));
    const querySnapshot = await getDocs(q);
    const trips = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Trip));
    return trips;
  } catch (error) {
    console.error("Error fetching trips: ", error);
    return [];
  }
}

// Add a new trip
export async function addTrip(tripData: NewTripData) {
  try {
    const dataToSave = {
        ...tripData,
        image: transformGoogleDriveUrl(tripData.image),
    };
    const docRef = await addDoc(tripsCollection, dataToSave);
    return docRef.id;
  } catch (error) {
    console.error("Error adding trip: ", error);
    throw new Error('Failed to add trip');
  }
}

// Update an existing trip
export async function updateTrip(tripId: string, tripData: Partial<NewTripData>) {
  try {
    const dataToUpdate = { ...tripData };
    if (dataToUpdate.image) {
        dataToUpdate.image = transformGoogleDriveUrl(dataToUpdate.image);
    }
    const tripDoc = doc(db, 'trips', tripId);
    await updateDoc(tripDoc, dataToUpdate);
  } catch (error) {
    console.error("Error updating trip: ", error);
    throw new Error('Failed to update trip');
  }
}

// Delete a trip
export async function deleteTrip(tripId: string) {
  try {
    const tripDoc = doc(db, 'trips', tripId);
    await deleteDoc(tripDoc);
  } catch (error) {
    console.error("Error deleting trip: ", error);
    throw new Error('Failed to delete trip');
  }
}

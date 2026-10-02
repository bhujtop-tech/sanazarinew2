
import { 
  collection, 
  addDoc, 
  getDocs, 
  deleteDoc, 
  doc, 
  updateDoc, 
  query, 
  where,
  orderBy,
  serverTimestamp,
  limit
} from 'firebase/firestore';
import { db } from '@/lib/firebase';

export interface Location {
  id: string;
  name: string;
  seasonMonths: number[]; // e.g. [4, 5, 6, 12] (April, May, June, Dec)
  createdAt: any;
}

export interface Hotel {
  id?: string;
  name: string;
  star: string; // 2*, 3*, 4*, 5*
  category: 'Budget' | 'Deluxe' | 'Premium';
  costPriceSeason: number;
  costPriceOffSeason: number;
  ourPriceSeason: number;
  ourPriceOffSeason: number;
  customerPrice: number;
  contact: string;
  locationId: string;
  seasonMonths?: number[];
  // New Fields
  extraBedSeason?: number;
  extraBedOffSeason?: number;
  epSeason?: number;
  epOffSeason?: number;
  cpSeason?: number;
  cpOffSeason?: number;
  mapSeason?: number;
  mapOffSeason?: number;
  apSeason?: number;
  apOffSeason?: number;
}

export interface Cab {
  id?: string;
  name: string;
  type: string; // Sedan, SUV, Tempo, etc.
  costPriceSeason: number;
  ourPriceSeason: number;
  costPriceOffSeason: number;
  ourPriceOffSeason: number;
  contact: string;
  locationId: string;
  seasonMonths?: number[];
}

export interface Meal {
  id?: string;
  name: string; // CP, MAP, AP
  costPriceSeason: number;
  ourPriceSeason: number;
  costPriceOffSeason: number;
  ourPriceOffSeason: number;
  locationId: string;
  seasonMonths?: number[];
}

// --- Locations Functions ---

export const getLocations = async (): Promise<Location[]> => {
  const q = query(collection(db, 'locations'), orderBy('name', 'asc'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Location));
};

export const addLocation = async (name: string): Promise<string | null> => {
  try {
    const docRef = await addDoc(collection(db, 'locations'), {
      name,
      seasonMonths: [4, 5, 6, 12], // Default peak months
      createdAt: serverTimestamp()
    });
    return docRef.id;
  } catch (e) {
    console.error("Error adding location: ", e);
    return null;
  }
};

export const deleteLocation = async (id: string) => {
  await deleteDoc(doc(db, 'locations', id));
};

// --- Items Functions ---

export const getItemsByLocation = async (locationId: string, category: 'hotels' | 'cabs' | 'meals') => {
  const q = query(collection(db, 'locations', locationId, category));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

export const addItemByLocation = async (locationId: string, category: 'hotels' | 'cabs' | 'meals', data: any) => {
  try {
    await addDoc(collection(db, 'locations', locationId, category), {
      ...data,
      createdAt: serverTimestamp()
    });
    return true;
  } catch (e) {
    console.error("Error adding item: ", e);
    return false;
  }
};

export const deleteItemByLocation = async (locationId: string, category: 'hotels' | 'cabs' | 'meals', itemId: string) => {
  await deleteDoc(doc(db, 'locations', locationId, category, itemId));
};

export const updateItemByLocation = async (locationId: string, category: 'hotels' | 'cabs' | 'meals', itemId: string, data: any) => {
  await updateDoc(doc(db, 'locations', locationId, category, itemId), data);
  
  // Log history for hotels & cabs
  if (category === 'hotels' || category === 'cabs') {
    await logPriceHistory(locationId, category, itemId, data);
  }
};

export const updateLocation = async (locationId: string, data: any) => {
  await updateDoc(doc(db, 'locations', locationId), data);
};

export const logPriceHistory = async (locationId: string, category: 'hotels' | 'cabs' | 'meals', itemId: string, data: any) => {
  try {
    const historyCol = collection(db, 'locations', locationId, category, itemId, 'priceHistory');
    
    // Check most recent history entry for duplicates
    const q = query(historyCol, orderBy('changedAt', 'desc'), limit(1));
    const snapshot = await getDocs(q);
    
    if (!snapshot.empty) {
      const last = snapshot.docs[0].data();
      const fields = category === 'hotels' 
        ? ['epSeason', 'epOffSeason', 'cpSeason', 'cpOffSeason', 'mapSeason', 'mapOffSeason']
        : ['ourPriceSeason', 'ourPriceOffSeason'];
      
      const isDuplicate = fields.every(f => last[f] === (data[f] || 0));
      if (isDuplicate) return; // Skip if no change detected
    }

    const logData: any = { changedAt: serverTimestamp() };
    const fields = category === 'hotels' 
      ? ['epSeason', 'epOffSeason', 'cpSeason', 'cpOffSeason', 'mapSeason', 'mapOffSeason']
      : ['ourPriceSeason', 'ourPriceOffSeason'];
    
    fields.forEach(f => logData[f] = data[f] || 0);
    await addDoc(historyCol, logData);
  } catch (e) {
    console.error("Error logging history: ", e);
  }
};

export const getPriceHistory = async (locationId: string, category: string, itemId: string) => {
  const q = query(
    collection(db, 'locations', locationId, category, itemId, 'priceHistory'),
    orderBy('changedAt', 'desc')
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

export const deletePriceHistoryEntry = async (locationId: string, category: string, itemId: string, logId: string) => {
  await deleteDoc(doc(db, 'locations', locationId, category, itemId, 'priceHistory', logId));
};

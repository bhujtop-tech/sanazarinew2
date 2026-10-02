
import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';

// 1. Season Engine Types
export interface SeasonConfig {
  name: string; // Peak, Shoulder, Off Peak
  multiplier: number; // e.g., 1.25, 1.10, 0.90
  months: number[]; // [0, 1, 4, 5] (Jan, Feb, May, June)
}

// 2. Cab Cost Engine Types
export interface CabRate {
  id: string; // sedan, suv, tempo, luxury
  name: string;
  costPerKm: number;
  minKmPerDay: number;
  driverAllowance: number;
  state: string; // Kashmir, Himachal, etc.
}

// 3. Hotel Cost Engine Types
export interface HotelRate {
  location: string; // Srinagar, Pahalgam, etc.
  budget: number; // Nightly rate
  deluxe: number;
  premium: number;
}

// 4. Food & Margin Config
export interface PricingMasterConfig {
  foodPlans: {
    cp: number; // per person per day
    map: number;
    ap: number;
  };
  margins: {
    twoPax: number; // high margin
    fourPax: number; // medium
    sixPlusPax: number; // low
  };
  updatedAt?: any;
}

// --- Firebase Helper Functions ---

const PRICING_DOC_PATH = 'config/pricing';

/**
 * Admin: Get all pricing settings
 */
export async function getPricingConfig() {
  try {
    const docRef = doc(db, 'pricing_config', 'master');
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data();
    }
    return null;
  } catch (error) {
    console.error("Error fetching pricing config:", error);
    return null;
  }
}

/**
 * Admin: Update pricing settings
 */
export async function updatePricingConfig(data: any) {
  try {
    const docRef = doc(db, 'pricing_config', 'master');
    await setDoc(docRef, {
      ...data,
      updatedAt: serverTimestamp()
    }, { merge: true });
    return true;
  } catch (error) {
    console.error("Error updating pricing config:", error);
    return false;
  }
}

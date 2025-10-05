
'use client';

import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';

export interface HomePageSettings {
  hero: {
    badgeText: string;
    title: string;
    titleGradient: string;
    subtitle: string;
    subtitleColor: string;
    paragraph: string;
    buttonText: string;
  };
  whyChooseUs: {
    title: string;
    subtitle: string;
    feature1Title: string;
    feature1Desc: string;
    feature2Title: string;
    feature2Desc: string;
    feature3Title: string;
    feature3Desc: string;
  };
  footer: {
    years: string;
    travelers: string;
    destinations: string;
    ctaTitle: string;
    ctaSubtitle1: string;
    ctaSubtitle2: string;
    buttonText: string;
    email: string;
    copyright: string;
  };
  updatedAt?: any;
}

const settingsDocRef = doc(db, 'settings', 'homePage');

// Get home page settings
export async function getHomePageSettings(): Promise<HomePageSettings | null> {
  try {
    const docSnap = await getDoc(settingsDocRef);
    if (docSnap.exists()) {
      return docSnap.data() as HomePageSettings;
    }
    console.log("No settings document found, returning null.");
    return null;
  } catch (error) {
    console.error("Error getting home page settings: ", error);
    throw new Error('Failed to fetch settings');
  }
}

// Update home page settings
export async function updateHomePageSettings(settingsData: HomePageSettings): Promise<void> {
  try {
    const dataToSave = {
        ...settingsData,
        updatedAt: serverTimestamp()
    };
    await setDoc(settingsDocRef, dataToSave, { merge: true });
  } catch (error) {
    console.error("Error updating home page settings: ", error);
    throw new Error('Failed to update settings');
  }
}

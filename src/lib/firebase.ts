
'use client';

import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  projectId: "studio-8549149181-bd755",
  appId: "1:924187125032:web:432e497e35b4c62e531c1d",
  apiKey: "AIzaSyAMRtmmNzSGLN3Hf7qFef4L1P8iDFOJEbo",
  authDomain: "studio-8549149181-bd755.firebaseapp.com",
  measurementId: "G-3G3GLE1EBR",
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

const analytics = isSupported().then(yes => yes ? getAnalytics(app) : null);

const db = getFirestore(app);

export { app, analytics, db };

import { getApps, initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

export function getDb() {
  const apiKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY;
  const projectId = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID;
  const appId = process.env.EXPO_PUBLIC_FIREBASE_APP_ID;

  if (!apiKey || !projectId || !appId) {
    throw new Error('Set EXPO_PUBLIC_FIREBASE_API_KEY, EXPO_PUBLIC_FIREBASE_PROJECT_ID, and EXPO_PUBLIC_FIREBASE_APP_ID in .env.local.');
  }

  const app = getApps().find(({ name }) => name === '[DEFAULT]') ??
    initializeApp({ apiKey, projectId, appId });

  return getFirestore(app);
}

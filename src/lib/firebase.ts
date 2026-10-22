import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { requerir } from './requerir';

const app = initializeApp({
  apiKey: requerir(import.meta.env.PUBLIC_FIREBASE_API_KEY, 'PUBLIC_FIREBASE_API_KEY'),
  authDomain: requerir(import.meta.env.PUBLIC_FIREBASE_AUTH_DOMAIN, 'PUBLIC_FIREBASE_AUTH_DOMAIN'),
  projectId: requerir(import.meta.env.PUBLIC_FIREBASE_PROJECT_ID, 'PUBLIC_FIREBASE_PROJECT_ID'),
  appId: requerir(import.meta.env.PUBLIC_FIREBASE_APP_ID, 'PUBLIC_FIREBASE_APP_ID'),
});

export const auth = getAuth(app);

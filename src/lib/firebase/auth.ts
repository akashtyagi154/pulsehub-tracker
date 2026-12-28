import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import type { UserProfile } from '@/types/pulsehub';
import { getFirebaseAuth, getFirebaseDb } from './config';

export async function signInWithGoogle(): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error(
      'Firebase is not configured. Add NEXT_PUBLIC_FIREBASE_* values to .env.local.'
    );
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const credential = await signInWithPopup(auth, provider);
  await upsertUserProfile(credential.user);
  return credential.user;
}

export async function signOutUser(): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) return;
  await firebaseSignOut(auth);
}

export async function upsertUserProfile(user: User): Promise<UserProfile> {
  const db = getFirebaseDb();
  const now = new Date().toISOString();
  const baseProfile: UserProfile = {
    uid: user.uid,
    displayName: user.displayName || 'PulseHub User',
    email: user.email || '',
    photoURL: user.photoURL || null,
    lastLoginAt: now,
  };

  if (!db) return baseProfile;

  const userRef = doc(db, 'users', user.uid);
  const existing = await getDoc(userRef);
  await setDoc(
    userRef,
    {
      displayName: baseProfile.displayName,
      email: baseProfile.email,
      photoURL: baseProfile.photoURL,
      lastLoginAt: now,
    },
    { merge: true }
  );

  if (existing.exists()) {
    const data = existing.data();
    return {
      ...baseProfile,
      theme: data.theme === 'dark' || data.theme === 'light' ? data.theme : undefined,
      sheetsWebhookUrl:
        typeof data.sheetsWebhookUrl === 'string' ? data.sheetsWebhookUrl : undefined,
      lastSyncAt: typeof data.lastSyncAt === 'string' ? data.lastSyncAt : undefined,
    };
  }
  return baseProfile;
}

export async function updateUserPreferences(
  uid: string,
  patch: Partial<Pick<UserProfile, 'theme' | 'sheetsWebhookUrl' | 'lastSyncAt'>>
): Promise<void> {
  const db = getFirebaseDb();
  if (!db || !uid) return;
  await setDoc(doc(db, 'users', uid), patch, { merge: true });
}

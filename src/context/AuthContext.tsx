'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { getFirebaseAuth, isFirebaseConfigured } from '@/lib/firebase/config';
import {
  signInWithGoogle,
  signOutUser,
  updateUserPreferences,
  upsertUserProfile,
} from '@/lib/firebase/auth';
import type { UserProfile } from '@/types/pulsehub';
import { useTheme } from './ThemeContext';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  configured: boolean;
  authError: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  savePreferences: (
    patch: Partial<Pick<UserProfile, 'theme' | 'sheetsWebhookUrl' | 'lastSyncAt'>>
  ) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setTheme } = useTheme();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }

    const auth = getFirebaseAuth();
    if (!auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        try {
          const nextProfile = await upsertUserProfile(nextUser);
          setProfile(nextProfile);
          if (nextProfile.theme) {
            setTheme(nextProfile.theme);
          }
          setAuthError(null);
        } catch (err) {
          console.error('Failed to upsert user profile', err);
          setProfile({
            uid: nextUser.uid,
            displayName: nextUser.displayName || 'PulseHub User',
            email: nextUser.email || '',
            photoURL: nextUser.photoURL,
            lastLoginAt: new Date().toISOString(),
          });
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [setTheme]);

  const signIn = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google.';
      setAuthError(msg);
      throw err;
    }
  }, []);

  const signOut = useCallback(async () => {
    await signOutUser();
    setProfile(null);
  }, []);

  const savePreferences = useCallback(
    async (patch: Partial<Pick<UserProfile, 'theme' | 'sheetsWebhookUrl' | 'lastSyncAt'>>) => {
      if (!user) return;
      await updateUserPreferences(user.uid, patch);
      setProfile((prev) => (prev ? { ...prev, ...patch } : prev));
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        configured: isFirebaseConfigured,
        authError,
        signIn,
        signOut,
        savePreferences,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

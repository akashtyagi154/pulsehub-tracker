import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { FeedPostRecord, FeedStateRecord } from '@/types/pulsehub';
import { getFirebaseDb } from './config';

export type UserCollectionName =
  | 'transactions'
  | 'accounts'
  | 'budgets'
  | 'loans'
  | 'subscriptions'
  | 'investments'
  | 'skills'
  | 'clients'
  | 'portfolioTasks'
  | 'keepTasks'
  | 'updates'
  | 'customFeedPosts';

const MAX_BATCH_OPS = 400;

export function subscribeUserCollection<T extends { id: string }>(
  uid: string,
  name: UserCollectionName,
  onData: (items: T[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const db = getFirebaseDb();
  if (!db || !uid) return () => {};

  const colRef = collection(db, 'users', uid, name);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        ...(d.data() as Omit<T, 'id'>),
        id: d.id,
      })) as T[];
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export function subscribeFeedState(
  uid: string,
  onData: (state: FeedStateRecord) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const db = getFirebaseDb();
  if (!db || !uid) return () => {};

  const ref = doc(db, 'users', uid, 'feedState', 'default');
  return onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.exists()) {
        onData({ savedIds: [], readIds: [], updatedAt: '' });
        return;
      }
      const data = snapshot.data();
      onData({
        savedIds: Array.isArray(data.savedIds) ? data.savedIds : [],
        readIds: Array.isArray(data.readIds) ? data.readIds : [],
        updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : '',
      });
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export function subscribeCuratedFeed(
  onData: (posts: FeedPostRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const db = getFirebaseDb();
  if (!db) return () => {};

  const colRef = collection(db, 'curatedFeed');
  return onSnapshot(
    colRef,
    (snapshot) => {
      const posts = snapshot.docs.map((d) => ({
        ...(d.data() as Omit<FeedPostRecord, 'id'>),
        id: d.id,
      })) as FeedPostRecord[];
      onData(posts);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export async function saveUserDoc<T extends { id: string }>(
  uid: string,
  name: UserCollectionName,
  record: T
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firestore is not initialized.');
  const { id, ...payload } = record;
  const sanitized = stripUndefined(payload);
  await setDoc(doc(db, 'users', uid, name, id), sanitized, { merge: true });
}

export async function deleteUserDoc(
  uid: string,
  name: UserCollectionName,
  id: string
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firestore is not initialized.');
  await deleteDoc(doc(db, 'users', uid, name, id));
}

export async function saveFeedState(uid: string, feedState: FeedStateRecord): Promise<void> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firestore is not initialized.');
  await setDoc(
    doc(db, 'users', uid, 'feedState', 'default'),
    {
      savedIds: Array.from(new Set(feedState.savedIds)),
      readIds: Array.from(new Set(feedState.readIds)),
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
}

export interface BatchWriteOperation {
  name: UserCollectionName;
  record: { id: string } & Record<string, unknown>;
}

export async function executeBatchedWrites(
  uid: string,
  operations: BatchWriteOperation[]
): Promise<number> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firestore is not initialized.');

  let written = 0;
  for (let i = 0; i < operations.length; i += MAX_BATCH_OPS) {
    const chunk = operations.slice(i, i + MAX_BATCH_OPS);
    const batch = writeBatch(db);
    for (const op of chunk) {
      const { id, ...payload } = op.record;
      const ref = doc(db, 'users', uid, op.name, id);
      batch.set(ref, stripUndefined(payload), { merge: true });
    }
    await batch.commit();
    written += chunk.length;
  }
  return written;
}

export async function clearUserCollection(
  uid: string,
  name: UserCollectionName
): Promise<number> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firestore is not initialized.');
  const snap = await getDocs(collection(db, 'users', uid, name));
  let deleted = 0;
  for (let i = 0; i < snap.docs.length; i += MAX_BATCH_OPS) {
    const batch = writeBatch(db);
    const chunk = snap.docs.slice(i, i + MAX_BATCH_OPS);
    chunk.forEach((d) => batch.delete(d.ref));
    await batch.commit();
    deleted += chunk.length;
  }
  return deleted;
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      out[key] = value;
    }
  }
  return out;
}

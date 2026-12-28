'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  clearUserCollection,
  deleteUserDoc,
  executeBatchedWrites,
  saveFeedState,
  saveUserDoc,
  subscribeCuratedFeed,
  subscribeFeedState,
  subscribeUserCollection,
  type BatchWriteOperation,
  type UserCollectionName,
} from '@/lib/firebase/firestore';
import { STARTER_CURATED_FEED } from '@/lib/feed';
import { buildSampleDemoData } from '@/lib/sampleData';
import type {
  AccountRecord,
  BudgetRecord,
  ClientRecord,
  FeedPostRecord,
  FeedStateRecord,
  InvestmentRecord,
  KeepTaskRecord,
  LoanRecord,
  PortfolioTaskRecord,
  PulseHubBackupPayload,
  PulseHubData,
  SkillRecord,
  SubscriptionRecord,
  TransactionRecord,
  UpdateRecord,
} from '@/types/pulsehub';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const EMPTY_DATA: PulseHubData = {
  transactions: [],
  accounts: [],
  budgets: [],
  loans: [],
  subscriptions: [],
  investments: [],
  skills: [],
  clients: [],
  portfolioTasks: [],
  keepTasks: [],
  updates: [],
  feedState: { savedIds: [], readIds: [], updatedAt: '' },
  customFeedPosts: [],
  curatedFeed: STARTER_CURATED_FEED,
};

interface DataContextValue {
  data: PulseHubData;
  loading: boolean;
  allFeedPosts: FeedPostRecord[];
  saveTransaction: (record: TransactionRecord) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  saveAccount: (record: AccountRecord) => Promise<void>;
  deleteAccount: (id: string) => Promise<void>;
  saveBudget: (record: BudgetRecord) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
  saveLoan: (record: LoanRecord) => Promise<void>;
  deleteLoan: (id: string) => Promise<void>;
  saveSubscription: (record: SubscriptionRecord) => Promise<void>;
  deleteSubscription: (id: string) => Promise<void>;
  saveInvestment: (record: InvestmentRecord) => Promise<void>;
  deleteInvestment: (id: string) => Promise<void>;
  saveSkill: (record: SkillRecord) => Promise<void>;
  deleteSkill: (id: string) => Promise<void>;
  saveClient: (record: ClientRecord) => Promise<void>;
  deleteClient: (id: string) => Promise<void>;
  savePortfolioTask: (record: PortfolioTaskRecord) => Promise<void>;
  deletePortfolioTask: (id: string) => Promise<void>;
  saveKeepTask: (record: KeepTaskRecord) => Promise<void>;
  deleteKeepTask: (id: string) => Promise<void>;
  saveUpdate: (record: UpdateRecord) => Promise<void>;
  deleteUpdate: (id: string) => Promise<void>;
  saveCustomFeedPost: (record: FeedPostRecord) => Promise<void>;
  deleteCustomFeedPost: (id: string) => Promise<void>;
  toggleFeedSaved: (postId: string) => Promise<void>;
  toggleFeedRead: (postId: string, forceState?: boolean) => Promise<void>;
  batchSaveTransactions: (records: TransactionRecord[]) => Promise<number>;
  batchSaveBudgets: (records: BudgetRecord[]) => Promise<number>;
  importBackupPayload: (payload: PulseHubBackupPayload) => Promise<number>;
  loadSampleData: () => Promise<number>;
  clearAllUserData: () => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [data, setData] = useState<PulseHubData>(EMPTY_DATA);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) {
      setData(EMPTY_DATA);
      setLoading(false);
      return;
    }

    setLoading(true);
    let settledCount = 0;
    const expectedListeners = 14;
    const markSettled = () => {
      settledCount += 1;
      if (settledCount >= expectedListeners) setLoading(false);
    };

    const handleError = (label: string) => (err: Error) => {
      console.error(`Firestore listener error (${label}):`, err);
      markSettled();
    };

    const unsubs = [
      subscribeUserCollection<TransactionRecord>(
        user.uid,
        'transactions',
        (items) => {
          items.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || '').localeCompare(a.createdAt || ''));
          setData((prev) => ({ ...prev, transactions: items }));
          markSettled();
        },
        handleError('transactions')
      ),
      subscribeUserCollection<AccountRecord>(
        user.uid,
        'accounts',
        (items) => {
          setData((prev) => ({ ...prev, accounts: items }));
          markSettled();
        },
        handleError('accounts')
      ),
      subscribeUserCollection<BudgetRecord>(
        user.uid,
        'budgets',
        (items) => {
          items.sort((a, b) => a.category.localeCompare(b.category));
          setData((prev) => ({ ...prev, budgets: items }));
          markSettled();
        },
        handleError('budgets')
      ),
      subscribeUserCollection<LoanRecord>(
        user.uid,
        'loans',
        (items) => {
          setData((prev) => ({ ...prev, loans: items }));
          markSettled();
        },
        handleError('loans')
      ),
      subscribeUserCollection<SubscriptionRecord>(
        user.uid,
        'subscriptions',
        (items) => {
          items.sort((a, b) => (a.nextDueDate || '9999').localeCompare(b.nextDueDate || '9999'));
          setData((prev) => ({ ...prev, subscriptions: items }));
          markSettled();
        },
        handleError('subscriptions')
      ),
      subscribeUserCollection<InvestmentRecord>(
        user.uid,
        'investments',
        (items) => {
          setData((prev) => ({ ...prev, investments: items }));
          markSettled();
        },
        handleError('investments')
      ),
      subscribeUserCollection<SkillRecord>(
        user.uid,
        'skills',
        (items) => {
          items.sort((a, b) => (a.code || '').localeCompare(b.code || ''));
          setData((prev) => ({ ...prev, skills: items }));
          markSettled();
        },
        handleError('skills')
      ),
      subscribeUserCollection<ClientRecord>(
        user.uid,
        'clients',
        (items) => {
          setData((prev) => ({ ...prev, clients: items }));
          markSettled();
        },
        handleError('clients')
      ),
      subscribeUserCollection<PortfolioTaskRecord>(
        user.uid,
        'portfolioTasks',
        (items) => {
          items.sort((a, b) => (a.code || '').localeCompare(b.code || ''));
          setData((prev) => ({ ...prev, portfolioTasks: items }));
          markSettled();
        },
        handleError('portfolioTasks')
      ),
      subscribeUserCollection<KeepTaskRecord>(
        user.uid,
        'keepTasks',
        (items) => {
          setData((prev) => ({ ...prev, keepTasks: items }));
          markSettled();
        },
        handleError('keepTasks')
      ),
      subscribeUserCollection<UpdateRecord>(
        user.uid,
        'updates',
        (items) => {
          items.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
          setData((prev) => ({ ...prev, updates: items }));
          markSettled();
        },
        handleError('updates')
      ),
      subscribeUserCollection<FeedPostRecord>(
        user.uid,
        'customFeedPosts',
        (items) => {
          items.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
          setData((prev) => ({
            ...prev,
            customFeedPosts: items.map((p) => ({ ...p, isCustom: true })),
          }));
          markSettled();
        },
        handleError('customFeedPosts')
      ),
      subscribeFeedState(
        user.uid,
        (feedState) => {
          setData((prev) => ({ ...prev, feedState }));
          markSettled();
        },
        handleError('feedState')
      ),
      subscribeCuratedFeed(
        (posts) => {
          setData((prev) => ({
            ...prev,
            curatedFeed: posts.length > 0 ? posts.sort((a, b) => (b.date || '').localeCompare(a.date || '')) : STARTER_CURATED_FEED,
          }));
          markSettled();
        },
        () => {
          // Graceful fallback to starter curated feed if collection is empty/restricted
          setData((prev) => ({ ...prev, curatedFeed: STARTER_CURATED_FEED }));
          markSettled();
        }
      ),
    ];

    const timeout = setTimeout(() => setLoading(false), 3000);
    return () => {
      clearTimeout(timeout);
      unsubs.forEach((u) => u());
    };
  }, [user]);

  const requireUid = useCallback(() => {
    if (!user) throw new Error('Please sign in to save changes.');
    return user.uid;
  }, [user]);

  const makeSaver = useCallback(
    <T extends { id: string }>(col: UserCollectionName) =>
      async (record: T) => {
        const uid = requireUid();
        await saveUserDoc(uid, col, record);
      },
    [requireUid]
  );

  const makeDeleter = useCallback(
    (col: UserCollectionName) => async (id: string) => {
      const uid = requireUid();
      await deleteUserDoc(uid, col, id);
    },
    [requireUid]
  );

  const toggleFeedSaved = useCallback(
    async (postId: string) => {
      const uid = requireUid();
      const current = data.feedState.savedIds;
      const next = current.includes(postId)
        ? current.filter((id) => id !== postId)
        : [...current, postId];
      await saveFeedState(uid, { ...data.feedState, savedIds: next });
    },
    [requireUid, data.feedState]
  );

  const toggleFeedRead = useCallback(
    async (postId: string, forceState?: boolean) => {
      const uid = requireUid();
      const current = data.feedState.readIds;
      const exists = current.includes(postId);
      const shouldBeRead = forceState !== undefined ? forceState : !exists;
      if (shouldBeRead === exists) return;
      const next = shouldBeRead ? [...current, postId] : current.filter((id) => id !== postId);
      await saveFeedState(uid, { ...data.feedState, readIds: next });
    },
    [requireUid, data.feedState]
  );

  const batchSaveTransactions = useCallback(
    async (records: TransactionRecord[]) => {
      const uid = requireUid();
      const ops: BatchWriteOperation[] = records.map((r) => ({
        name: 'transactions',
        record: r as unknown as { id: string } & Record<string, unknown>,
      }));
      return executeBatchedWrites(uid, ops);
    },
    [requireUid]
  );

  const batchSaveBudgets = useCallback(
    async (records: BudgetRecord[]) => {
      const uid = requireUid();
      const ops: BatchWriteOperation[] = records.map((r) => ({
        name: 'budgets',
        record: r as unknown as { id: string } & Record<string, unknown>,
      }));
      return executeBatchedWrites(uid, ops);
    },
    [requireUid]
  );

  const importBackupPayload = useCallback(
    async (payload: PulseHubBackupPayload) => {
      const uid = requireUid();
      const ops: BatchWriteOperation[] = [];
      const pushAll = (name: UserCollectionName, items: Array<{ id: string }>) => {
        for (const item of items) {
          ops.push({
            name,
            record: item as unknown as { id: string } & Record<string, unknown>,
          });
        }
      };

      pushAll('transactions', payload.transactions || []);
      pushAll('accounts', payload.accounts || []);
      pushAll('budgets', payload.budgets || []);
      pushAll('loans', payload.loans || []);
      pushAll('subscriptions', payload.subscriptions || []);
      pushAll('investments', payload.investments || []);
      pushAll('skills', payload.skills || []);
      pushAll('clients', payload.clients || []);
      pushAll('portfolioTasks', payload.portfolioTasks || []);
      pushAll('keepTasks', payload.keepTasks || []);
      pushAll('updates', payload.updates || []);
      pushAll('customFeedPosts', payload.customFeedPosts || []);

      const written = await executeBatchedWrites(uid, ops);
      if (payload.feedState) {
        const merged: FeedStateRecord = {
          savedIds: Array.from(
            new Set([...data.feedState.savedIds, ...(payload.feedState.savedIds || [])])
          ),
          readIds: Array.from(
            new Set([...data.feedState.readIds, ...(payload.feedState.readIds || [])])
          ),
          updatedAt: new Date().toISOString(),
        };
        await saveFeedState(uid, merged);
      }
      return written;
    },
    [requireUid, data.feedState]
  );

  const loadSampleData = useCallback(async () => {
    const payload = buildSampleDemoData();
    const count = await importBackupPayload(payload);
    toast(`Loaded ${count} sample demo records into your private workspace.`, 'success');
    return count;
  }, [importBackupPayload, toast]);

  const clearAllUserData = useCallback(async () => {
    const uid = requireUid();
    const collections: UserCollectionName[] = [
      'transactions',
      'accounts',
      'budgets',
      'loans',
      'subscriptions',
      'investments',
      'skills',
      'clients',
      'portfolioTasks',
      'keepTasks',
      'updates',
      'customFeedPosts',
    ];
    for (const col of collections) {
      await clearUserCollection(uid, col);
    }
    await saveFeedState(uid, { savedIds: [], readIds: [], updatedAt: new Date().toISOString() });
  }, [requireUid]);

  const allFeedPosts = useMemo(
    () => [...data.customFeedPosts, ...data.curatedFeed],
    [data.customFeedPosts, data.curatedFeed]
  );

  const value = useMemo<DataContextValue>(
    () => ({
      data,
      loading,
      allFeedPosts,
      saveTransaction: makeSaver<TransactionRecord>('transactions'),
      deleteTransaction: makeDeleter('transactions'),
      saveAccount: makeSaver<AccountRecord>('accounts'),
      deleteAccount: makeDeleter('accounts'),
      saveBudget: makeSaver<BudgetRecord>('budgets'),
      deleteBudget: makeDeleter('budgets'),
      saveLoan: makeSaver<LoanRecord>('loans'),
      deleteLoan: makeDeleter('loans'),
      saveSubscription: makeSaver<SubscriptionRecord>('subscriptions'),
      deleteSubscription: makeDeleter('subscriptions'),
      saveInvestment: makeSaver<InvestmentRecord>('investments'),
      deleteInvestment: makeDeleter('investments'),
      saveSkill: makeSaver<SkillRecord>('skills'),
      deleteSkill: makeDeleter('skills'),
      saveClient: makeSaver<ClientRecord>('clients'),
      deleteClient: makeDeleter('clients'),
      savePortfolioTask: makeSaver<PortfolioTaskRecord>('portfolioTasks'),
      deletePortfolioTask: makeDeleter('portfolioTasks'),
      saveKeepTask: makeSaver<KeepTaskRecord>('keepTasks'),
      deleteKeepTask: makeDeleter('keepTasks'),
      saveUpdate: makeSaver<UpdateRecord>('updates'),
      deleteUpdate: makeDeleter('updates'),
      saveCustomFeedPost: makeSaver<FeedPostRecord>('customFeedPosts'),
      deleteCustomFeedPost: makeDeleter('customFeedPosts'),
      toggleFeedSaved,
      toggleFeedRead,
      batchSaveTransactions,
      batchSaveBudgets,
      importBackupPayload,
      loadSampleData,
      clearAllUserData,
    }),
    [
      data,
      loading,
      allFeedPosts,
      makeSaver,
      makeDeleter,
      toggleFeedSaved,
      toggleFeedRead,
      batchSaveTransactions,
      batchSaveBudgets,
      importBackupPayload,
      loadSampleData,
      clearAllUserData,
    ]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}

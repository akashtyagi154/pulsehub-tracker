'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { LoginScreen } from '@/components/auth/LoginScreen';
import { Header } from '@/components/layout/Header';
import { SubNav } from '@/components/layout/SubNav';
import { AlertBanner } from '@/components/layout/AlertBanner';
import { ToastContainer } from '@/components/ui/ToastContainer';
import { DataModal } from '@/components/modals/DataModal';
import { SyncModal } from '@/components/modals/SyncModal';
import { QuickAddModal } from '@/components/modals/QuickAddModal';
import { OverviewWorkspace } from '@/components/overview/OverviewWorkspace';
import { FinanceWorkspace } from '@/components/finance/FinanceWorkspace';
import { FreelanceWorkspace } from '@/components/freelance/FreelanceWorkspace';
import { FeedWorkspace } from '@/components/feed/FeedWorkspace';
import { FeedPostModal } from '@/components/feed/FeedPostModal';
import type {
  FeedPostRecord,
  FinanceTabId,
  FreelanceTabId,
  QuickAddKind,
  WorkspaceId,
} from '@/types/pulsehub';

export function PulseHubApp() {
  const { user, loading: authLoading } = useAuth();
  const {
    data,
    allFeedPosts,
    toggleFeedRead,
    toggleFeedSaved,
    deleteCustomFeedPost,
  } = useData();
  const { toast } = useToast();

  const [workspace, setWorkspace] = useState<WorkspaceId>('overview');
  const [financeTab, setFinanceTab] = useState<FinanceTabId>('dashboard');
  const [freelanceTab, setFreelanceTab] = useState<FreelanceTabId>('dashboard');

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddKind, setQuickAddKind] = useState<QuickAddKind>('transaction');
  const [dataModalOpen, setDataModalOpen] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [activePost, setActivePost] = useState<FeedPostRecord | null>(null);

  const txSearchRef = useRef<HTMLInputElement>(null);

  // Register PWA service worker
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignore SW registration failure in unsupported/dev environments
      });
    }
  }, []);

  // Keyboard shortcuts: N = Quick Add, / = jump to Transactions search
  useEffect(() => {
    if (!user) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setQuickAddKind('transaction');
        setQuickAddOpen(true);
      } else if (e.key === '/') {
        e.preventDefault();
        setWorkspace('finance');
        setFinanceTab('transactions');
        setTimeout(() => txSearchRef.current?.focus(), 60);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [user]);

  const unreadFeedCount = useMemo(() => {
    const readSet = new Set(data.feedState.readIds);
    return allFeedPosts.filter((p) => !readSet.has(p.id)).length;
  }, [allFeedPosts, data.feedState.readIds]);

  const handleNavigate = useCallback(
    (ws: WorkspaceId, sub?: FinanceTabId | FreelanceTabId) => {
      setWorkspace(ws);
      if (ws === 'finance' && sub) setFinanceTab(sub as FinanceTabId);
      if (ws === 'freelance' && sub) setFreelanceTab(sub as FreelanceTabId);
    },
    []
  );

  const handleOpenQuickAdd = useCallback((kind: QuickAddKind = 'transaction') => {
    setQuickAddKind(kind);
    setQuickAddOpen(true);
  }, []);

  const handleOpenPost = useCallback(
    (post: FeedPostRecord) => {
      setActivePost(post);
      // Automatically mark brief as read when opened
      if (!data.feedState.readIds.includes(post.id)) {
        void toggleFeedRead(post.id, true).catch(() => {});
      }
    },
    [data.feedState.readIds, toggleFeedRead]
  );

  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[#f8fafc] dark:bg-[#0f172a]">
        <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center text-white animate-pulse">
          <Activity className="w-6 h-6" />
        </div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Loading PulseHub…
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <LoginScreen />
        <ToastContainer />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] dark:bg-[#0f172a] text-slate-900 dark:text-slate-100">
      <Header
        workspace={workspace}
        onSelectWorkspace={setWorkspace}
        unreadFeedCount={unreadFeedCount}
        onOpenSync={() => setSyncModalOpen(true)}
        onOpenData={() => setDataModalOpen(true)}
        onOpenQuickAdd={() => handleOpenQuickAdd('transaction')}
      />

      <SubNav
        workspace={workspace}
        financeTab={financeTab}
        freelanceTab={freelanceTab}
        onSelectFinanceTab={setFinanceTab}
        onSelectFreelanceTab={setFreelanceTab}
      />

      <AlertBanner
        onReview={() => {
          setWorkspace('finance');
          setFinanceTab('subscriptions');
        }}
      />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-6 py-6">
        {workspace === 'overview' && (
          <OverviewWorkspace
            onNavigate={handleNavigate}
            onOpenQuickAdd={handleOpenQuickAdd}
            onOpenData={() => setDataModalOpen(true)}
            onOpenFeedPost={handleOpenPost}
          />
        )}
        {workspace === 'finance' && (
          <FinanceWorkspace
            tab={financeTab}
            searchInputRef={txSearchRef}
            onOpenQuickAdd={handleOpenQuickAdd}
          />
        )}
        {workspace === 'freelance' && (
          <FreelanceWorkspace
            tab={freelanceTab}
            onOpenQuickAdd={handleOpenQuickAdd}
          />
        )}
        {workspace === 'feed' && <FeedWorkspace onOpenPost={handleOpenPost} />}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 py-4 px-4 text-center text-[11px] text-slate-400">
        PulseHub · Private multi-user workspace · Shortcuts:{' '}
        <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-mono text-[10px]">
          N
        </kbd>{' '}
        Quick Add ·{' '}
        <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-mono text-[10px]">
          /
        </kbd>{' '}
        Search Transactions
      </footer>

      <QuickAddModal
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        defaultKind={quickAddKind}
        key={`${quickAddKind}-${quickAddOpen ? 'open' : 'closed'}`}
      />
      <DataModal open={dataModalOpen} onClose={() => setDataModalOpen(false)} />
      <SyncModal open={syncModalOpen} onClose={() => setSyncModalOpen(false)} />
      <FeedPostModal
        post={activePost}
        isSaved={Boolean(activePost && data.feedState.savedIds.includes(activePost.id))}
        isRead={Boolean(activePost && data.feedState.readIds.includes(activePost.id))}
        onClose={() => setActivePost(null)}
        onToggleSaved={(id) =>
          void toggleFeedSaved(id).catch(() => toast('Failed to update bookmark.', 'error'))
        }
        onToggleRead={(id) =>
          void toggleFeedRead(id).catch(() => toast('Failed to update read status.', 'error'))
        }
        onDeleteCustom={async (id) => {
          await deleteCustomFeedPost(id);
          toast('Custom post deleted.', 'info');
        }}
      />
      <ToastContainer />
    </div>
  );
}

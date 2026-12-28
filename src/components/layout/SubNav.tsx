'use client';

import React from 'react';
import type { FinanceTabId, FreelanceTabId, WorkspaceId } from '@/types/pulsehub';

interface SubNavProps {
  workspace: WorkspaceId;
  financeTab: FinanceTabId;
  freelanceTab: FreelanceTabId;
  onSelectFinanceTab: (tab: FinanceTabId) => void;
  onSelectFreelanceTab: (tab: FreelanceTabId) => void;
}

const FINANCE_TABS: { id: FinanceTabId; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'transactions', label: 'Transactions' },
  { id: 'budget', label: 'Budget' },
  { id: 'loans', label: 'Loans & Payoff' },
  { id: 'accounts', label: 'Accounts' },
  { id: 'subscriptions', label: 'Subscriptions' },
  { id: 'investments', label: 'Investments' },
];

const FREELANCE_TABS: { id: FreelanceTabId; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'skills', label: 'Skills' },
  { id: 'clients', label: 'Clients' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'updates', label: 'Updates' },
];

export function SubNav({
  workspace,
  financeTab,
  freelanceTab,
  onSelectFinanceTab,
  onSelectFreelanceTab,
}: SubNavProps) {
  if (workspace !== 'finance' && workspace !== 'freelance') return null;

  const isFinance = workspace === 'finance';
  const tabs = isFinance ? FINANCE_TABS : FREELANCE_TABS;
  const activeId = isFinance ? financeTab : freelanceTab;

  return (
    <div className="bg-slate-50/90 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 flex items-center gap-1 overflow-x-auto no-scrollbar">
        {tabs.map((tab) => {
          const active = activeId === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() =>
                isFinance
                  ? onSelectFinanceTab(tab.id as FinanceTabId)
                  : onSelectFreelanceTab(tab.id as FreelanceTabId)
              }
              className={`shrink-0 px-3 py-2.5 text-xs font-medium border-b-2 transition-colors ${
                active
                  ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 dark:border-indigo-400'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

'use client';

import React from 'react';
import type { FinanceTabId, QuickAddKind } from '@/types/pulsehub';
import { FinanceDashboard } from './FinanceDashboard';
import { TransactionsTab } from './TransactionsTab';
import { BudgetTab } from './BudgetTab';
import { LoansTab } from './LoansTab';
import { AccountsTab } from './AccountsTab';
import { SubscriptionsTab } from './SubscriptionsTab';
import { InvestmentsTab } from './InvestmentsTab';

interface FinanceWorkspaceProps {
  tab: FinanceTabId;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
  onOpenQuickAdd: (kind: QuickAddKind) => void;
}

const HEADINGS: Record<FinanceTabId, { title: string; desc: string }> = {
  dashboard: {
    title: 'Finance Dashboard',
    desc: 'Earned vs. borrowed inflows, category spend, and operating net cash flow.',
  },
  transactions: {
    title: 'Transactions',
    desc: 'Full ledger with search, filters, CSV/XLSX drag-and-drop import, and duplicate detection.',
  },
  budget: {
    title: 'Monthly Budget',
    desc: 'Inline planned budgets with actual spend tracking and 3-month trailing Auto-Fill.',
  },
  loans: {
    title: 'Loans & Payoff Simulator',
    desc: 'Consolidation overview and Avalanche vs. Snowball payoff modeling.',
  },
  accounts: {
    title: 'Accounts',
    desc: 'Bank, cash, wallet, and credit accounts with inline balance editing.',
  },
  subscriptions: {
    title: 'Subscriptions & Trials',
    desc: 'Recurring SaaS burn and automated 7-day renewal & trial alerts.',
  },
  investments: {
    title: 'Investments',
    desc: 'Mutual funds, SIPs, stocks, FDs, and gold with P&L % tracking.',
  },
};

export function FinanceWorkspace({
  tab,
  searchInputRef,
  onOpenQuickAdd,
}: FinanceWorkspaceProps) {
  const meta = HEADINGS[tab];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {meta.title}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">{meta.desc}</p>
      </div>

      {tab === 'dashboard' && (
        <FinanceDashboard onAddTransaction={() => onOpenQuickAdd('transaction')} />
      )}
      {tab === 'transactions' && <TransactionsTab searchInputRef={searchInputRef} />}
      {tab === 'budget' && <BudgetTab />}
      {tab === 'loans' && <LoansTab />}
      {tab === 'accounts' && <AccountsTab />}
      {tab === 'subscriptions' && <SubscriptionsTab />}
      {tab === 'investments' && <InvestmentsTab />}
    </div>
  );
}

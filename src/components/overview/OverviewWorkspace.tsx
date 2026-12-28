'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  CheckSquare,
  Landmark,
  Plus,
  Sparkles,
  Square,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import {
  buildMonthlyCashFlow,
  computeCashFlowSummary,
  computeNetKnownPosition,
  filterTransactionsByPeriod,
  getAvailableMonths,
} from '@/lib/finance';
import { TOPIC_ACCENT } from '@/lib/feed';
import {
  daysUntil,
  formatCompactINR,
  formatCountdown,
  formatINR,
  formatMonthLabel,
  formatShortDate,
} from '@/lib/format';
import type {
  FeedPostRecord,
  FinanceTabId,
  FreelanceTabId,
  QuickAddKind,
  WorkspaceId,
} from '@/types/pulsehub';

interface OverviewWorkspaceProps {
  onNavigate: (ws: WorkspaceId, sub?: FinanceTabId | FreelanceTabId) => void;
  onOpenQuickAdd: (kind: QuickAddKind) => void;
  onOpenData: () => void;
  onOpenFeedPost: (post: FeedPostRecord) => void;
}

export function OverviewWorkspace({
  onNavigate,
  onOpenQuickAdd,
  onOpenData,
  onOpenFeedPost,
}: OverviewWorkspaceProps) {
  const { data, allFeedPosts, saveKeepTask } = useData();
  const { toast } = useToast();
  const [period, setPeriod] = useState<string>('all');

  const months = useMemo(() => getAvailableMonths(data.transactions), [data.transactions]);
  const scopedTx = useMemo(
    () => filterTransactionsByPeriod(data.transactions, period),
    [data.transactions, period]
  );
  const cashFlow = useMemo(() => computeCashFlowSummary(scopedTx), [scopedTx]);
  const monthlySeries = useMemo(
    () =>
      buildMonthlyCashFlow(data.transactions).map((p) => ({
        ...p,
        label: formatMonthLabel(p.month),
      })),
    [data.transactions]
  );
  const netPos = useMemo(
    () => computeNetKnownPosition(data.accounts, data.investments, data.loans),
    [data.accounts, data.investments, data.loans]
  );

  const activeLoans = data.loans.filter((l) => l.status !== 'Closed');
  const totalOverdue = activeLoans.reduce((s, l) => s + (l.overdue || 0), 0);

  const portfolioDone = data.portfolioTasks.filter((t) => t.status === 'Done').length;
  const todayTasks = data.keepTasks.filter((t) => t.scope === 'Today');
  const todayDone = todayTasks.filter((t) => t.completed).length;
  const clientsWon = data.clients.filter((c) => c.status === 'Won').length;
  const pipelineValue = data.clients
    .filter((c) => c.status !== 'Lost' && c.status !== 'Won')
    .reduce((s, c) => s + (c.value || 0), 0);

  const upcomingPayments = useMemo(() => {
    const items: Array<{
      id: string;
      name: string;
      kind: 'Loan' | 'Sub' | 'Trial';
      amount: number;
      date: string;
      days: number | null;
    }> = [];

    for (const l of activeLoans) {
      if (!l.dueDate) continue;
      items.push({
        id: `loan_${l.id}`,
        name: l.name,
        kind: 'Loan',
        amount: l.emi || l.overdue || l.principal,
        date: l.dueDate,
        days: daysUntil(l.dueDate),
      });
    }
    for (const s of data.subscriptions) {
      if (s.status !== 'Active' && s.status !== 'Trial') continue;
      if (!s.nextDueDate) continue;
      items.push({
        id: `sub_${s.id}`,
        name: s.name,
        kind: s.isTrial ? 'Trial' : 'Sub',
        amount: s.amount,
        date: s.nextDueDate,
        days: daysUntil(s.nextDueDate),
      });
    }

    return items
      .sort((a, b) => (a.days ?? 9999) - (b.days ?? 9999))
      .slice(0, 6);
  }, [activeLoans, data.subscriptions]);

  const featuredPosts = useMemo(() => {
    const visual = allFeedPosts.filter((p) => p.kind === 'visual');
    const pool = visual.length >= 3 ? visual : allFeedPosts;
    return pool.slice(0, 3);
  }, [allFeedPosts]);

  const isBrandNew =
    data.transactions.length === 0 &&
    data.loans.length === 0 &&
    data.clients.length === 0 &&
    data.accounts.length === 0;

  const toggleTodayTask = async (taskId: string) => {
    const target = data.keepTasks.find((t) => t.id === taskId);
    if (!target) return;
    try {
      await saveKeepTask({ ...target, completed: !target.completed });
    } catch {
      toast('Could not update task.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Overview
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Operating cash flow, liabilities, freelance momentum &amp; curated briefs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="overview-period" className="text-xs text-slate-500 dark:text-slate-400">
            Period:
          </label>
          <select
            id="overview-period"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All-Time</option>
            {months.map((m) => (
              <option key={m} value={m}>
                {formatMonthLabel(m)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Onboarding Strip for brand-new users */}
      {isBrandNew && (
        <div className="p-5 rounded-2xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-500/10 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <h2 className="text-sm font-semibold text-indigo-950 dark:text-indigo-200">
              Welcome to your private PulseHub workspace
            </h2>
            <p className="text-xs text-indigo-900/80 dark:text-indigo-300/90 leading-relaxed">
              Your account starts completely empty with zero hardcoded personal data. Add your
              first record, import an existing PulseHub JSON backup, or explore with clearly labeled
              demo data.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Import Backup / Load Demo</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenQuickAdd('transaction')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-500/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add First Transaction</span>
            </button>
          </div>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('finance', 'dashboard')}
          className="text-left p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-indigo-300 dark:hover:border-indigo-500/50 transition-colors"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Operating Net Cash Flow
            </span>
            <div className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div
            className={`text-2xl font-bold tabular-nums ${
              cashFlow.operatingNetCashFlow >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatINR(cashFlow.operatingNetCashFlow)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
            Earned {formatINR(cashFlow.earnedIncome)} − Exp {formatINR(cashFlow.expenses)}
          </div>
          <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
            Excludes borrowed funds &amp; self-transfers
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('finance', 'loans')}
          className="text-left p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-rose-300 dark:hover:border-rose-500/50 transition-colors"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Debt &amp; Loan Snapshot
            </span>
            <div className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <Landmark className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
            {formatINR(netPos.loanLiabilities)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
            Overdue: <strong className="text-rose-600 dark:text-rose-400">{formatINR(totalOverdue)}</strong> ·{' '}
            {activeLoans.length} active {activeLoans.length === 1 ? 'loan' : 'loans'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('freelance', 'dashboard')}
          className="text-left p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-indigo-300 dark:hover:border-indigo-500/50 transition-colors"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Portfolio &amp; Freelance
            </span>
            <div className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <Briefcase className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {clientsWon} Won
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
            Portfolio {portfolioDone}/{data.portfolioTasks.length} · Today {todayDone}/
            {todayTasks.length}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('finance', 'accounts')}
          className="text-left p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-indigo-300 dark:hover:border-indigo-500/50 transition-colors"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Net Known Position
            </span>
            <div className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div
            className={`text-2xl font-bold tabular-nums ${
              netPos.netPosition >= 0
                ? 'text-slate-900 dark:text-white'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatINR(netPos.netPosition)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
            Assets {formatCompactINR(netPos.totalAssets)} − Liab{' '}
            {formatCompactINR(netPos.totalLiabilities)}
          </div>
        </button>
      </div>

      {/* Main Chart + Right Column */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Monthly Cash Flow Comparison
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Earned Income vs. Expenses vs. Debt Repaid vs. Borrowed Funds
              </p>
            </div>
          </div>

          {monthlySeries.length === 0 ? (
            <div className="h-[260px] flex flex-col items-center justify-center text-center text-xs text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
              <p>No monthly transaction data yet.</p>
              <button
                type="button"
                onClick={() => onOpenQuickAdd('transaction')}
                className="mt-2 px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700 transition-colors"
              >
                + Add Transaction
              </button>
            </div>
          ) : (
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlySeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis
                    tickFormatter={(v) => formatCompactINR(Number(v))}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    width={58}
                  />
                  <Tooltip
                    formatter={(value: number) => formatINR(value)}
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid #334155',
                      borderRadius: '0.75rem',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="earnedIncome" name="Earned Income" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="debtPaid" name="Debt Repaid" fill="#e11d48" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="borrowedFunds" name="Borrowed Funds" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Upcoming Due Payments */}
        <div className="xl:col-span-4 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Upcoming Due Payments
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('finance', 'subscriptions')}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              View all
            </button>
          </div>
          {upcomingPayments.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-xs text-slate-500 dark:text-slate-400 py-8 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
              No upcoming EMIs or renewals tracked.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {upcomingPayments.map((p) => {
                const urgent = p.days !== null && p.days <= 7;
                return (
                  <div key={p.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {p.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {p.kind} · {formatShortDate(p.date)}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-semibold tabular-nums text-slate-900 dark:text-white">
                        {formatINR(p.amount)}
                      </div>
                      <span
                        className={`inline-block mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium ${
                          urgent
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {formatCountdown(p.days)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Freelance Pipeline + Today's Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Freelance Client Pipeline
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Active pipeline value: <strong className="tabular-nums">{formatINR(pipelineValue)}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('freelance', 'clients')}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Open CRM
            </button>
          </div>

          {data.clients.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No prospects in your pipeline yet.
              </p>
              <button
                type="button"
                onClick={() => onOpenQuickAdd('client')}
                className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add First Prospect</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.clients.slice(0, 4).map((cl) => (
                <div
                  key={cl.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {cl.company || cl.name}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {cl.name} · {cl.service}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                      {cl.status}
                    </span>
                    <span className="text-xs font-semibold tabular-nums">
                      {formatINR(cl.value)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Today&apos;s Checklist
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {todayDone} of {todayTasks.length} completed · synced live
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('freelance', 'tasks')}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Manage Tasks
            </button>
          </div>

          {todayTasks.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No tasks scheduled for Today.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('freelance', 'tasks')}
                className="mt-3 px-3.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Add Today&apos;s Tasks
              </button>
            </div>
          ) : (
            <ul className="space-y-2">
              {todayTasks.slice(0, 6).map((task) => (
                <li key={task.id}>
                  <button
                    type="button"
                    onClick={() => void toggleTodayTask(task.id)}
                    className="w-full flex items-start gap-2.5 p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 text-left transition-colors"
                  >
                    {task.completed ? (
                      <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <span
                      className={`text-xs leading-snug ${
                        task.completed
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {task.title}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Curated For You Strip */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Curated For You
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Featured briefs across Paid Media, Analytics &amp; GEO, Finance, and AI &amp; Tech.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('feed')}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/20 transition-colors"
          >
            <span>Open Feed</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {featuredPosts.map((post) => {
            const accent = TOPIC_ACCENT[post.topic] || TOPIC_ACCENT['AI & Tech'];
            return (
              <button
                key={post.id}
                type="button"
                onClick={() => onOpenFeedPost(post)}
                className="group text-left rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 shadow-xs transition-all flex flex-col"
              >
                <div className={`aspect-video w-full bg-gradient-to-br ${accent.gradient} p-4 flex flex-col justify-between`}>
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/20 text-white backdrop-blur-xs">
                      {post.format}
                    </span>
                    <span className="text-[10px] text-white/80">{post.readTime}</span>
                  </div>
                  <div className="text-white font-semibold text-sm leading-snug line-clamp-2">
                    {post.title}
                  </div>
                </div>
                <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                    {post.summary}
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>{post.source}</span>
                    <span className={`font-medium ${accent.text}`}>{post.topic}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

'use client';

import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useData } from '@/context/DataContext';
import {
  buildCategorySpend,
  buildMonthlyCashFlow,
  computeCashFlowSummary,
} from '@/lib/finance';
import { formatCompactINR, formatINR, formatMonthLabel, formatShortDate } from '@/lib/format';
import { EmptyState } from '@/components/ui/EmptyState';
import { Wallet } from 'lucide-react';

const PIE_COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#e11d48', '#0ea5e9', '#64748b', '#14b8a6'];

interface FinanceDashboardProps {
  onAddTransaction: () => void;
}

export function FinanceDashboard({ onAddTransaction }: FinanceDashboardProps) {
  const { data } = useData();

  const summary = useMemo(() => computeCashFlowSummary(data.transactions), [data.transactions]);
  const categories = useMemo(
    () => buildCategorySpend(data.transactions).slice(0, 7),
    [data.transactions]
  );
  const monthly = useMemo(
    () =>
      buildMonthlyCashFlow(data.transactions).map((m) => ({
        ...m,
        label: formatMonthLabel(m.month),
      })),
    [data.transactions]
  );

  if (data.transactions.length === 0) {
    return (
      <EmptyState
        icon={Wallet}
        title="No financial transactions yet"
        description="Add transactions or import a CSV/XLSX bank statement to unlock category spend breakdowns, cash flow trends, and earned vs. borrowed comparisons."
        actionLabel="Add First Transaction"
        onAction={onAddTransaction}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Earned Income</div>
          <div className="text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
            {formatINR(summary.earnedIncome)}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Expenses</div>
          <div className="text-xl font-bold tabular-nums text-amber-600 dark:text-amber-400 mt-1">
            {formatINR(summary.expenses)}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Debt Repaid</div>
          <div className="text-xl font-bold tabular-nums text-rose-600 dark:text-rose-400 mt-1">
            {formatINR(summary.debtPaid)}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Borrowed Inflows</div>
          <div className="text-xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400 mt-1">
            {formatINR(summary.borrowedFunds)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
            Category Spend Breakdown
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Top expense categories across recorded transactions
          </p>
          {categories.length === 0 ? (
            <p className="text-xs text-slate-500 py-16 text-center">No Expense entries recorded yet.</p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3 items-center">
              <div className="h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categories}
                      dataKey="amount"
                      nameKey="category"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={2}
                    >
                      {categories.map((_, idx) => (
                        <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val: number) => formatINR(val)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="space-y-2 text-xs">
                {categories.map((cat, idx) => (
                  <li key={cat.category} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                      />
                      <span className="truncate text-slate-700 dark:text-slate-300">
                        {cat.category}
                      </span>
                    </div>
                    <span className="font-semibold tabular-nums shrink-0">
                      {formatINR(cat.amount)}{' '}
                      <span className="text-slate-400 font-normal">
                        ({cat.percentage.toFixed(0)}%)
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
            Earned vs. Borrowed Inflows
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Keep debt disbursements strictly separated from earned income
          </p>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis
                  tickFormatter={(v) => formatCompactINR(Number(v))}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  width={54}
                />
                <Tooltip formatter={(val: number) => formatINR(val)} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="earnedIncome" name="Earned Income" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="borrowedFunds" name="Borrowed" fill="#e11d48" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
            Operating Net Cash Flow Trend
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Earned Income minus Expenses by month
          </p>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis
                  tickFormatter={(v) => formatCompactINR(Number(v))}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  width={56}
                />
                <Tooltip formatter={(val: number) => formatINR(val)} />
                <Area
                  type="monotone"
                  dataKey="operatingNet"
                  name="Operating Net"
                  stroke="#4f46e5"
                  fill="#4f46e5"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
            Recent Transactions
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.transactions.slice(0, 6).map((tx) => {
              const inflow = tx.type === 'Earned Income' || tx.type === 'Refund' || tx.type === 'Debt Disbursement';
              return (
                <div key={tx.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      {tx.description}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {formatShortDate(tx.date)} · {tx.category}
                    </div>
                  </div>
                  <div
                    className={`text-xs font-semibold tabular-nums shrink-0 ${
                      tx.type === 'Earned Income' || tx.type === 'Refund'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : tx.type === 'Debt Payment'
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {inflow ? '+' : '-'}
                    {formatINR(tx.amount, tx.currency)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

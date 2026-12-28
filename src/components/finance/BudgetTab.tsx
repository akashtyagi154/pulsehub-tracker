'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Sparkles, Trash2 } from 'lucide-react';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import {
  computeTrailing3MonthAverages,
  getAvailableMonths,
} from '@/lib/finance';
import { formatINR, formatMonthLabel, generateId, slugifyCategory } from '@/lib/format';
import type { BudgetRecord } from '@/types/pulsehub';

export function BudgetTab() {
  const { data, saveBudget, deleteBudget, batchSaveBudgets } = useData();
  const { toast } = useToast();
  const months = useMemo(() => getAvailableMonths(data.transactions), [data.transactions]);
  const [selectedMonth, setSelectedMonth] = useState<string>(months[0] || '');
  const [newCategory, setNewCategory] = useState('');
  const [newPlanned, setNewPlanned] = useState('');
  const [autoFilling, setAutoFilling] = useState(false);

  const activeMonth = selectedMonth || months[0] || '';

  const actualByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const tx of data.transactions) {
      if (tx.type !== 'Expense') continue;
      if (activeMonth && !tx.date.startsWith(activeMonth)) continue;
      const cat = tx.category?.trim() || 'Other';
      map[cat] = (map[cat] || 0) + Math.abs(Number(tx.amount) || 0);
    }
    return map;
  }, [data.transactions, activeMonth]);

  const rows = useMemo(() => {
    const map = new Map<string, BudgetRecord>();
    for (const b of data.budgets) map.set(b.category, b);
    for (const cat of Object.keys(actualByCategory)) {
      if (!map.has(cat)) {
        map.set(cat, {
          id: `bud_${slugifyCategory(cat) || generateId('b')}`,
          category: cat,
          planned: 0,
          currency: 'INR',
          updatedAt: '',
        });
      }
    }
    return Array.from(map.values())
      .map((b) => {
        const actual = actualByCategory[b.category] || 0;
        const variance = b.planned - actual;
        const pct = b.planned > 0 ? (actual / b.planned) * 100 : actual > 0 ? 100 : 0;
        return { ...b, actual, variance, pct, persisted: data.budgets.some((x) => x.id === b.id) };
      })
      .sort((a, b) => b.actual - a.actual || b.planned - a.planned);
  }, [data.budgets, actualByCategory]);

  const totalPlanned = rows.reduce((s, r) => s + r.planned, 0);
  const totalActual = rows.reduce((s, r) => s + r.actual, 0);

  const handleInlineEdit = async (row: BudgetRecord, valueStr: string) => {
    const planned = Math.max(0, parseFloat(valueStr) || 0);
    try {
      await saveBudget({
        id: row.id,
        category: row.category,
        planned,
        currency: 'INR',
        updatedAt: new Date().toISOString(),
      });
    } catch {
      toast('Could not update budget.', 'error');
    }
  };

  const handleAutoFill = async () => {
    const averages = computeTrailing3MonthAverages(data.transactions);
    const entries = Object.entries(averages);
    if (entries.length === 0) {
      toast('Add Expense transactions first to calculate 3-month trailing averages.', 'warning');
      return;
    }
    setAutoFilling(true);
    try {
      const now = new Date().toISOString();
      const existingByCat = new Map(data.budgets.map((b) => [b.category, b]));
      const updates: BudgetRecord[] = entries.map(([cat, avg]) => {
        const existing = existingByCat.get(cat);
        return {
          id: existing?.id || `bud_${slugifyCategory(cat) || generateId('b')}`,
          category: cat,
          planned: avg,
          currency: 'INR',
          updatedAt: now,
        };
      });
      await batchSaveBudgets(updates);
      toast(`Auto-filled ${updates.length} category budgets from trailing 3-month averages.`, 'success');
    } catch {
      toast('Auto-fill failed.', 'error');
    } finally {
      setAutoFilling(false);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const cat = newCategory.trim();
    if (!cat) return;
    await saveBudget({
      id: `bud_${slugifyCategory(cat) || generateId('b')}`,
      category: cat,
      planned: Math.max(0, parseFloat(newPlanned) || 0),
      currency: 'INR',
      updatedAt: new Date().toISOString(),
    });
    setNewCategory('');
    setNewPlanned('');
    toast(`Saved budget for ${cat}.`, 'success');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
            Planned: <strong className="tabular-nums">{formatINR(totalPlanned)}</strong>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
            Actual: <strong className="tabular-nums">{formatINR(totalActual)}</strong>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
            Variance:{' '}
            <strong
              className={`tabular-nums ${
                totalPlanned - totalActual >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatINR(totalPlanned - totalActual)}
            </strong>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {months.length > 0 && (
            <select
              value={activeMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              {months.map((m) => (
                <option key={m} value={m}>
                  {formatMonthLabel(m)}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={handleAutoFill}
            disabled={autoFilling}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors disabled:opacity-60"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{autoFilling ? 'Computing…' : 'Budget Auto-Fill (3-Mo Avg)'}</span>
          </button>
        </div>
      </div>

      {/* Add Category Row */}
      <form
        onSubmit={handleAddCategory}
        className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2"
      >
        <input
          type="text"
          value={newCategory}
          onChange={(e) => setNewCategory(e.target.value)}
          placeholder="New budget category (e.g. Travel)"
          className="flex-1 min-w-[180px] px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
        />
        <input
          type="number"
          value={newPlanned}
          onChange={(e) => setNewPlanned(e.target.value)}
          placeholder="Planned ₹"
          className="w-36 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add</span>
        </button>
      </form>

      {/* Budget Table */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 font-medium">Category</th>
                <th className="py-3 px-4 font-medium">Planned (Inline Edit)</th>
                <th className="py-3 px-4 font-medium text-right">Actual Spend</th>
                <th className="py-3 px-4 font-medium min-w-[180px]">Utilization</th>
                <th className="py-3 px-4 font-medium text-right">Variance</th>
                <th className="py-3 px-4 font-medium text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500 dark:text-slate-400">
                    Add a category above or run Budget Auto-Fill once you have transactions.
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const barColor =
                    row.pct > 100
                      ? 'bg-rose-500'
                      : row.pct >= 80
                        ? 'bg-amber-500'
                        : 'bg-emerald-500';
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                        {row.category}
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="number"
                          key={`${row.id}-${row.planned}`}
                          defaultValue={row.planned}
                          onBlur={(e) => {
                            if (Number(e.target.value) !== row.planned) {
                              void handleInlineEdit(row, e.target.value);
                            }
                          }}
                          className="w-28 px-2.5 py-1.5 text-xs tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </td>
                      <td className="py-3 px-4 text-right font-semibold tabular-nums">
                        {formatINR(row.actual)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${barColor}`}
                              style={{ width: `${Math.min(100, row.pct)}%` }}
                            />
                          </div>
                          <span className="text-[11px] tabular-nums text-slate-500 w-10 text-right">
                            {row.pct.toFixed(0)}%
                          </span>
                        </div>
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-semibold tabular-nums ${
                          row.variance >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatINR(row.variance)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {row.persisted && (
                          <button
                            type="button"
                            onClick={() => void deleteBudget(row.id)}
                            aria-label="Delete budget category"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

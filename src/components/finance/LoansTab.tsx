'use client';

import React, { useMemo, useState } from 'react';
import { Calculator, Edit2, Landmark, Plus, Trash2 } from 'lucide-react';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { simulateLoanPayoff, type PayoffStrategy } from '@/lib/finance';
import { formatINR, formatShortDate, generateId, todayISO } from '@/lib/format';
import type { LoanRecord, LoanStatus } from '@/types/pulsehub';

const inputCls =
  'w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500';

const STATUS_BADGE: Record<LoanStatus, string> = {
  Active: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
  Overdue: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
  Consolidating: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
  Closed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
};

export function LoansTab() {
  const { data, saveLoan, deleteLoan } = useData();
  const { toast } = useToast();

  const [strategy, setStrategy] = useState<PayoffStrategy>('avalanche');
  const [extraMonthly, setExtraMonthly] = useState<number>(5000);
  const [editing, setEditing] = useState<LoanRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<LoanRecord | null>(null);

  const activeLoans = useMemo(
    () => data.loans.filter((l) => l.status !== 'Closed'),
    [data.loans]
  );

  const totalPrincipal = activeLoans.reduce((s, l) => s + (l.principal || 0), 0);
  const totalOverdue = activeLoans.reduce((s, l) => s + (l.overdue || 0), 0);
  const totalForeclosure = activeLoans.reduce((s, l) => s + (l.foreclosureTotal || l.principal || 0), 0);
  const totalEmi = activeLoans.reduce((s, l) => s + (l.emi || 0), 0);

  const sim = useMemo(
    () => simulateLoanPayoff(data.loans, strategy, extraMonthly),
    [data.loans, strategy, extraMonthly]
  );
  const altSim = useMemo(
    () => simulateLoanPayoff(data.loans, strategy === 'avalanche' ? 'snowball' : 'avalanche', extraMonthly),
    [data.loans, strategy, extraMonthly]
  );

  const openCreate = () => {
    setEditing({
      id: generateId('loan'),
      name: '',
      lender: '',
      principal: 0,
      overdue: 0,
      foreclosureTotal: 0,
      interestRate: 18,
      emi: 0,
      dueDate: todayISO(),
      status: 'Active',
      notes: '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) {
      toast('Loan name is required.', 'warning');
      return;
    }
    try {
      await saveLoan({
        ...editing,
        name: editing.name.trim(),
        lender: editing.lender.trim() || editing.name.trim(),
        foreclosureTotal: editing.foreclosureTotal || editing.principal,
      });
      toast('Loan saved.', 'success');
      setModalOpen(false);
    } catch {
      toast('Could not save loan.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      {/* Consolidation Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Principal</div>
          <div className="text-xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
            {formatINR(totalPrincipal)}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Overdue</div>
          <div className="text-xl font-bold tabular-nums text-rose-600 dark:text-rose-400 mt-1">
            {formatINR(totalOverdue)}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Foreclosure / Due</div>
          <div className="text-xl font-bold tabular-nums text-amber-600 dark:text-amber-400 mt-1">
            {formatINR(totalForeclosure)}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Monthly EMI</div>
          <div className="text-xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400 mt-1">
            {formatINR(totalEmi)}
          </div>
        </div>
      </div>

      {data.loans.length === 0 ? (
        <EmptyState
          icon={Landmark}
          title="No loans tracked yet"
          description="Add your active loans, credit lines, or overdue balances to model Avalanche vs. Snowball payoff timelines."
          actionLabel="Add First Loan"
          onAction={openCreate}
        />
      ) : (
        <>
          {/* Payoff Simulator */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                  <Calculator className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Loan Payoff Simulator
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Compare Avalanche (highest APR first) vs. Snowball (lowest balance first)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setStrategy('avalanche')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    strategy === 'avalanche'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Avalanche
                </button>
                <button
                  type="button"
                  onClick={() => setStrategy('snowball')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    strategy === 'snowball'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Snowball
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              <div className="lg:col-span-5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="extra-payment-slider" className="font-medium text-slate-700 dark:text-slate-300">
                    Extra Monthly Payment
                  </label>
                  <span className="font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                    {formatINR(extraMonthly)} / mo
                  </span>
                </div>
                <input
                  id="extra-payment-slider"
                  type="range"
                  min={0}
                  max={50000}
                  step={500}
                  value={extraMonthly}
                  onChange={(e) => setExtraMonthly(Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>₹0</span>
                  <span>₹25,000</span>
                  <span>₹50,000</span>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Debt-Free ETA</div>
                  <div className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                    {sim.debtFreeLabel}
                  </div>
                  <div className="text-[10px] text-slate-400">{sim.totalMonths} months</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Total Interest</div>
                  <div className="text-base font-bold tabular-nums text-rose-600 dark:text-rose-400 mt-0.5">
                    {formatINR(sim.totalInterest)}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    vs {formatINR(altSim.totalInterest)} ({strategy === 'avalanche' ? 'Snowball' : 'Avalanche'})
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 col-span-2 sm:col-span-1">
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-300">
                    Interest Saved
                  </div>
                  <div className="text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
                    {formatINR(sim.interestSavedVsBaseline)}
                  </div>
                  <div className="text-[10px] text-emerald-600/80 dark:text-emerald-300/80">
                    {sim.monthsSavedVsBaseline} mos faster vs ₹0 extra
                  </div>
                </div>
              </div>
            </div>

            {sim.order.length > 0 && (
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <th className="py-2.5 px-3 font-medium">Order</th>
                      <th className="py-2.5 px-3 font-medium">Loan</th>
                      <th className="py-2.5 px-3 font-medium text-right">Balance</th>
                      <th className="py-2.5 px-3 font-medium text-right">APR %</th>
                      <th className="py-2.5 px-3 font-medium text-right">Est. Interest</th>
                      <th className="py-2.5 px-3 font-medium text-right">Payoff ETA</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {sim.order.map((row) => (
                      <tr key={row.id}>
                        <td className="py-2.5 px-3 font-semibold text-indigo-600 dark:text-indigo-400">
                          #{row.order}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-medium text-slate-900 dark:text-white">{row.name}</div>
                          <div className="text-[10px] text-slate-400">{row.lender}</div>
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">
                          {formatINR(row.balance)}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">{row.interestRate}%</td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-rose-600 dark:text-rose-400">
                          {formatINR(row.interestPaid)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-medium">{row.payoffDateLabel}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Loans CRUD Table */}
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              All Loans ({data.loans.length})
            </h3>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Loan</span>
            </button>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4 font-medium">Loan / Lender</th>
                    <th className="py-3 px-4 font-medium text-right">Principal</th>
                    <th className="py-3 px-4 font-medium text-right">Overdue</th>
                    <th className="py-3 px-4 font-medium text-right">Foreclosure</th>
                    <th className="py-3 px-4 font-medium text-right">APR %</th>
                    <th className="py-3 px-4 font-medium text-right">EMI</th>
                    <th className="py-3 px-4 font-medium">Due Date</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {data.loans.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900 dark:text-white">{l.name}</div>
                        <div className="text-[11px] text-slate-500">{l.lender}</div>
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums">{formatINR(l.principal)}</td>
                      <td className="py-3 px-4 text-right tabular-nums text-rose-600 dark:text-rose-400 font-medium">
                        {formatINR(l.overdue)}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold">
                        {formatINR(l.foreclosureTotal)}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums">{l.interestRate}%</td>
                      <td className="py-3 px-4 text-right tabular-nums">{formatINR(l.emi)}</td>
                      <td className="py-3 px-4 whitespace-nowrap">{formatShortDate(l.dueDate)}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${STATUS_BADGE[l.status]}`}>
                          {l.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing({ ...l });
                            setModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(l)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing && data.loans.some((l) => l.id === editing.id) ? 'Edit Loan' : 'Add Loan'}
        maxWidth="lg"
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-3.5">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Loan Name</label>
                <input
                  type="text"
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className={inputCls}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Lender</label>
                <input
                  type="text"
                  value={editing.lender}
                  onChange={(e) => setEditing({ ...editing, lender: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Principal (₹)</label>
                <input
                  type="number"
                  value={editing.principal || ''}
                  onChange={(e) => setEditing({ ...editing, principal: Number(e.target.value) || 0 })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Overdue (₹)</label>
                <input
                  type="number"
                  value={editing.overdue || ''}
                  onChange={(e) => setEditing({ ...editing, overdue: Number(e.target.value) || 0 })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Foreclosure Total (₹)</label>
                <input
                  type="number"
                  value={editing.foreclosureTotal || ''}
                  onChange={(e) =>
                    setEditing({ ...editing, foreclosureTotal: Number(e.target.value) || 0 })
                  }
                  className={inputCls}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">APR (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={editing.interestRate || ''}
                  onChange={(e) =>
                    setEditing({ ...editing, interestRate: Number(e.target.value) || 0 })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">EMI (₹)</label>
                <input
                  type="number"
                  value={editing.emi || ''}
                  onChange={(e) => setEditing({ ...editing, emi: Number(e.target.value) || 0 })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Due Date</label>
                <input
                  type="date"
                  value={editing.dueDate}
                  onChange={(e) => setEditing({ ...editing, dueDate: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Status</label>
                <select
                  value={editing.status}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value as LoanStatus })}
                  className={inputCls}
                >
                  {(['Active', 'Overdue', 'Consolidating', 'Closed'] as LoanStatus[]).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Notes</label>
              <textarea
                rows={2}
                value={editing.notes}
                onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
              >
                Save Loan
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete loan?"
        message={`Delete "${deleteTarget?.name}" from your loan tracker?`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteLoan(deleteTarget.id);
          setDeleteTarget(null);
          toast('Loan deleted.', 'info');
        }}
      />
    </div>
  );
}

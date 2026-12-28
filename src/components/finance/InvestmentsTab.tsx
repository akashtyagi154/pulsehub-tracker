'use client';

import React, { useState } from 'react';
import { Edit2, Plus, Trash2, TrendingUp } from 'lucide-react';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatINR, generateId } from '@/lib/format';
import type { InvestmentClass, InvestmentRecord } from '@/types/pulsehub';

const ASSET_CLASSES: InvestmentClass[] = [
  'Mutual Fund',
  'SIP',
  'Stock',
  'FD',
  'Gold',
  'EPF/PPF',
  'Other',
];

const inputCls =
  'w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800';

export function InvestmentsTab() {
  const { data, saveInvestment, deleteInvestment } = useData();
  const { toast } = useToast();
  const [editing, setEditing] = useState<InvestmentRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<InvestmentRecord | null>(null);

  const totalInvested = data.investments.reduce((s, i) => s + (i.investedAmount || 0), 0);
  const totalCurrent = data.investments.reduce((s, i) => s + (i.currentValue || 0), 0);
  const totalSip = data.investments.reduce((s, i) => s + (i.sipAmount || 0), 0);
  const totalPnl = totalCurrent - totalInvested;
  const totalPnlPct = totalInvested > 0 ? (totalPnl / totalInvested) * 100 : 0;

  const openCreate = () => {
    setEditing({
      id: generateId('inv'),
      name: '',
      assetClass: 'Mutual Fund',
      platform: '',
      investedAmount: 0,
      currentValue: 0,
      sipAmount: 0,
      sipDate: '',
      notes: '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) {
      toast('Holding name is required.', 'warning');
      return;
    }
    await saveInvestment({
      ...editing,
      name: editing.name.trim(),
      currentValue: editing.currentValue || editing.investedAmount,
    });
    toast('Investment saved.', 'success');
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 flex-1">
          <div className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
            <div className="text-slate-500">Invested</div>
            <div className="text-sm font-bold tabular-nums mt-0.5">{formatINR(totalInvested)}</div>
          </div>
          <div className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
            <div className="text-slate-500">Current Value</div>
            <div className="text-sm font-bold tabular-nums mt-0.5">{formatINR(totalCurrent)}</div>
          </div>
          <div className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
            <div className="text-slate-500">Overall P&amp;L</div>
            <div
              className={`text-sm font-bold tabular-nums mt-0.5 ${
                totalPnl >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {totalPnl >= 0 ? '+' : ''}
              {formatINR(totalPnl)} ({totalPnlPct.toFixed(1)}%)
            </div>
          </div>
          <div className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
            <div className="text-slate-500">Monthly SIP</div>
            <div className="text-sm font-bold tabular-nums text-indigo-600 dark:text-indigo-400 mt-0.5">
              {formatINR(totalSip)}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Holding</span>
        </button>
      </div>

      {data.investments.length === 0 ? (
        <EmptyState
          icon={TrendingUp}
          title="No investments logged yet"
          description="Track Mutual Funds, SIPs, Stocks, FDs, and Gold holdings with live P&L % calculations."
          actionLabel="Add First Holding"
          onAction={openCreate}
        />
      ) : (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-medium">Holding</th>
                  <th className="py-3 px-4 font-medium">Asset Class</th>
                  <th className="py-3 px-4 font-medium">Platform</th>
                  <th className="py-3 px-4 font-medium text-right">Invested</th>
                  <th className="py-3 px-4 font-medium text-right">Current Value</th>
                  <th className="py-3 px-4 font-medium text-right">P&amp;L</th>
                  <th className="py-3 px-4 font-medium">SIP Schedule</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.investments.map((inv) => {
                  const pnl = inv.currentValue - inv.investedAmount;
                  const pct = inv.investedAmount > 0 ? (pnl / inv.investedAmount) * 100 : 0;
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">
                        {inv.name}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                          {inv.assetClass}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {inv.platform || '—'}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums">
                        {formatINR(inv.investedAmount)}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold">
                        {formatINR(inv.currentValue)}
                      </td>
                      <td
                        className={`py-3 px-4 text-right tabular-nums font-semibold ${
                          pnl >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {pnl >= 0 ? '+' : ''}
                        {formatINR(pnl)} ({pct.toFixed(1)}%)
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {inv.sipAmount > 0
                          ? `${formatINR(inv.sipAmount)} · ${inv.sipDate || 'Monthly'}`
                          : '—'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing({ ...inv });
                            setModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(inv)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editing && data.investments.some((i) => i.id === editing.id)
            ? 'Edit Investment'
            : 'Add Investment'
        }
        maxWidth="md"
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium mb-1">Holding Name</label>
              <input
                type="text"
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className={inputCls}
                required
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Asset Class</label>
                <select
                  value={editing.assetClass}
                  onChange={(e) =>
                    setEditing({ ...editing, assetClass: e.target.value as InvestmentClass })
                  }
                  className={inputCls}
                >
                  {ASSET_CLASSES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Platform</label>
                <input
                  type="text"
                  value={editing.platform}
                  onChange={(e) => setEditing({ ...editing, platform: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Invested Amount (₹)</label>
                <input
                  type="number"
                  value={editing.investedAmount || ''}
                  onChange={(e) =>
                    setEditing({ ...editing, investedAmount: Number(e.target.value) || 0 })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Current Value (₹)</label>
                <input
                  type="number"
                  value={editing.currentValue || ''}
                  onChange={(e) =>
                    setEditing({ ...editing, currentValue: Number(e.target.value) || 0 })
                  }
                  className={inputCls}
                />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">SIP Amount (₹)</label>
                <input
                  type="number"
                  value={editing.sipAmount || ''}
                  onChange={(e) =>
                    setEditing({ ...editing, sipAmount: Number(e.target.value) || 0 })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">SIP Date</label>
                <input
                  type="text"
                  value={editing.sipDate}
                  onChange={(e) => setEditing({ ...editing, sipDate: e.target.value })}
                  placeholder="e.g. 5th of month"
                  className={inputCls}
                />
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
                Save Holding
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete investment?"
        message={`Remove "${deleteTarget?.name}" from your portfolio?`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteInvestment(deleteTarget.id);
          setDeleteTarget(null);
          toast('Investment deleted.', 'info');
        }}
      />
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import { CalendarClock, Edit2, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { computeMonthlySubscriptionBurn } from '@/lib/finance';
import {
  daysUntil,
  formatCountdown,
  formatINR,
  formatShortDate,
  generateId,
  normalizeUrl,
  todayISO,
} from '@/lib/format';
import type {
  BillingCycle,
  SubscriptionRecord,
  SubscriptionStatus,
} from '@/types/pulsehub';

const inputCls =
  'w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800';

export function SubscriptionsTab() {
  const { data, saveSubscription, deleteSubscription } = useData();
  const { toast } = useToast();
  const [editing, setEditing] = useState<SubscriptionRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SubscriptionRecord | null>(null);

  const monthlyBurn = computeMonthlySubscriptionBurn(data.subscriptions);
  const trialCount = data.subscriptions.filter(
    (s) => (s.status === 'Active' || s.status === 'Trial') && s.isTrial
  ).length;

  const openCreate = () => {
    setEditing({
      id: generateId('sub'),
      name: '',
      amount: 0,
      currency: 'INR',
      billingCycle: 'Monthly',
      nextDueDate: todayISO(),
      status: 'Active',
      isTrial: false,
      cancelUrl: '',
      notes: '',
    });
    setModalOpen(true);
  };

  const toggleCancelled = async (sub: SubscriptionRecord) => {
    const nextStatus: SubscriptionStatus =
      sub.status === 'Cancelled' ? (sub.isTrial ? 'Trial' : 'Active') : 'Cancelled';
    await saveSubscription({ ...sub, status: nextStatus });
    toast(`Marked ${sub.name} as ${nextStatus}.`, 'info');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) {
      toast('Subscription name is required.', 'warning');
      return;
    }
    await saveSubscription({
      ...editing,
      name: editing.name.trim(),
      cancelUrl: normalizeUrl(editing.cancelUrl),
      status: editing.isTrial && editing.status === 'Active' ? 'Trial' : editing.status,
    });
    toast('Subscription saved.', 'success');
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            Monthly Recurring Burn:{' '}
            <strong className="tabular-nums text-amber-600 dark:text-amber-400">
              {formatINR(monthlyBurn)}
            </strong>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            Active Trials: <strong className="tabular-nums">{trialCount}</strong>
          </div>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Subscription</span>
        </button>
      </div>

      {data.subscriptions.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No subscriptions tracked"
          description="Monitor recurring SaaS plans and free trials. Any trial or renewal within 7 days automatically surfaces in the top alert banner."
          actionLabel="Add First Subscription"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {data.subscriptions.map((sub) => {
            const dLeft = daysUntil(sub.nextDueDate);
            const urgent =
              (sub.status === 'Active' || sub.status === 'Trial') &&
              (sub.isTrial || (dLeft !== null && dLeft <= 7));
            return (
              <div
                key={sub.id}
                className={`p-5 rounded-2xl bg-white dark:bg-slate-900 border shadow-xs flex flex-col justify-between gap-4 ${
                  urgent
                    ? 'border-amber-300 dark:border-amber-500/50'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          sub.status === 'Cancelled'
                            ? 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                            : sub.isTrial
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                        }`}
                      >
                        {sub.isTrial && sub.status !== 'Cancelled' ? 'Trial' : sub.status}
                      </span>
                      {sub.status !== 'Cancelled' && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                            urgent
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {formatCountdown(dLeft)}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {sub.name}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {sub.billingCycle} · Next: {formatShortDate(sub.nextDueDate)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatINR(sub.amount, sub.currency)}
                    </div>
                  </div>
                </div>

                {sub.notes && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{sub.notes}</p>
                )}

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void toggleCancelled(sub)}
                      className="px-2.5 py-1 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      {sub.status === 'Cancelled' ? 'Reactivate' : 'Mark Cancelled'}
                    </button>
                    {sub.cancelUrl && (
                      <a
                        href={sub.cancelUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        <span>Manage</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing({ ...sub });
                        setModalOpen(true);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(sub)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editing && data.subscriptions.some((s) => s.id === editing.id)
            ? 'Edit Subscription'
            : 'Add Subscription'
        }
        maxWidth="md"
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium mb-1">Name</label>
              <input
                type="text"
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className={inputCls}
                required
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Amount (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={editing.amount || ''}
                  onChange={(e) => setEditing({ ...editing, amount: parseFloat(e.target.value) || 0 })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Cycle</label>
                <select
                  value={editing.billingCycle}
                  onChange={(e) =>
                    setEditing({ ...editing, billingCycle: e.target.value as BillingCycle })
                  }
                  className={inputCls}
                >
                  {(['Monthly', 'Quarterly', 'Yearly', 'Weekly', 'One-Time'] as BillingCycle[]).map(
                    (c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    )
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Next Due</label>
                <input
                  type="date"
                  value={editing.nextDueDate}
                  onChange={(e) => setEditing({ ...editing, nextDueDate: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 items-center">
              <div>
                <label className="block text-xs font-medium mb-1">Status</label>
                <select
                  value={editing.status}
                  onChange={(e) =>
                    setEditing({ ...editing, status: e.target.value as SubscriptionStatus })
                  }
                  className={inputCls}
                >
                  {(['Active', 'Trial', 'Paused', 'Cancelled'] as SubscriptionStatus[]).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <label className="flex items-center gap-2 text-xs font-medium pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isTrial}
                  onChange={(e) => setEditing({ ...editing, isTrial: e.target.checked })}
                  className="rounded accent-amber-500 w-4 h-4"
                />
                <span>Free Trial (show alert banner)</span>
              </label>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Cancel / Manage URL</label>
              <input
                type="url"
                value={editing.cancelUrl}
                onChange={(e) => setEditing({ ...editing, cancelUrl: e.target.value })}
                placeholder="https://..."
                className={inputCls}
              />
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
                Save Subscription
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete subscription?"
        message={`Remove "${deleteTarget?.name}" from your tracker?`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteSubscription(deleteTarget.id);
          setDeleteTarget(null);
          toast('Subscription deleted.', 'info');
        }}
      />
    </div>
  );
}

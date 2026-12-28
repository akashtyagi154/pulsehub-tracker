'use client';

import React, { useState } from 'react';
import { CreditCard, Edit2, Plus, Trash2, Wallet } from 'lucide-react';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { isLiabilityAccount } from '@/lib/finance';
import { formatINR, formatShortDate, generateId, todayISO } from '@/lib/format';
import type { AccountRecord, AccountType } from '@/types/pulsehub';

const ACCOUNT_TYPES: AccountType[] = [
  'Bank Account',
  'Savings',
  'Cash',
  'Wallet',
  'Credit Card',
  'Loan Liability',
];

const inputCls =
  'w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800';

export function AccountsTab() {
  const { data, saveAccount, deleteAccount } = useData();
  const { toast } = useToast();
  const [editing, setEditing] = useState<AccountRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AccountRecord | null>(null);

  const totalAssets = data.accounts
    .filter((a) => !isLiabilityAccount(a) && a.balance >= 0)
    .reduce((s, a) => s + a.balance, 0);
  const totalLiabilities = data.accounts
    .filter((a) => isLiabilityAccount(a) || a.balance < 0)
    .reduce((s, a) => s + Math.abs(a.balance), 0);

  const openCreate = () => {
    setEditing({
      id: generateId('acc'),
      name: '',
      type: 'Bank Account',
      balance: 0,
      currency: 'INR',
      institution: '',
      lastUpdated: todayISO(),
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) {
      toast('Account name is required.', 'warning');
      return;
    }
    await saveAccount({
      ...editing,
      name: editing.name.trim(),
      lastUpdated: todayISO(),
    });
    toast('Account saved.', 'success');
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            Assets: <strong className="tabular-nums text-emerald-600 dark:text-emerald-400">{formatINR(totalAssets)}</strong>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            Account Liabilities:{' '}
            <strong className="tabular-nums text-rose-600 dark:text-rose-400">{formatINR(totalLiabilities)}</strong>
          </div>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Account</span>
        </button>
      </div>

      {data.accounts.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No accounts added"
          description="Track your bank accounts, cash, wallets, and credit cards with quick inline balance updates."
          actionLabel="Add First Account"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {data.accounts.map((acc) => {
            const liability = isLiabilityAccount(acc);
            return (
              <div
                key={acc.id}
                className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`p-2 rounded-xl ${
                        liability
                          ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400'
                          : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {liability ? <CreditCard className="w-4 h-4" /> : <Wallet className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {acc.name}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {acc.type} · {acc.institution || '—'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing({ ...acc });
                        setModalOpen(true);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(acc)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-slate-400 mb-1">
                    Balance ({acc.currency}) — inline edit
                  </label>
                  <input
                    type="number"
                    key={`${acc.id}-${acc.balance}`}
                    defaultValue={acc.balance}
                    onBlur={(e) => {
                      const next = parseFloat(e.target.value) || 0;
                      if (next !== acc.balance) {
                        void saveAccount({ ...acc, balance: next, lastUpdated: todayISO() }).then(
                          () => toast('Balance updated.', 'success')
                        );
                      }
                    }}
                    className={`w-full px-3 py-2 text-lg font-bold tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                      liability
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-slate-900 dark:text-white'
                    }`}
                  />
                  <div className="text-[10px] text-slate-400 mt-1.5">
                    Updated {formatShortDate(acc.lastUpdated)}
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
        title={editing && data.accounts.some((a) => a.id === editing.id) ? 'Edit Account' : 'Add Account'}
        maxWidth="md"
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium mb-1">Account Name</label>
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
                <label className="block text-xs font-medium mb-1">Type</label>
                <select
                  value={editing.type}
                  onChange={(e) => setEditing({ ...editing, type: e.target.value as AccountType })}
                  className={inputCls}
                >
                  {ACCOUNT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Institution</label>
                <input
                  type="text"
                  value={editing.institution}
                  onChange={(e) => setEditing({ ...editing, institution: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Balance</label>
                <input
                  type="number"
                  step="0.01"
                  value={editing.balance}
                  onChange={(e) => setEditing({ ...editing, balance: parseFloat(e.target.value) || 0 })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Currency</label>
                <input
                  type="text"
                  value={editing.currency}
                  onChange={(e) => setEditing({ ...editing, currency: e.target.value.toUpperCase() })}
                  className={inputCls}
                />
              </div>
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
                Save Account
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete account?"
        message={`Remove "${deleteTarget?.name}" from your accounts list?`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteAccount(deleteTarget.id);
          setDeleteTarget(null);
          toast('Account removed.', 'info');
        }}
      />
    </div>
  );
}

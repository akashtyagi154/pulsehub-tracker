'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  Edit2,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { parseTransactionsSpreadsheet } from '@/lib/backup';
import { getAvailableMonths, getSuggestedCategories } from '@/lib/finance';
import { exportToCSV, formatINR, formatMonthLabel, formatShortDate, generateId, todayISO } from '@/lib/format';
import {
  TRANSACTION_TYPES,
  type TransactionRecord,
  type TransactionType,
} from '@/types/pulsehub';

const inputCls =
  'w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500';

const TYPE_BADGE: Record<TransactionType, string> = {
  'Earned Income': 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  'Debt Disbursement': 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
  Expense: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
  'Debt Payment': 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
  'Self Transfer': 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300',
  Refund: 'bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300',
};

interface TransactionsTabProps {
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
}

export function TransactionsTab({ searchInputRef }: TransactionsTabProps) {
  const { data, saveTransaction, deleteTransaction, batchSaveTransactions } = useData();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [catFilter, setCatFilter] = useState<string>('all');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [dragActive, setDragActive] = useState(false);

  const [editing, setEditing] = useState<TransactionRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TransactionRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const months = useMemo(() => getAvailableMonths(data.transactions), [data.transactions]);
  const categories = useMemo(
    () => Array.from(new Set(data.transactions.map((t) => t.category).filter(Boolean))).sort(),
    [data.transactions]
  );
  const suggestedCategories = useMemo(
    () => getSuggestedCategories(data.transactions),
    [data.transactions]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (catFilter !== 'all' && tx.category !== catFilter) return false;
      if (monthFilter !== 'all' && !tx.date.startsWith(monthFilter)) return false;
      if (q) {
        const hay = `${tx.description} ${tx.category} ${tx.account} ${tx.refId} ${tx.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data.transactions, query, typeFilter, catFilter, monthFilter]);

  const openCreate = () => {
    const now = new Date().toISOString();
    setEditing({
      id: generateId('tx'),
      date: todayISO(),
      description: '',
      category: 'Food & Dining',
      type: 'Expense',
      account: data.accounts[0]?.name || 'Primary',
      amount: 0,
      currency: 'INR',
      refId: '',
      notes: '',
      createdAt: now,
      updatedAt: now,
    });
    setModalOpen(true);
  };

  const openEdit = (tx: TransactionRecord) => {
    setEditing({ ...tx });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!editing.description.trim() || Number(editing.amount) <= 0) {
      toast('Description and positive amount are required.', 'warning');
      return;
    }
    setSaving(true);
    try {
      await saveTransaction({
        ...editing,
        description: editing.description.trim(),
        category: editing.category.trim() || 'Other',
        amount: Math.abs(Number(editing.amount)),
        updatedAt: new Date().toISOString(),
      });
      toast('Transaction saved.', 'success');
      setModalOpen(false);
    } catch {
      toast('Failed to save transaction.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleFile = async (file: File) => {
    try {
      const res = await parseTransactionsSpreadsheet(file, data.transactions);
      if (res.newTransactions.length === 0) {
        toast(
          res.duplicateCount > 0
            ? `Skipped ${res.duplicateCount} duplicate rows — nothing new to import.`
            : 'No valid transaction rows found.',
          'warning'
        );
        return;
      }
      await batchSaveTransactions(res.newTransactions);
      toast(
        `Imported ${res.newTransactions.length} transactions (${res.duplicateCount} duplicates skipped).`,
        'success'
      );
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to parse spreadsheet.', 'error');
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search description, ref ID, account... (/)"
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="all">All Types</option>
            {TRANSACTION_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="all">All Months</option>
            {months.map((m) => (
              <option key={m} value={m}>
                {formatMonthLabel(m)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              exportToCSV(
                `pulsehub-transactions-${todayISO()}.csv`,
                [
                  { key: 'date', label: 'Date' },
                  { key: 'description', label: 'Description' },
                  { key: 'type', label: 'Type' },
                  { key: 'category', label: 'Category' },
                  { key: 'account', label: 'Account' },
                  { key: 'amount', label: 'Amount' },
                  { key: 'currency', label: 'Currency' },
                  { key: 'refId', label: 'Ref ID' },
                  { key: 'notes', label: 'Notes' },
                ],
                filtered as unknown as Record<string, unknown>[]
              );
              toast(`Exported ${filtered.length} rows to CSV.`, 'success');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Transaction</span>
          </button>
        </div>
      </div>

      {/* Drag & Drop CSV/XLSX Import Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          const f = e.dataTransfer.files?.[0];
          if (f) void handleFile(f);
        }}
        onClick={() => fileRef.current?.click()}
        className={`cursor-pointer px-4 py-3 rounded-xl border border-dashed flex flex-wrap items-center justify-between gap-2 text-xs transition-colors ${
          dragActive
            ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
            : 'border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/40 text-slate-600 dark:text-slate-400 hover:border-indigo-400'
        }`}
      >
        <div className="flex items-center gap-2">
          <Upload className="w-4 h-4 text-indigo-500" />
          <span>
            <strong>Drag &amp; drop CSV/XLSX</strong> bank statement here or click to browse
            (auto-skips duplicates by date + amount + description/refId)
          </span>
        </div>
        <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
          SheetJS Import
        </span>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,.xlsx,.xls"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleFile(f);
            e.target.value = '';
          }}
        />
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 font-medium">Date</th>
                <th className="py-3 px-4 font-medium">Description</th>
                <th className="py-3 px-4 font-medium">Type</th>
                <th className="py-3 px-4 font-medium">Category</th>
                <th className="py-3 px-4 font-medium">Account</th>
                <th className="py-3 px-4 font-medium text-right">Amount</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 dark:text-slate-400">
                    No matching transactions found.
                  </td>
                </tr>
              ) : (
                filtered.map((tx) => (
                  <tr
                    key={tx.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4 whitespace-nowrap text-slate-600 dark:text-slate-300">
                      {formatShortDate(tx.date)}
                    </td>
                    <td className="py-3 px-4 max-w-[260px]">
                      <div className="font-medium text-slate-900 dark:text-slate-100 truncate">
                        {tx.description}
                      </div>
                      {tx.refId && (
                        <div className="text-[10px] text-slate-400 font-mono truncate">
                          Ref: {tx.refId}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${TYPE_BADGE[tx.type]}`}
                      >
                        {tx.type}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-slate-600 dark:text-slate-300">
                      {tx.category}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-slate-600 dark:text-slate-300">
                      {tx.account}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-right font-semibold tabular-nums">
                      {formatINR(tx.amount, tx.currency)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(tx)}
                          aria-label="Edit transaction"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(tx)}
                          aria-label="Delete transaction"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
          <span>Showing {filtered.length} of {data.transactions.length} transactions</span>
          <span className="tabular-nums font-medium">
            Filtered Total: {formatINR(filtered.reduce((s, t) => s + t.amount, 0))}
          </span>
        </div>
      </div>

      {/* Add/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing && data.transactions.some((t) => t.id === editing.id) ? 'Edit Transaction' : 'New Transaction'}
        maxWidth="lg"
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-3.5">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Date
                </label>
                <input
                  type="date"
                  value={editing.date}
                  onChange={(e) => setEditing({ ...editing, date: e.target.value })}
                  className={inputCls}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Amount (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={editing.amount || ''}
                  onChange={(e) =>
                    setEditing({ ...editing, amount: parseFloat(e.target.value) || 0 })
                  }
                  className={inputCls}
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Description
              </label>
              <input
                type="text"
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className={inputCls}
                required
              />
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Type
                </label>
                <select
                  value={editing.type}
                  onChange={(e) =>
                    setEditing({ ...editing, type: e.target.value as TransactionType })
                  }
                  className={inputCls}
                >
                  {TRANSACTION_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Category
                </label>
                <input
                  list="tx-modal-cats"
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  className={inputCls}
                />
                <datalist id="tx-modal-cats">
                  {suggestedCategories.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Account
                </label>
                <input
                  list="tx-modal-accs"
                  value={editing.account}
                  onChange={(e) => setEditing({ ...editing, account: e.target.value })}
                  className={inputCls}
                />
                <datalist id="tx-modal-accs">
                  {data.accounts.map((a) => (
                    <option key={a.id} value={a.name} />
                  ))}
                </datalist>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Ref ID
                </label>
                <input
                  type="text"
                  value={editing.refId}
                  onChange={(e) => setEditing({ ...editing, refId: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Currency
                </label>
                <input
                  type="text"
                  value={editing.currency}
                  onChange={(e) => setEditing({ ...editing, currency: e.target.value.toUpperCase() })}
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Notes
              </label>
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
                disabled={saving}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-60"
              >
                {saving ? 'Saving…' : 'Save Transaction'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete transaction?"
        message={`Remove "${deleteTarget?.description}" (${formatINR(deleteTarget?.amount || 0)}) permanently?`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteTransaction(deleteTarget.id);
          setDeleteTarget(null);
          toast('Transaction deleted.', 'info');
        }}
      />
    </div>
  );
}

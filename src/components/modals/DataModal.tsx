'use client';

import React, { useRef, useState } from 'react';
import {
  Download,
  FileJson,
  FileSpreadsheet,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import {
  buildExportBackup,
  parsePulseHubBackupJSON,
  parseTransactionsSpreadsheet,
} from '@/lib/backup';
import { downloadJSON, exportToCSV, todayISO } from '@/lib/format';

interface DataModalProps {
  open: boolean;
  onClose: () => void;
}

export function DataModal({ open, onClose }: DataModalProps) {
  const {
    data,
    importBackupPayload,
    batchSaveTransactions,
    loadSampleData,
    clearAllUserData,
  } = useData();
  const { toast } = useToast();
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const sheetInputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleExportJSON = () => {
    const payload = buildExportBackup(data);
    downloadJSON(`pulsehub-backup-${todayISO()}.json`, payload);
    toast('Exported complete JSON backup.', 'success');
  };

  const handleImportJSON = async (file: File) => {
    setBusy('json');
    try {
      const text = await file.text();
      const payload = parsePulseHubBackupJSON(text);
      const count = await importBackupPayload(payload);
      toast(`Imported ${count} records from PulseHub JSON backup.`, 'success');
      onClose();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Invalid JSON backup file.', 'error');
    } finally {
      setBusy(null);
    }
  };

  const handleImportSheet = async (file: File) => {
    setBusy('sheet');
    try {
      const result = await parseTransactionsSpreadsheet(file, data.transactions);
      if (result.newTransactions.length === 0) {
        toast(
          result.duplicateCount > 0
            ? `All ${result.duplicateCount} rows were duplicates — nothing new imported.`
            : 'No readable transactions found in the spreadsheet.',
          'warning'
        );
        return;
      }
      await batchSaveTransactions(result.newTransactions);
      toast(
        `Imported ${result.newTransactions.length} transactions (${result.duplicateCount} duplicates skipped).`,
        'success'
      );
      onClose();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to parse CSV/XLSX file.', 'error');
    } finally {
      setBusy(null);
    }
  };

  const handleLoadSample = async () => {
    setBusy('sample');
    try {
      await loadSampleData();
      onClose();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to load demo data.', 'error');
    } finally {
      setBusy(null);
    }
  };

  const handleClear = async () => {
    setBusy('clear');
    try {
      await clearAllUserData();
      setConfirmClear(false);
      toast('Cleared all records in your private workspace.', 'info');
      onClose();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to clear workspace data.', 'error');
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title="Data, Backup & Migration"
        subtitle="Export JSON backups, migrate from PulseHub v3/v4, import spreadsheets, or try demo data."
        maxWidth="xl"
      >
        <div className="space-y-5">
          {/* JSON Backup & Import */}
          <div className="grid sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleExportJSON}
              className="flex items-start gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 bg-slate-50/70 dark:bg-slate-800/50 text-left transition-colors"
            >
              <div className="p-2 rounded-lg bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400">
                <FileJson className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  Export JSON Backup
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Download every collection in your workspace as a single JSON file.
                </p>
              </div>
            </button>

            <button
              type="button"
              disabled={busy !== null}
              onClick={() => jsonInputRef.current?.click()}
              className="flex items-start gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 bg-slate-50/70 dark:bg-slate-800/50 text-left transition-colors disabled:opacity-60"
            >
              <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  {busy === 'json' ? 'Importing Backup…' : 'Import PulseHub JSON Backup'}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Supports PulseHub v3 &amp; v4 backups in batched Firestore writes (≤400 ops).
                </p>
              </div>
            </button>
            <input
              ref={jsonInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleImportJSON(file);
                e.target.value = '';
              }}
            />
          </div>

          {/* CSV / XLSX Import & CSV Exports */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <FileSpreadsheet className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>CSV / XLSX Spreadsheets</span>
              </div>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => sheetInputRef.current?.click()}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors disabled:opacity-60"
              >
                {busy === 'sheet' ? 'Parsing…' : 'Import Transactions CSV/XLSX'}
              </button>
              <input
                ref={sheetInputRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleImportSheet(file);
                  e.target.value = '';
                }}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => {
                  exportToCSV(
                    `pulsehub-transactions-${todayISO()}.csv`,
                    [
                      { key: 'date', label: 'Date' },
                      { key: 'description', label: 'Description' },
                      { key: 'category', label: 'Category' },
                      { key: 'type', label: 'Type' },
                      { key: 'account', label: 'Account' },
                      { key: 'amount', label: 'Amount' },
                      { key: 'currency', label: 'Currency' },
                      { key: 'refId', label: 'Ref ID' },
                      { key: 'notes', label: 'Notes' },
                    ],
                    data.transactions as unknown as Record<string, unknown>[]
                  );
                  toast('Exported transactions CSV.', 'success');
                }}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Transactions</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  exportToCSV(
                    `pulsehub-loans-${todayISO()}.csv`,
                    [
                      { key: 'name', label: 'Loan Name' },
                      { key: 'lender', label: 'Lender' },
                      { key: 'principal', label: 'Principal' },
                      { key: 'overdue', label: 'Overdue' },
                      { key: 'foreclosureTotal', label: 'Foreclosure Total' },
                      { key: 'interestRate', label: 'APR %' },
                      { key: 'emi', label: 'EMI' },
                      { key: 'dueDate', label: 'Due Date' },
                      { key: 'status', label: 'Status' },
                    ],
                    data.loans as unknown as Record<string, unknown>[]
                  );
                  toast('Exported loans CSV.', 'success');
                }}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Loans</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  exportToCSV(
                    `pulsehub-clients-${todayISO()}.csv`,
                    [
                      { key: 'name', label: 'Name' },
                      { key: 'company', label: 'Company' },
                      { key: 'service', label: 'Service' },
                      { key: 'status', label: 'Status' },
                      { key: 'value', label: 'Value' },
                      { key: 'contact', label: 'Contact' },
                      { key: 'nextAction', label: 'Next Action' },
                    ],
                    data.clients as unknown as Record<string, unknown>[]
                  );
                  toast('Exported clients CSV.', 'success');
                }}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Clients</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  exportToCSV(
                    `pulsehub-tasks-${todayISO()}.csv`,
                    [
                      { key: 'title', label: 'Task' },
                      { key: 'scope', label: 'Scope' },
                      { key: 'completed', label: 'Completed' },
                      { key: 'notes', label: 'Notes' },
                    ],
                    data.keepTasks as unknown as Record<string, unknown>[]
                  );
                  toast('Exported tasks CSV.', 'success');
                }}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Tasks</span>
              </button>
            </div>
          </div>

          {/* Demo Data & Reset */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              disabled={busy !== null}
              onClick={handleLoadSample}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 hover:bg-amber-100 dark:hover:bg-amber-500/20 transition-colors disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              <span>{busy === 'sample' ? 'Loading Demo…' : 'Load Sample Data (Demo)'}</span>
            </button>

            <button
              type="button"
              disabled={busy !== null}
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset My Workspace</span>
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmClear}
        title="Reset your workspace?"
        message="This permanently deletes all transactions, loans, accounts, budgets, subscriptions, investments, skills, clients, tasks, updates, and custom feed posts under your user account. Export a JSON backup first if you want a copy."
        confirmLabel="Delete All My Data"
        busy={busy === 'clear'}
        onConfirm={handleClear}
        onCancel={() => setConfirmClear(false)}
      />
    </>
  );
}

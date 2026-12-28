'use client';

import React, { useMemo, useState } from 'react';
import { Briefcase, Edit2, Plus, Trash2 } from 'lucide-react';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatINR, generateId } from '@/lib/format';
import type { ClientRecord, ClientStatus } from '@/types/pulsehub';

const STAGES: ClientStatus[] = ['Lead', 'Contacted', 'Proposal', 'Won', 'Lost'];
const STAGE_BADGE: Record<ClientStatus, string> = {
  Lead: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
  Contacted: 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
  Proposal: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
  Won: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  Lost: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
};
const inputCls =
  'w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800';

export function ClientsTab() {
  const { data, saveClient, deleteClient } = useData();
  const { toast } = useToast();
  const [stageFilter, setStageFilter] = useState<'all' | ClientStatus>('all');
  const [editing, setEditing] = useState<ClientRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ClientRecord | null>(null);

  const filtered = useMemo(
    () =>
      stageFilter === 'all'
        ? data.clients
        : data.clients.filter((c) => c.status === stageFilter),
    [data.clients, stageFilter]
  );

  const totalFilteredValue = filtered.reduce((s, c) => s + (c.value || 0), 0);

  const openCreate = () => {
    setEditing({
      id: generateId('cl'),
      name: '',
      company: '',
      service: 'Paid Media',
      status: 'Lead',
      value: 0,
      contact: '',
      nextAction: '',
      notes: '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) {
      toast('Contact name is required.', 'warning');
      return;
    }
    await saveClient({ ...editing, name: editing.name.trim() });
    toast('Client saved.', 'success');
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStageFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
              stageFilter === 'all'
                ? 'bg-indigo-600 text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700'
            }`}
          >
            All ({data.clients.length})
          </button>
          {STAGES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStageFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                stageFilter === st
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700'
              }`}
            >
              {st} ({data.clients.filter((c) => c.status === st).length})
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-xs text-slate-500">
            Stage Total: <strong className="tabular-nums text-slate-900 dark:text-white">{formatINR(totalFilteredValue)}</strong>
          </span>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Client</span>
          </button>
        </div>
      </div>

      {data.clients.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No CRM records yet"
          description="Track leads, proposals, won retainers, and follow-up actions in one lightweight CRM table."
          actionLabel="Add First Prospect"
          onAction={openCreate}
        />
      ) : (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-3 px-4 font-medium">Client / Company</th>
                  <th className="py-3 px-4 font-medium">Service</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Deal Value</th>
                  <th className="py-3 px-4 font-medium">Contact</th>
                  <th className="py-3 px-4 font-medium">Next Action</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-500">
                      No clients in this stage.
                    </td>
                  </tr>
                ) : (
                  filtered.map((cl) => (
                    <tr key={cl.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900 dark:text-white">{cl.name}</div>
                        <div className="text-[11px] text-slate-500">{cl.company || '—'}</div>
                      </td>
                      <td className="py-3 px-4">{cl.service}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${STAGE_BADGE[cl.status]}`}>
                          {cl.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-semibold tabular-nums">
                        {formatINR(cl.value)}
                      </td>
                      <td className="py-3 px-4 text-slate-500">{cl.contact || '—'}</td>
                      <td className="py-3 px-4 max-w-[220px] truncate">{cl.nextAction || '—'}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing({ ...cl });
                            setModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(cl)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing && data.clients.some((c) => c.id === editing.id) ? 'Edit Client' : 'Add Client'}
        maxWidth="md"
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-3.5">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Contact Name</label>
                <input
                  type="text"
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className={inputCls}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Company</label>
                <input
                  type="text"
                  value={editing.company}
                  onChange={(e) => setEditing({ ...editing, company: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Service</label>
                <input
                  type="text"
                  value={editing.service}
                  onChange={(e) => setEditing({ ...editing, service: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Status</label>
                <select
                  value={editing.status}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value as ClientStatus })}
                  className={inputCls}
                >
                  {STAGES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Value (₹)</label>
                <input
                  type="number"
                  value={editing.value || ''}
                  onChange={(e) => setEditing({ ...editing, value: Number(e.target.value) || 0 })}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Contact</label>
                <input
                  type="text"
                  value={editing.contact}
                  onChange={(e) => setEditing({ ...editing, contact: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Next Action</label>
                <input
                  type="text"
                  value={editing.nextAction}
                  onChange={(e) => setEditing({ ...editing, nextAction: e.target.value })}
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
                Save Client
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete client?"
        message={`Remove "${deleteTarget?.name}" from your CRM pipeline?`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteClient(deleteTarget.id);
          setDeleteTarget(null);
          toast('Client removed.', 'info');
        }}
      />
    </div>
  );
}

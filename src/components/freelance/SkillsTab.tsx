'use client';

import React, { useState } from 'react';
import { BookOpen, Edit2, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { generateId, normalizeUrl } from '@/lib/format';
import type { SkillRecord, SkillStatus } from '@/types/pulsehub';

const inputCls =
  'w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800';

export function SkillsTab() {
  const { data, saveSkill, deleteSkill } = useData();
  const { toast } = useToast();
  const [editing, setEditing] = useState<SkillRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SkillRecord | null>(null);

  const openCreate = () => {
    setEditing({
      id: generateId('sk'),
      code: `DM-${String(data.skills.length + 1).padStart(2, '0')}`,
      module: 'Paid Media',
      topic: '',
      status: 'Not Started',
      hoursLogged: 0,
      targetHours: 10,
      notes: '',
      resourceUrl: '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.topic.trim()) {
      toast('Topic name is required.', 'warning');
      return;
    }
    await saveSkill({
      ...editing,
      topic: editing.topic.trim(),
      resourceUrl: normalizeUrl(editing.resourceUrl),
    });
    toast('Skill module saved.', 'success');
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Skill Module</span>
        </button>
      </div>

      {data.skills.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No learning roadmap items yet"
          description="Track your digital marketing mastery across Paid Search, Meta Ads, GA4, Server-Side GTM, and GEO with inline status and hours updates."
          actionLabel="Add First Module"
          onAction={openCreate}
        />
      ) : (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-3 px-4 font-medium">Code</th>
                  <th className="py-3 px-4 font-medium">Module</th>
                  <th className="py-3 px-4 font-medium">Topic</th>
                  <th className="py-3 px-4 font-medium">Status (Inline)</th>
                  <th className="py-3 px-4 font-medium">Hours Logged</th>
                  <th className="py-3 px-4 font-medium">Resource</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.skills.map((sk) => (
                  <tr key={sk.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500">{sk.code}</td>
                    <td className="py-3 px-4 font-medium">{sk.module}</td>
                    <td className="py-3 px-4 max-w-[260px]">
                      <div className="font-medium text-slate-900 dark:text-white">{sk.topic}</div>
                      {sk.notes && (
                        <div className="text-[11px] text-slate-500 truncate">{sk.notes}</div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={sk.status}
                        onChange={(e) =>
                          void saveSkill({ ...sk, status: e.target.value as SkillStatus }).then(() =>
                            toast('Status updated.', 'success')
                          )
                        }
                        className="px-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                      >
                        <option value="Not Started">Not Started</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          key={`${sk.id}-${sk.hoursLogged}`}
                          defaultValue={sk.hoursLogged}
                          onBlur={(e) => {
                            const h = Math.max(0, Number(e.target.value) || 0);
                            if (h !== sk.hoursLogged) {
                              void saveSkill({ ...sk, hoursLogged: h });
                            }
                          }}
                          className="w-16 px-2 py-1 text-xs tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                        />
                        <span className="text-slate-400">/ {sk.targetHours}h</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {sk.resourceUrl ? (
                        <a
                          href={sk.resourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          <span>Open</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing({ ...sk });
                          setModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(sk)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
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
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing && data.skills.some((s) => s.id === editing.id) ? 'Edit Module' : 'Add Module'}
        maxWidth="md"
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-3.5">
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Code</label>
                <input
                  type="text"
                  value={editing.code}
                  onChange={(e) => setEditing({ ...editing, code: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-medium mb-1">Module</label>
                <input
                  type="text"
                  value={editing.module}
                  onChange={(e) => setEditing({ ...editing, module: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Topic</label>
              <input
                type="text"
                value={editing.topic}
                onChange={(e) => setEditing({ ...editing, topic: e.target.value })}
                className={inputCls}
                required
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Status</label>
                <select
                  value={editing.status}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value as SkillStatus })}
                  className={inputCls}
                >
                  <option value="Not Started">Not Started</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Hours Logged</label>
                <input
                  type="number"
                  value={editing.hoursLogged}
                  onChange={(e) => setEditing({ ...editing, hoursLogged: Number(e.target.value) || 0 })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Target Hrs</label>
                <input
                  type="number"
                  value={editing.targetHours}
                  onChange={(e) => setEditing({ ...editing, targetHours: Number(e.target.value) || 1 })}
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Resource URL</label>
              <input
                type="url"
                value={editing.resourceUrl}
                onChange={(e) => setEditing({ ...editing, resourceUrl: e.target.value })}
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
                Save Module
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete skill module?"
        message={`Remove "${deleteTarget?.topic}" from your roadmap?`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteSkill(deleteTarget.id);
          setDeleteTarget(null);
          toast('Skill deleted.', 'info');
        }}
      />
    </div>
  );
}

'use client';

import React, { useMemo, useState } from 'react';
import { ExternalLink, Newspaper, Plus, Trash2 } from 'lucide-react';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatShortDate, generateId, normalizeUrl, todayISO } from '@/lib/format';
import type { UpdateRecord } from '@/types/pulsehub';

const TOPICS = ['Paid Media', 'Analytics & GEO', 'Finance', 'AI & Tech'];
const inputCls =
  'w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800';

export function UpdatesTab() {
  const { data, saveUpdate, deleteUpdate } = useData();
  const { toast } = useToast();
  const [topicFilter, setTopicFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<UpdateRecord>({
    id: '',
    title: '',
    topic: 'Paid Media',
    source: '',
    date: todayISO(),
    url: '',
    summary: '',
  });

  const filtered = useMemo(
    () =>
      topicFilter === 'all'
        ? data.updates
        : data.updates.filter((u) => u.topic === topicFilter),
    [data.updates, topicFilter]
  );

  const openCreate = () => {
    setDraft({
      id: generateId('up'),
      title: '',
      topic: 'Paid Media',
      source: '',
      date: todayISO(),
      url: '',
      summary: '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim()) return;
    await saveUpdate({
      ...draft,
      title: draft.title.trim(),
      url: normalizeUrl(draft.url),
    });
    toast('Industry update saved.', 'success');
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTopicFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
              topicFilter === 'all'
                ? 'bg-indigo-600 text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700'
            }`}
          >
            All
          </button>
          {TOPICS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTopicFilter(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                topicFilter === t
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Log Update</span>
        </button>
      </div>

      {data.updates.length === 0 ? (
        <EmptyState
          icon={Newspaper}
          title="No industry updates logged"
          description="Keep a dated log of platform updates, ad policy changes, and analytics releases relevant to your clients."
          actionLabel="Log First Update"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((u) => (
            <div
              key={u.id}
              className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                    {u.topic}
                  </span>
                  <span className="text-[11px] text-slate-400">{formatShortDate(u.date)}</span>
                </div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{u.title}</h3>
                {u.summary && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                    {u.summary}
                  </p>
                )}
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                <span className="text-slate-500">{u.source || 'Note'}</span>
                <div className="flex items-center gap-2">
                  {u.url && (
                    <a
                      href={u.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      <span>Source</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => void deleteUpdate(u.id).then(() => toast('Update removed.', 'info'))}
                    className="p-1 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Log Industry Update" maxWidth="md">
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium mb-1">Title</label>
            <input
              type="text"
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              className={inputCls}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Topic</label>
              <select
                value={draft.topic}
                onChange={(e) => setDraft({ ...draft, topic: e.target.value })}
                className={inputCls}
              >
                {TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Date</label>
              <input
                type="date"
                value={draft.date}
                onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Source</label>
              <input
                type="text"
                value={draft.source}
                onChange={(e) => setDraft({ ...draft, source: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">URL</label>
              <input
                type="url"
                value={draft.url}
                onChange={(e) => setDraft({ ...draft, url: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Summary</label>
            <textarea
              rows={3}
              value={draft.summary}
              onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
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
              Save Update
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

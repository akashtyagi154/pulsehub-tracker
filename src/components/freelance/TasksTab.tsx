'use client';

import React, { useState } from 'react';
import { CheckSquare, Plus, Square, Trash2 } from 'lucide-react';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { generateId } from '@/lib/format';
import type { KeepTaskScope } from '@/types/pulsehub';

const SCOPES: KeepTaskScope[] = ['Today', 'This Week', 'Backlog'];

export function TasksTab() {
  const { data, saveKeepTask, deleteKeepTask } = useData();
  const { toast } = useToast();
  const [title, setTitle] = useState('');
  const [scope, setScope] = useState<KeepTaskScope>('Today');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await saveKeepTask({
      id: generateId('kt'),
      title: title.trim(),
      scope,
      completed: false,
      notes: '',
    });
    setTitle('');
    toast(`Added task to ${scope}.`, 'success');
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleAdd}
        className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2"
      >
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a checklist item..."
          className="flex-1 min-w-[200px] px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <select
          value={scope}
          onChange={(e) => setScope(e.target.value as KeepTaskScope)}
          className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
        >
          {SCOPES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="inline-flex items-center gap-1 px-4 py-2 text-xs font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add</span>
        </button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {SCOPES.map((s) => {
          const items = data.keepTasks.filter((t) => t.scope === s);
          const done = items.filter((t) => t.completed).length;
          return (
            <div
              key={s}
              className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{s}</h3>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
                  {done}/{items.length}
                </span>
              </div>

              {items.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">No tasks in {s}.</p>
              ) : (
                <ul className="space-y-1.5">
                  {items.map((t) => (
                    <li
                      key={t.id}
                      className="group flex items-start justify-between gap-2 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60"
                    >
                      <button
                        type="button"
                        onClick={() => void saveKeepTask({ ...t, completed: !t.completed })}
                        className="flex items-start gap-2.5 text-left flex-1 min-w-0"
                      >
                        {t.completed ? (
                          <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        )}
                        <span
                          className={`text-xs leading-snug break-words ${
                            t.completed ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {t.title}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteKeepTask(t.id)}
                        aria-label="Delete task"
                        className="p-1 rounded text-slate-400 hover:text-rose-600 opacity-70 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

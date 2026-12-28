'use client';

import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Briefcase, CheckSquare, Square } from 'lucide-react';
import { useData } from '@/context/DataContext';
import { formatINR } from '@/lib/format';
import { EmptyState } from '@/components/ui/EmptyState';

interface FreelanceDashboardProps {
  onAddClient: () => void;
}

export function FreelanceDashboard({ onAddClient }: FreelanceDashboardProps) {
  const { data, saveKeepTask } = useData();

  const hoursByModule = useMemo(() => {
    const map = new Map<string, { module: string; logged: number; target: number }>();
    for (const s of data.skills) {
      const mod = s.module || 'General';
      if (!map.has(mod)) map.set(mod, { module: mod, logged: 0, target: 0 });
      const entry = map.get(mod)!;
      entry.logged += Number(s.hoursLogged) || 0;
      entry.target += Number(s.targetHours) || 0;
    }
    return Array.from(map.values());
  }, [data.skills]);

  const totalLogged = data.skills.reduce((s, x) => s + (x.hoursLogged || 0), 0);
  const totalTarget = data.skills.reduce((s, x) => s + (x.targetHours || 0), 0);

  const portfolioDone = data.portfolioTasks.filter((t) => t.status === 'Done').length;
  const portfolioPct =
    data.portfolioTasks.length > 0 ? (portfolioDone / data.portfolioTasks.length) * 100 : 0;

  const wonValue = data.clients
    .filter((c) => c.status === 'Won')
    .reduce((s, c) => s + (c.value || 0), 0);
  const activePipeline = data.clients
    .filter((c) => c.status === 'Lead' || c.status === 'Contacted' || c.status === 'Proposal')
    .reduce((s, c) => s + (c.value || 0), 0);

  const upcomingTasks = data.keepTasks.filter(
    (t) => !t.completed && (t.scope === 'Today' || t.scope === 'This Week')
  );

  if (
    data.skills.length === 0 &&
    data.clients.length === 0 &&
    data.portfolioTasks.length === 0 &&
    data.keepTasks.length === 0
  ) {
    return (
      <EmptyState
        icon={Briefcase}
        title="Freelance & Portfolio workspace is ready"
        description="Add learning roadmap modules, client prospects, portfolio website tasks, or your daily checklist to track freelance growth."
        actionLabel="Add First Prospect"
        onAction={onAddClient}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500">Won Revenue</div>
          <div className="text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
            {formatINR(wonValue)}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500">Open Pipeline</div>
          <div className="text-xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400 mt-1">
            {formatINR(activePipeline)}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500">Learning Hours</div>
          <div className="text-xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
            {totalLogged} / {totalTarget}h
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500">Portfolio Completion</div>
          <div className="text-xl font-bold tabular-nums text-slate-900 dark:text-white mt-1">
            {portfolioPct.toFixed(0)}%
          </div>
          <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 mt-2 overflow-hidden">
            <div
              className="h-full bg-indigo-600 rounded-full transition-all"
              style={{ width: `${portfolioPct}%` }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
            Learning Hours by Module
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Logged vs. target roadmap hours
          </p>
          {hoursByModule.length === 0 ? (
            <p className="text-xs text-slate-500 py-16 text-center">No skill modules logged yet.</p>
          ) : (
            <div className="h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hoursByModule}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="module" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip />
                  <Bar dataKey="logged" name="Logged Hrs" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="target" name="Target Hrs" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
            Upcoming Weekly Focus
          </h3>
          {upcomingTasks.length === 0 ? (
            <p className="text-xs text-slate-500 py-12 text-center">
              All Today &amp; This Week tasks are complete!
            </p>
          ) : (
            <ul className="space-y-2">
              {upcomingTasks.slice(0, 7).map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => void saveKeepTask({ ...t, completed: !t.completed })}
                    className="w-full flex items-start gap-2.5 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 text-left"
                  >
                    {t.completed ? (
                      <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs text-slate-800 dark:text-slate-200">{t.title}</div>
                      <div className="text-[10px] text-slate-400">{t.scope}</div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

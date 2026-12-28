'use client';

import React from 'react';
import type { FreelanceTabId, QuickAddKind } from '@/types/pulsehub';
import { FreelanceDashboard } from './FreelanceDashboard';
import { SkillsTab } from './SkillsTab';
import { ClientsTab } from './ClientsTab';
import { PortfolioTab } from './PortfolioTab';
import { TasksTab } from './TasksTab';
import { UpdatesTab } from './UpdatesTab';

interface FreelanceWorkspaceProps {
  tab: FreelanceTabId;
  onOpenQuickAdd: (kind: QuickAddKind) => void;
}

const HEADINGS: Record<FreelanceTabId, { title: string; desc: string }> = {
  dashboard: {
    title: 'Freelance & Portfolio Dashboard',
    desc: 'Learning velocity, portfolio progress, client pipeline, and weekly priorities.',
  },
  skills: {
    title: 'Digital Marketing Roadmap',
    desc: 'Track module status and logged learning hours inline.',
  },
  clients: {
    title: 'Client CRM Pipeline',
    desc: 'Manage leads, proposals, won retainers, and next actions.',
  },
  portfolio: {
    title: 'Portfolio Tasks & Changelog',
    desc: 'Track website improvements by release, priority, and status.',
  },
  tasks: {
    title: 'Checklist',
    desc: 'Quick daily, weekly, and backlog tasks synced live to Firestore.',
  },
  updates: {
    title: 'Industry Updates',
    desc: 'Dated platform changes, SEO/GEO updates, and ad tech releases.',
  },
};

export function FreelanceWorkspace({ tab, onOpenQuickAdd }: FreelanceWorkspaceProps) {
  const meta = HEADINGS[tab];
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {meta.title}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">{meta.desc}</p>
      </div>
      {tab === 'dashboard' && <FreelanceDashboard onAddClient={() => onOpenQuickAdd('client')} />}
      {tab === 'skills' && <SkillsTab />}
      {tab === 'clients' && <ClientsTab />}
      {tab === 'portfolio' && <PortfolioTab />}
      {tab === 'tasks' && <TasksTab />}
      {tab === 'updates' && <UpdatesTab />}
    </div>
  );
}

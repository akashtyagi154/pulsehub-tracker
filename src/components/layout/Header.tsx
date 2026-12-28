'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Database,
  LogOut,
  Moon,
  Plus,
  RefreshCw,
  Sun,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import type { WorkspaceId } from '@/types/pulsehub';

interface HeaderProps {
  workspace: WorkspaceId;
  onSelectWorkspace: (ws: WorkspaceId) => void;
  unreadFeedCount: number;
  onOpenSync: () => void;
  onOpenData: () => void;
  onOpenQuickAdd: () => void;
}

const NAV_ITEMS: { id: WorkspaceId; label: string; shortLabel: string }[] = [
  { id: 'overview', label: 'Overview', shortLabel: 'Overview' },
  { id: 'finance', label: 'Finance & Loans', shortLabel: 'Finance' },
  { id: 'freelance', label: 'Freelance & Portfolio', shortLabel: 'Freelance' },
  { id: 'feed', label: 'Feed', shortLabel: 'Feed' },
];

export function Header({
  workspace,
  onSelectWorkspace,
  unreadFeedCount,
  onOpenSync,
  onOpenData,
  onOpenQuickAdd,
}: HeaderProps) {
  const { user, profile, signOut, savePreferences } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleToggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    toggleTheme();
    savePreferences({ theme: next }).catch(() => {});
  };

  const handleSignOut = async () => {
    setMenuOpen(false);
    await signOut();
    toast('Signed out successfully.', 'info');
  };

  const displayName = profile?.displayName || user?.displayName || 'PulseHub User';
  const email = profile?.email || user?.email || '';
  const photoURL = profile?.photoURL || user?.photoURL || null;
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Logo badge */}
        <button
          type="button"
          onClick={() => onSelectWorkspace('overview')}
          className="flex items-center gap-2.5 text-left shrink-0 group"
        >
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-sm group-hover:bg-indigo-700 transition-colors">
            <Activity className="w-5 h-5" />
          </div>
          <div className="hidden sm:block">
            <div className="text-sm font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
              PulseHub
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
              Finance · Loans · Freelance · Feed
            </div>
          </div>
        </button>

        {/* Center: Desktop Primary Nav Pills */}
        <nav
          aria-label="Primary workspaces"
          className="hidden lg:flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/70"
        >
          {NAV_ITEMS.map((item) => {
            const active = workspace === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectWorkspace(item.id)}
                className={`relative px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span>{item.label}</span>
                {item.id === 'feed' && unreadFeedCount > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-semibold bg-indigo-600 text-white">
                    {unreadFeedCount > 99 ? '99+' : unreadFeedCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Actions + Avatar */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSync}
            title="Google Sheets Sync Settings"
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Sync</span>
          </button>

          <button
            type="button"
            onClick={handleToggleTheme}
            title="Toggle Dark Mode"
            aria-label="Toggle dark mode"
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenData}
            title="Backup, Import & Demo Data"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Database className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Data</span>
          </button>

          <button
            type="button"
            onClick={onOpenQuickAdd}
            title="Quick Add (Shortcut: N)"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>

          {/* User Avatar Menu */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="User menu"
              className="w-8 h-8 rounded-full overflow-hidden border border-slate-300 dark:border-slate-600 bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 flex items-center justify-center text-xs font-semibold hover:ring-2 hover:ring-indigo-500/30 transition-all"
            >
              {photoURL ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoURL} alt={displayName} className="w-full h-full object-cover" />
              ) : (
                <span>{initials || 'U'}</span>
              )}
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-1.5 z-50">
                <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-slate-800">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {displayName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    handleToggleTheme();
                    setMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  <span>Switch to {theme === 'dark' ? 'Light' : 'Dark'} Mode</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenSync();
                  }}
                  className="w-full sm:hidden flex items-center gap-2.5 px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Sync Settings</span>
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Second-row Mobile Navigation */}
      <nav
        aria-label="Mobile workspaces"
        className="lg:hidden border-t border-slate-200/80 dark:border-slate-800 px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar"
      >
        {NAV_ITEMS.map((item) => {
          const active = workspace === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectWorkspace(item.id)}
              className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
                active
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <span>{item.shortLabel}</span>
              {item.id === 'feed' && unreadFeedCount > 0 && (
                <span
                  className={`inline-flex items-center justify-center min-w-[16px] h-[16px] px-1 rounded-full text-[10px] font-semibold ${
                    active ? 'bg-white text-indigo-700' : 'bg-indigo-600 text-white'
                  }`}
                >
                  {unreadFeedCount > 99 ? '99+' : unreadFeedCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}

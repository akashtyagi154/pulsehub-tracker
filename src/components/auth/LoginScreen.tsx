'use client';

import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Briefcase,
  BookOpen,
  Lock,
  Moon,
  ShieldCheck,
  Sun,
  Wallet,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';

const HIGHLIGHTS = [
  {
    icon: Wallet,
    title: 'Operating Cash Flow & Loans',
    desc: 'Earned income separated from borrowed inflows, trailing 3-month budget auto-fill, and Avalanche vs Snowball payoff simulator.',
  },
  {
    icon: Briefcase,
    title: 'Freelance CRM & Portfolio',
    desc: 'Digital marketing learning roadmap, client pipeline, release changelog, daily checklist, and industry updates.',
  },
  {
    icon: BookOpen,
    title: 'Curated Knowledge Feed',
    desc: 'Visual briefs and tutorials spanning Paid Media, Analytics & GEO, Personal Finance, and AI workflows.',
  },
  {
    icon: ShieldCheck,
    title: 'Private Multi-User Isolation',
    desc: 'Every user’s records live strictly under /users/{uid}/... protected by Firebase Auth & Firestore security rules.',
  },
];

export function LoginScreen() {
  const { signIn, configured, authError } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const [signingIn, setSigningIn] = useState(false);

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      await signIn();
      toast('Signed in to PulseHub.', 'success');
    } catch {
      toast('Sign-in was cancelled or failed. Check Firebase configuration.', 'error');
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] dark:bg-[#0f172a] text-slate-900 dark:text-slate-100">
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-sm">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight">PulseHub</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Finance · Loans · Freelance · Feed
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-16 grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7 space-y-6">
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
            One private command center for your finances, loans, clients &amp; learning.
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
            Track true operating cash flow in INR, simulate debt payoff timelines, run your
            freelance pipeline, and stay sharp with a curated knowledge feed — synced across
            devices behind Google Sign-In.
          </p>

          <div className="grid sm:grid-cols-2 gap-4 pt-2">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs"
                >
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-3">
                    <Icon className="w-4.5 h-4.5" />
                  </div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-indigo-600 flex items-center justify-center text-white">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Sign in to PulseHub
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Private per-user workspace · Zero shared data
                </p>
              </div>
            </div>

            {!configured && (
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                <strong>Firebase setup required:</strong> Copy{' '}
                <code className="font-mono bg-amber-100/80 dark:bg-amber-500/20 px-1 py-0.5 rounded">
                  .env.example
                </code>{' '}
                to{' '}
                <code className="font-mono bg-amber-100/80 dark:bg-amber-500/20 px-1 py-0.5 rounded">
                  .env.local
                </code>{' '}
                with your Firebase project credentials, enable Google Sign-In, and deploy{' '}
                <code className="font-mono bg-amber-100/80 dark:bg-amber-500/20 px-1 py-0.5 rounded">
                  firestore.rules
                </code>
                .
              </div>
            )}

            {authError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300">
                {authError}
              </div>
            )}

            <button
              type="button"
              onClick={handleSignIn}
              disabled={!configured || signingIn}
              className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                />
              </svg>
              <span>{signingIn ? 'Opening Google Sign-In…' : 'Continue with Google'}</span>
            </button>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-3.5 h-3.5 text-emerald-500" />
                <span>Starts completely clean — no hardcoded personal data</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-500" />
                <span>One-click JSON backup import for PulseHub v3/v4</span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

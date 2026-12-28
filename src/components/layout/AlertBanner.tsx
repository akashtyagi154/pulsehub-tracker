'use client';

import React from 'react';
import { AlertTriangle, ArrowRight } from 'lucide-react';
import { useData } from '@/context/DataContext';
import { getUrgentSubscriptions } from '@/lib/finance';
import { formatCountdown, formatINR, formatShortDate } from '@/lib/format';

interface AlertBannerProps {
  onReview: () => void;
}

export function AlertBanner({ onReview }: AlertBannerProps) {
  const { data } = useData();
  const urgent = getUrgentSubscriptions(data.subscriptions, 7);

  if (urgent.length === 0) return null;

  const first = urgent[0];
  const extraCount = urgent.length - 1;

  return (
    <div className="bg-amber-50 dark:bg-amber-500/10 border-b border-amber-200 dark:border-amber-500/30">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 min-w-0">
          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <span className="font-semibold">
            {first.isTrial ? 'Active Trial Alert:' : 'Upcoming Renewal:'}
          </span>
          <span className="truncate">
            <strong>{first.name}</strong> ({formatINR(first.amount, first.currency)}) ·{' '}
            {first.nextDueDate ? formatShortDate(first.nextDueDate) : 'Set date'} (
            {formatCountdown(first.daysLeft)})
          </span>
          {extraCount > 0 && (
            <span className="shrink-0 px-1.5 py-0.5 rounded-full bg-amber-200/70 dark:bg-amber-500/20 font-medium text-[11px]">
              +{extraCount} more
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onReview}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-medium transition-colors shrink-0"
        >
          <span>Review</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

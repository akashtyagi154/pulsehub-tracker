'use client';

import React, { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  RotateCcw,
  Star,
  Trash2,
  Zap,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/context/ToastContext';
import { TOPIC_ACCENT } from '@/lib/feed';
import { formatShortDate } from '@/lib/format';
import type { FeedPostRecord } from '@/types/pulsehub';

interface FeedPostModalProps {
  post: FeedPostRecord | null;
  isSaved: boolean;
  isRead: boolean;
  onClose: () => void;
  onToggleSaved: (id: string) => void;
  onToggleRead: (id: string) => void;
  onDeleteCustom: (id: string) => Promise<void>;
}

export function FeedPostModal({
  post,
  isSaved,
  isRead,
  onClose,
  onToggleSaved,
  onToggleRead,
  onDeleteCustom,
}: FeedPostModalProps) {
  const { toast } = useToast();
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!post) return null;
  const accent = TOPIC_ACCENT[post.topic] || TOPIC_ACCENT['AI & Tech'];

  const handleCopyLink = async () => {
    const link = post.url || window.location.href;
    try {
      await navigator.clipboard.writeText(link);
      toast('Link copied to clipboard.', 'success');
    } catch {
      toast('Could not copy link.', 'error');
    }
  };

  return (
    <>
      <Modal
        open={Boolean(post)}
        onClose={onClose}
        title={post.title}
        subtitle={`${post.source} · ${formatShortDate(post.date)} · ${post.readTime}`}
        maxWidth="2xl"
      >
        <div className="space-y-5">
          {post.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={post.image}
              alt={post.title}
              className="w-full aspect-video object-cover rounded-xl"
            />
          ) : (
            <div
              className={`w-full h-24 rounded-xl bg-gradient-to-r ${accent.gradient} p-4 flex items-end justify-between`}
            >
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/20 text-white backdrop-blur-xs">
                  {post.topic}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white/20 text-white backdrop-blur-xs">
                  {post.format}
                </span>
              </div>
              {post.isCustom && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-900/50 text-white">
                  Custom Post
                </span>
              )}
            </div>
          )}

          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            {post.summary}
          </p>

          {post.takeaways && post.takeaways.length > 0 && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
                Key Takeaways
              </h3>
              <ul className="space-y-2">
                {post.takeaways.map((point, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm text-slate-800 dark:text-slate-200"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-2 shrink-0" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {post.action && (
            <div className="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/30 flex items-start gap-3">
              <Zap className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-indigo-900 dark:text-indigo-200">
                  Apply this next
                </div>
                <p className="text-xs sm:text-sm text-indigo-800/90 dark:text-indigo-300 mt-0.5">
                  {post.action}
                </p>
              </div>
            </div>
          )}

          {post.tags && post.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-0.5 rounded-full text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleSaved(post.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  isSaved
                    ? 'bg-amber-50 border-amber-300 text-amber-800 dark:bg-amber-500/15 dark:border-amber-500/40 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Star className={`w-3.5 h-3.5 ${isSaved ? 'fill-amber-500 text-amber-500' : ''}`} />
                <span>{isSaved ? 'Saved' : 'Save'}</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleRead(post.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {isRead ? <RotateCcw className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                <span>{isRead ? 'Mark Unread' : 'Mark Read'}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Link</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              {post.isCustom && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              )}
              {post.url && (
                <a
                  href={post.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  <span>Open Original</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete custom post?"
        message={`Remove "${post.title}" from your personal feed?`}
        confirmLabel="Delete"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          await onDeleteCustom(post.id);
          setConfirmDelete(false);
          onClose();
        }}
      />
    </>
  );
}

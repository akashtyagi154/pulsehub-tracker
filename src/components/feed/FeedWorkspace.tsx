'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  ExternalLink,
  LayoutGrid,
  List,
  Plus,
  RotateCcw,
  Search,
  Star,
} from 'lucide-react';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { TOPIC_ACCENT } from '@/lib/feed';
import { formatShortDate } from '@/lib/format';
import {
  FEED_FORMATS,
  FEED_TOPICS,
  type FeedPostRecord,
} from '@/types/pulsehub';
import { AddFeedPostModal } from './AddFeedPostModal';

type FeedTab = 'forYou' | 'unread' | 'saved';

interface FeedWorkspaceProps {
  onOpenPost: (post: FeedPostRecord) => void;
}

export function FeedWorkspace({ onOpenPost }: FeedWorkspaceProps) {
  const { data, allFeedPosts, toggleFeedRead, toggleFeedSaved } = useData();
  const { toast } = useToast();
  const [tab, setTab] = useState<FeedTab>('forYou');
  const [viewMode, setViewMode] = useState<'cards' | 'compact'>('cards');
  const [formatFilter, setFormatFilter] = useState('all');
  const [topicFilter, setTopicFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [addOpen, setAddOpen] = useState(false);

  const savedSet = useMemo(() => new Set(data.feedState.savedIds), [data.feedState.savedIds]);
  const readSet = useMemo(() => new Set(data.feedState.readIds), [data.feedState.readIds]);

  const unreadCount = allFeedPosts.filter((p) => !readSet.has(p.id)).length;
  const savedCount = allFeedPosts.filter((p) => savedSet.has(p.id)).length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allFeedPosts.filter((p) => {
      if (tab === 'unread' && readSet.has(p.id)) return false;
      if (tab === 'saved' && !savedSet.has(p.id)) return false;
      if (formatFilter !== 'all' && p.format !== formatFilter) return false;
      if (topicFilter !== 'all' && p.topic !== topicFilter) return false;
      if (q) {
        const hay = `${p.title} ${p.summary} ${p.source} ${(p.tags || []).join(' ')} ${(p.takeaways || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allFeedPosts, tab, formatFilter, topicFilter, query, readSet, savedSet]);

  const handleToggleSave = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    void toggleFeedSaved(id).catch(() => toast('Failed to update bookmark.', 'error'));
  };

  const handleToggleRead = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    void toggleFeedRead(id).catch(() => toast('Failed to update read status.', 'error'));
  };

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Curated Knowledge Feed
              </h1>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-600 text-white">
                  {unreadCount} unread
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Visual briefs &amp; notes tailored to Paid Media, Analytics &amp; GEO, Finance, and AI &amp; Tech.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              aria-label="Cards view"
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'cards'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('compact')}
              aria-label="Compact view"
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'compact'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Post</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setTab('forYou')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 ${
                tab === 'forYou'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <span>For You</span>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-200/80 dark:bg-slate-700">
                {allFeedPosts.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setTab('unread')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 ${
                tab === 'unread'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <span>Unread</span>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                {unreadCount}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setTab('saved')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 ${
                tab === 'saved'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <span>Saved</span>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                {savedCount}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px] justify-end">
            <select
              value={formatFilter}
              onChange={(e) => setFormatFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            >
              <option value="all">All Formats</option>
              {FEED_FORMATS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>

            <div className="relative flex-1 min-w-[180px] max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title, tags, takeaways..."
                className="w-full pl-8 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Topic Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setTopicFilter('all')}
            className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
              topicFilter === 'all'
                ? 'bg-slate-900 text-white dark:bg-indigo-600'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            All Topics
          </button>
          {FEED_TOPICS.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => setTopicFilter(topic)}
              className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                topicFilter === topic
                  ? 'bg-slate-900 text-white dark:bg-indigo-600'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {topic}
            </button>
          ))}
        </div>
      </div>

      {/* Posts Grid / List */}
      {filtered.length === 0 ? (
        <div className="py-16 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-sm text-slate-500">
          No posts match your current filters.
        </div>
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((post) => {
            const accent = TOPIC_ACCENT[post.topic] || TOPIC_ACCENT['AI & Tech'];
            const saved = savedSet.has(post.id);
            const read = readSet.has(post.id);

            return (
              <article
                key={post.id}
                onClick={() => onOpenPost(post)}
                className={`cursor-pointer group rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 shadow-xs transition-all flex flex-col ${
                  read ? 'opacity-80' : ''
                }`}
              >
                {post.kind === 'visual' ? (
                  <div
                    className={`aspect-video w-full relative overflow-hidden bg-gradient-to-br ${accent.gradient} p-4 flex flex-col justify-between`}
                  >
                    {post.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={post.image}
                        alt={post.title}
                        className="absolute inset-0 w-full h-full object-cover opacity-50 group-hover:scale-105 transition-transform duration-300"
                      />
                    )}
                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/20 text-white backdrop-blur-xs">
                        {post.format}
                      </span>
                      {read && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/80 text-white">
                          Read
                        </span>
                      )}
                    </div>
                    <h3 className="relative z-10 text-base font-bold text-white leading-snug line-clamp-2">
                      {post.title}
                    </h3>
                  </div>
                ) : (
                  <div className={`h-1.5 w-full bg-gradient-to-r ${accent.strip}`} />
                )}

                <div className="p-4 flex-1 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className={`px-2 py-0.5 rounded-full font-semibold ${accent.badge}`}>
                      {post.topic}
                    </span>
                    <span className="text-slate-400 truncate">
                      {post.source} · {formatShortDate(post.date)}
                    </span>
                  </div>

                  {post.kind !== 'visual' && (
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {post.title}
                    </h3>
                  )}

                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3">
                    {post.summary}
                  </p>

                  {post.kind !== 'visual' && post.takeaways && post.takeaways.length > 0 && (
                    <ul className="space-y-1 pt-1">
                      {post.takeaways.slice(0, 2).map((tk, idx) => (
                        <li
                          key={idx}
                          className="text-[11px] text-slate-500 dark:text-slate-400 flex items-start gap-1.5"
                        >
                          <span className="text-indigo-500 font-bold">•</span>
                          <span className="line-clamp-1">{tk}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                      Read brief →
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => handleToggleSave(post.id, e)}
                        title={saved ? 'Remove bookmark' : 'Bookmark'}
                        className="p-1.5 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-500/10"
                      >
                        <Star
                          className={`w-3.5 h-3.5 ${
                            saved ? 'fill-amber-500 text-amber-500' : 'text-slate-400'
                          }`}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleToggleRead(post.id, e)}
                        title={read ? 'Mark unread' : 'Mark read'}
                        className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-emerald-600"
                      >
                        {read ? (
                          <RotateCcw className="w-3.5 h-3.5" />
                        ) : (
                          <Check className="w-3.5 h-3.5" />
                        )}
                      </button>
                      {post.url && (
                        <a
                          href={post.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          title="Open original"
                          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-indigo-600"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
          {filtered.map((post) => {
            const accent = TOPIC_ACCENT[post.topic] || TOPIC_ACCENT['AI & Tech'];
            const saved = savedSet.has(post.id);
            const read = readSet.has(post.id);
            return (
              <div
                key={post.id}
                onClick={() => onOpenPost(post)}
                className={`cursor-pointer p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors ${
                  read ? 'opacity-75' : ''
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${accent.badge}`}>
                      {post.topic}
                    </span>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {post.format}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {post.source} · {formatShortDate(post.date)}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {post.title}
                  </h3>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => handleToggleSave(post.id, e)}
                    className="p-1.5 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-500/10"
                  >
                    <Star
                      className={`w-4 h-4 ${saved ? 'fill-amber-500 text-amber-500' : 'text-slate-400'}`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleToggleRead(post.id, e)}
                    className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
                  >
                    {read ? <RotateCcw className="w-4 h-4" /> : <Check className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AddFeedPostModal open={addOpen} onClose={() => setAddOpen(false)} />
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { generateId, normalizeUrl, todayISO } from '@/lib/format';
import {
  FEED_FORMATS,
  FEED_TOPICS,
  type FeedFormat,
  type FeedKind,
  type FeedTopic,
} from '@/types/pulsehub';

interface AddFeedPostModalProps {
  open: boolean;
  onClose: () => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800';

export function AddFeedPostModal({ open, onClose }: AddFeedPostModalProps) {
  const { saveCustomFeedPost } = useData();
  const { toast } = useToast();
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState<FeedTopic>('Paid Media');
  const [format, setFormat] = useState<FeedFormat>('Guide');
  const [kind, setKind] = useState<FeedKind>('brief');
  const [source, setSource] = useState('');
  const [url, setUrl] = useState('');
  const [summary, setSummary] = useState('');
  const [tags, setTags] = useState('');
  const [takeaways, setTakeaways] = useState('');
  const [action, setAction] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast('Post title is required.', 'warning');
      return;
    }
    setSaving(true);
    try {
      await saveCustomFeedPost({
        id: generateId('fp'),
        title: title.trim(),
        topic,
        format,
        kind,
        source: source.trim() || 'Personal Bookmark',
        date: todayISO(),
        readTime: '4 min read',
        url: normalizeUrl(url),
        summary: summary.trim() || 'Saved note in your private PulseHub feed.',
        takeaways: takeaways
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
        action: action.trim(),
        tags: tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        isCustom: true,
      });
      setTitle('');
      setSource('');
      setUrl('');
      setSummary('');
      setTags('');
      setTakeaways('');
      setAction('');
      toast('Saved custom post to your Knowledge Feed.', 'success');
      onClose();
    } catch {
      toast('Could not save post.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add Post / Bookmark"
      subtitle="Stored privately under /users/{uid}/customFeedPosts."
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label className="block text-xs font-medium mb-1">Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. GA4 Server-Side Tagging Checklist"
            className={inputCls}
            required
          />
        </div>
        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1">Topic</label>
            <select
              value={topic}
              onChange={(e) => setTopic(e.target.value as FeedTopic)}
              className={inputCls}
            >
              {FEED_TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Format</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as FeedFormat)}
              className={inputCls}
            >
              {FEED_FORMATS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Card Style</label>
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as FeedKind)}
              className={inputCls}
            >
              <option value="brief">Textual Brief</option>
              <option value="visual">Visual Editorial</option>
            </select>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1">Source</label>
            <input
              type="text"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="Blog / YouTube / X"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">URL (optional)</label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className={inputCls}
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Summary</label>
          <textarea
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">
            Key Takeaways (one per line, optional)
          </label>
          <textarea
            rows={2}
            value={takeaways}
            onChange={(e) => setTakeaways(e.target.value)}
            placeholder="First takeaway&#10;Second takeaway"
            className={inputCls}
          />
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1">Apply this next (optional)</label>
            <input
              type="text"
              value={action}
              onChange={(e) => setAction(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Tags (comma-separated)</label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="SEO, Paid Media, AI"
              className={inputCls}
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? 'Saving…' : 'Save Post'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

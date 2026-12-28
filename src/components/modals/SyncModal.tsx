'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, Save } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/context/AuthContext';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { buildExportBackup } from '@/lib/backup';

interface SyncModalProps {
  open: boolean;
  onClose: () => void;
}

export function SyncModal({ open, onClose }: SyncModalProps) {
  const { profile, savePreferences } = useAuth();
  const { data } = useData();
  const { toast } = useToast();
  const [url, setUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    if (open) {
      setUrl(profile?.sheetsWebhookUrl || '');
    }
  }, [open, profile?.sheetsWebhookUrl]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await savePreferences({ sheetsWebhookUrl: url.trim() });
      toast('Saved Google Apps Script sync URL to your profile.', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to save sync URL.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePushSync = async () => {
    const endpoint = url.trim();
    if (!endpoint) {
      toast('Enter your Google Apps Script Web App URL first.', 'warning');
      return;
    }
    setSyncing(true);
    try {
      await fetch(endpoint, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildExportBackup(data)),
      });
      const now = new Date().toISOString();
      await savePreferences({ sheetsWebhookUrl: endpoint, lastSyncAt: now });
      toast('Sync snapshot pushed to your Google Apps Script endpoint.', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Sheet sync push failed.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Google Sheets Sync (Optional)"
      subtitle="Connect your own Google Apps Script Web App URL — stored privately per user in Firestore."
      maxWidth="md"
    >
      <div className="space-y-4">
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-xs text-emerald-800 dark:text-emerald-200 flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Cloud Firestore real-time sync is already active across all your signed-in tabs and
            devices. This bridge is optional for mirroring data to a personal Google Sheet.
          </span>
        </div>

        <div>
          <label
            htmlFor="sheets-webhook-url"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Apps Script Web App URL
          </label>
          <input
            id="sheets-webhook-url"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://script.google.com/macros/s/.../exec"
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {profile?.lastSyncAt && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
              Last pushed: {new Date(profile.lastSyncAt).toLocaleString('en-IN')}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving…' : 'Save URL'}</span>
          </button>
          <button
            type="button"
            onClick={handlePushSync}
            disabled={syncing || !url.trim()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            <span>{syncing ? 'Pushing…' : 'Push Snapshot'}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}

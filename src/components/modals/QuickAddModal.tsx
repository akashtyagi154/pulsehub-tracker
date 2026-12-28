'use client';

import React, { useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Briefcase,
  Landmark,
  TrendingUp,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { useData } from '@/context/DataContext';
import { useToast } from '@/context/ToastContext';
import { getSuggestedCategories } from '@/lib/finance';
import { generateId, normalizeUrl, todayISO } from '@/lib/format';
import {
  FEED_FORMATS,
  FEED_TOPICS,
  TRANSACTION_TYPES,
  type ClientStatus,
  type FeedFormat,
  type FeedTopic,
  type InvestmentClass,
  type QuickAddKind,
  type TransactionType,
} from '@/types/pulsehub';

interface QuickAddModalProps {
  open: boolean;
  onClose: () => void;
  defaultKind?: QuickAddKind;
}

const TABS: { id: QuickAddKind; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'transaction', label: 'Transaction', icon: ArrowLeftRight },
  { id: 'loan', label: 'Loan', icon: Landmark },
  { id: 'client', label: 'Client Lead', icon: Briefcase },
  { id: 'investment', label: 'Investment', icon: TrendingUp },
  { id: 'feedPost', label: 'Feed Post', icon: BookOpen },
];

const inputCls =
  'w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500';
const labelCls = 'block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1';

export function QuickAddModal({ open, onClose, defaultKind = 'transaction' }: QuickAddModalProps) {
  const {
    data,
    saveTransaction,
    saveLoan,
    saveClient,
    saveInvestment,
    saveCustomFeedPost,
  } = useData();
  const { toast } = useToast();
  const [kind, setKind] = useState<QuickAddKind>(defaultKind);
  const [saving, setSaving] = useState(false);

  // Transaction fields
  const [txDate, setTxDate] = useState(todayISO());
  const [txDesc, setTxDesc] = useState('');
  const [txType, setTxType] = useState<TransactionType>('Expense');
  const [txCategory, setTxCategory] = useState('Food & Dining');
  const [txAccount, setTxAccount] = useState('Primary');
  const [txAmount, setTxAmount] = useState('');
  const [txNotes, setTxNotes] = useState('');

  // Loan fields
  const [loanName, setLoanName] = useState('');
  const [loanLender, setLoanLender] = useState('');
  const [loanPrincipal, setLoanPrincipal] = useState('');
  const [loanOverdue, setLoanOverdue] = useState('0');
  const [loanRate, setLoanRate] = useState('18');
  const [loanEmi, setLoanEmi] = useState('');
  const [loanDue, setLoanDue] = useState(todayISO());

  // Client fields
  const [clName, setClName] = useState('');
  const [clCompany, setClCompany] = useState('');
  const [clService, setClService] = useState('Paid Media Management');
  const [clStatus, setClStatus] = useState<ClientStatus>('Lead');
  const [clValue, setClValue] = useState('');
  const [clContact, setClContact] = useState('');

  // Investment fields
  const [invName, setInvName] = useState('');
  const [invClass, setInvClass] = useState<InvestmentClass>('SIP');
  const [invPlatform, setInvPlatform] = useState('');
  const [invInvested, setInvInvested] = useState('');
  const [invCurrent, setInvCurrent] = useState('');
  const [invSip, setInvSip] = useState('');

  // Feed post fields
  const [fpTitle, setFpTitle] = useState('');
  const [fpTopic, setFpTopic] = useState<FeedTopic>('Paid Media');
  const [fpFormat, setFpFormat] = useState<FeedFormat>('Guide');
  const [fpSource, setFpSource] = useState('');
  const [fpUrl, setFpUrl] = useState('');
  const [fpSummary, setFpSummary] = useState('');
  const [fpTags, setFpTags] = useState('');

  const categories = getSuggestedCategories(data.transactions);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const now = new Date().toISOString();
      if (kind === 'transaction') {
        const amount = Math.abs(parseFloat(txAmount));
        if (!txDesc.trim() || !Number.isFinite(amount) || amount <= 0) {
          toast('Enter a description and positive amount.', 'warning');
          return;
        }
        await saveTransaction({
          id: generateId('tx'),
          date: txDate || todayISO(),
          description: txDesc.trim(),
          category: txCategory.trim() || 'Other',
          type: txType,
          account: txAccount.trim() || 'Primary',
          amount,
          currency: 'INR',
          refId: '',
          notes: txNotes.trim(),
          createdAt: now,
          updatedAt: now,
        });
        setTxDesc('');
        setTxAmount('');
        setTxNotes('');
        toast('Transaction added.', 'success');
      } else if (kind === 'loan') {
        const principal = Math.max(0, parseFloat(loanPrincipal) || 0);
        if (!loanName.trim() || principal <= 0) {
          toast('Enter a loan name and principal amount.', 'warning');
          return;
        }
        const overdue = Math.max(0, parseFloat(loanOverdue) || 0);
        await saveLoan({
          id: generateId('loan'),
          name: loanName.trim(),
          lender: loanLender.trim() || loanName.trim(),
          principal,
          overdue,
          foreclosureTotal: principal,
          interestRate: Math.max(0, parseFloat(loanRate) || 0),
          emi: Math.max(0, parseFloat(loanEmi) || 0),
          dueDate: loanDue,
          status: overdue > 0 ? 'Overdue' : 'Active',
          notes: '',
        });
        setLoanName('');
        setLoanLender('');
        setLoanPrincipal('');
        toast('Loan added.', 'success');
      } else if (kind === 'client') {
        if (!clName.trim()) {
          toast('Enter the prospect or client name.', 'warning');
          return;
        }
        await saveClient({
          id: generateId('cl'),
          name: clName.trim(),
          company: clCompany.trim(),
          service: clService.trim(),
          status: clStatus,
          value: Math.max(0, parseFloat(clValue) || 0),
          contact: clContact.trim(),
          nextAction: '',
          notes: '',
        });
        setClName('');
        setClCompany('');
        setClValue('');
        setClContact('');
        toast('Client lead added.', 'success');
      } else if (kind === 'investment') {
        if (!invName.trim()) {
          toast('Enter the investment holding name.', 'warning');
          return;
        }
        const invested = Math.max(0, parseFloat(invInvested) || 0);
        const current = Math.max(0, parseFloat(invCurrent) || invested);
        await saveInvestment({
          id: generateId('inv'),
          name: invName.trim(),
          assetClass: invClass,
          platform: invPlatform.trim(),
          investedAmount: invested,
          currentValue: current,
          sipAmount: Math.max(0, parseFloat(invSip) || 0),
          sipDate: '',
          notes: '',
        });
        setInvName('');
        setInvInvested('');
        setInvCurrent('');
        setInvSip('');
        toast('Investment holding added.', 'success');
      } else {
        if (!fpTitle.trim()) {
          toast('Enter a title for the feed post or bookmark.', 'warning');
          return;
        }
        await saveCustomFeedPost({
          id: generateId('fp'),
          title: fpTitle.trim(),
          topic: fpTopic,
          format: fpFormat,
          kind: 'brief',
          source: fpSource.trim() || 'Saved Bookmark',
          date: todayISO(),
          readTime: '4 min read',
          url: normalizeUrl(fpUrl),
          summary: fpSummary.trim() || 'Saved reference note in your personal feed.',
          takeaways: [],
          action: '',
          tags: fpTags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
          isCustom: true,
        });
        setFpTitle('');
        setFpSource('');
        setFpUrl('');
        setFpSummary('');
        setFpTags('');
        toast('Post saved to your personal feed.', 'success');
      }
      onClose();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to save entry.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Quick Add"
      subtitle="Shortcut: Press N anywhere to add a record."
      maxWidth="lg"
    >
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-4 mb-4 border-b border-slate-200 dark:border-slate-800">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = kind === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setKind(t.id)}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                active
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {kind === 'transaction' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Date</label>
                <input
                  type="date"
                  value={txDate}
                  onChange={(e) => setTxDate(e.target.value)}
                  className={inputCls}
                  required
                />
              </div>
              <div>
                <label className={labelCls}>Amount (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  value={txAmount}
                  onChange={(e) => setTxAmount(e.target.value)}
                  placeholder="2500"
                  className={inputCls}
                  required
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>Description</label>
              <input
                type="text"
                value={txDesc}
                onChange={(e) => setTxDesc(e.target.value)}
                placeholder="e.g. Client retainer or groceries"
                className={inputCls}
                required
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={labelCls}>Type</label>
                <select
                  value={txType}
                  onChange={(e) => setTxType(e.target.value as TransactionType)}
                  className={inputCls}
                >
                  {TRANSACTION_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Category</label>
                <input
                  list="quick-tx-cats"
                  value={txCategory}
                  onChange={(e) => setTxCategory(e.target.value)}
                  className={inputCls}
                />
                <datalist id="quick-tx-cats">
                  {categories.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className={labelCls}>Account</label>
                <input
                  list="quick-tx-accs"
                  value={txAccount}
                  onChange={(e) => setTxAccount(e.target.value)}
                  className={inputCls}
                />
                <datalist id="quick-tx-accs">
                  {data.accounts.map((a) => (
                    <option key={a.id} value={a.name} />
                  ))}
                </datalist>
              </div>
            </div>
            <div>
              <label className={labelCls}>Notes (optional)</label>
              <input
                type="text"
                value={txNotes}
                onChange={(e) => setTxNotes(e.target.value)}
                className={inputCls}
              />
            </div>
          </>
        )}

        {kind === 'loan' && (
          <>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Loan Name</label>
                <input
                  type="text"
                  value={loanName}
                  onChange={(e) => setLoanName(e.target.value)}
                  placeholder="e.g. Personal Loan"
                  className={inputCls}
                  required
                />
              </div>
              <div>
                <label className={labelCls}>Lender</label>
                <input
                  type="text"
                  value={loanLender}
                  onChange={(e) => setLoanLender(e.target.value)}
                  placeholder="e.g. HDFC / Bank"
                  className={inputCls}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className={labelCls}>Principal (₹)</label>
                <input
                  type="number"
                  value={loanPrincipal}
                  onChange={(e) => setLoanPrincipal(e.target.value)}
                  className={inputCls}
                  required
                />
              </div>
              <div>
                <label className={labelCls}>Overdue (₹)</label>
                <input
                  type="number"
                  value={loanOverdue}
                  onChange={(e) => setLoanOverdue(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>APR (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={loanRate}
                  onChange={(e) => setLoanRate(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>EMI (₹)</label>
                <input
                  type="number"
                  value={loanEmi}
                  onChange={(e) => setLoanEmi(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>Next Due Date</label>
              <input
                type="date"
                value={loanDue}
                onChange={(e) => setLoanDue(e.target.value)}
                className={inputCls}
              />
            </div>
          </>
        )}

        {kind === 'client' && (
          <>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Contact Name</label>
                <input
                  type="text"
                  value={clName}
                  onChange={(e) => setClName(e.target.value)}
                  className={inputCls}
                  required
                />
              </div>
              <div>
                <label className={labelCls}>Company</label>
                <input
                  type="text"
                  value={clCompany}
                  onChange={(e) => setClCompany(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className={labelCls}>Service</label>
                <input
                  type="text"
                  value={clService}
                  onChange={(e) => setClService(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Stage</label>
                <select
                  value={clStatus}
                  onChange={(e) => setClStatus(e.target.value as ClientStatus)}
                  className={inputCls}
                >
                  {(['Lead', 'Contacted', 'Proposal', 'Won', 'Lost'] as ClientStatus[]).map(
                    (s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    )
                  )}
                </select>
              </div>
              <div>
                <label className={labelCls}>Deal Value (₹)</label>
                <input
                  type="number"
                  value={clValue}
                  onChange={(e) => setClValue(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>Email / Phone</label>
              <input
                type="text"
                value={clContact}
                onChange={(e) => setClContact(e.target.value)}
                className={inputCls}
              />
            </div>
          </>
        )}

        {kind === 'investment' && (
          <>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Holding Name</label>
                <input
                  type="text"
                  value={invName}
                  onChange={(e) => setInvName(e.target.value)}
                  placeholder="e.g. Nifty 50 Index Fund"
                  className={inputCls}
                  required
                />
              </div>
              <div>
                <label className={labelCls}>Asset Class</label>
                <select
                  value={invClass}
                  onChange={(e) => setInvClass(e.target.value as InvestmentClass)}
                  className={inputCls}
                >
                  {(['Mutual Fund', 'SIP', 'Stock', 'FD', 'Gold', 'EPF/PPF', 'Other'] as InvestmentClass[]).map(
                    (c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className={labelCls}>Invested (₹)</label>
                <input
                  type="number"
                  value={invInvested}
                  onChange={(e) => setInvInvested(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Current Value (₹)</label>
                <input
                  type="number"
                  value={invCurrent}
                  onChange={(e) => setInvCurrent(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Monthly SIP (₹)</label>
                <input
                  type="number"
                  value={invSip}
                  onChange={(e) => setInvSip(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Platform</label>
                <input
                  type="text"
                  value={invPlatform}
                  onChange={(e) => setInvPlatform(e.target.value)}
                  placeholder="Zerodha / Groww"
                  className={inputCls}
                />
              </div>
            </div>
          </>
        )}

        {kind === 'feedPost' && (
          <>
            <div>
              <label className={labelCls}>Title</label>
              <input
                type="text"
                value={fpTitle}
                onChange={(e) => setFpTitle(e.target.value)}
                placeholder="Article, tool, or note title"
                className={inputCls}
                required
              />
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className={labelCls}>Topic</label>
                <select
                  value={fpTopic}
                  onChange={(e) => setFpTopic(e.target.value as FeedTopic)}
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
                <label className={labelCls}>Format</label>
                <select
                  value={fpFormat}
                  onChange={(e) => setFpFormat(e.target.value as FeedFormat)}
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
                <label className={labelCls}>Source</label>
                <input
                  type="text"
                  value={fpSource}
                  onChange={(e) => setFpSource(e.target.value)}
                  placeholder="Blog / YouTube"
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>URL (optional)</label>
              <input
                type="url"
                value={fpUrl}
                onChange={(e) => setFpUrl(e.target.value)}
                placeholder="https://..."
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Summary</label>
              <textarea
                rows={3}
                value={fpSummary}
                onChange={(e) => setFpSummary(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Tags (comma-separated)</label>
              <input
                type="text"
                value={fpTags}
                onChange={(e) => setFpTags(e.target.value)}
                placeholder="GA4, Paid Search, Automation"
                className={inputCls}
              />
            </div>
          </>
        )}

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-xs sm:text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors disabled:opacity-60"
          >
            {saving ? 'Saving…' : 'Save Entry'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

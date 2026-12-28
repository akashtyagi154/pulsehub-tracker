import * as XLSX from 'xlsx';
import type {
  AccountRecord,
  BudgetRecord,
  ClientRecord,
  FeedPostRecord,
  FeedStateRecord,
  InvestmentRecord,
  KeepTaskRecord,
  LoanRecord,
  PortfolioTaskRecord,
  PulseHubBackupPayload,
  PulseHubData,
  SkillRecord,
  SubscriptionRecord,
  TransactionRecord,
  TransactionType,
  UpdateRecord,
} from '@/types/pulsehub';
import { TRANSACTION_TYPES } from '@/types/pulsehub';
import { generateId, todayISO } from './format';

export function buildExportBackup(data: PulseHubData): PulseHubBackupPayload {
  return {
    version: '4.0',
    exportedAt: new Date().toISOString(),
    transactions: data.transactions,
    accounts: data.accounts,
    budgets: data.budgets,
    loans: data.loans,
    subscriptions: data.subscriptions,
    investments: data.investments,
    skills: data.skills,
    clients: data.clients,
    portfolioTasks: data.portfolioTasks,
    keepTasks: data.keepTasks,
    updates: data.updates,
    feedState: data.feedState,
    customFeedPosts: data.customFeedPosts,
  };
}

function asArray(val: unknown): Record<string, unknown>[] {
  return Array.isArray(val)
    ? (val.filter((x) => x && typeof x === 'object') as Record<string, unknown>[])
    : [];
}

function str(val: unknown, fallback = ''): string {
  return typeof val === 'string' ? val : val === null || val === undefined ? fallback : String(val);
}

function num(val: unknown, fallback = 0): number {
  const n = typeof val === 'number' ? val : parseFloat(String(val ?? '').replace(/[₹,\s]/g, ''));
  return Number.isFinite(n) ? n : fallback;
}

function normalizeTxType(val: unknown): TransactionType {
  const s = str(val, 'Expense').trim();
  const match = TRANSACTION_TYPES.find((t) => t.toLowerCase() === s.toLowerCase());
  if (match) return match;
  if (/income|salary|retainer|earning/i.test(s)) return 'Earned Income';
  if (/disburse|borrow|loan credit/i.test(s)) return 'Debt Disbursement';
  if (/debt payment|emi|repay/i.test(s)) return 'Debt Payment';
  if (/self|transfer|sweep/i.test(s)) return 'Self Transfer';
  if (/refund|cashback|reversal/i.test(s)) return 'Refund';
  return 'Expense';
}

/**
 * Parses PulseHub v3 (legacy single-file HTML) and v4 (Next.js/Firestore) JSON backups
 * and normalizes all collections into the strict Firestore schema.
 */
export function parsePulseHubBackupJSON(rawText: string): PulseHubBackupPayload {
  const parsed = JSON.parse(rawText) as Record<string, unknown>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Backup JSON must be an object.');
  }

  const now = new Date().toISOString();

  const transactions: TransactionRecord[] = asArray(parsed.transactions).map((r) => ({
    id: str(r.id) || generateId('tx'),
    date: str(r.date, todayISO()).slice(0, 10),
    description: str(r.description || r.title || r.narration, 'Transaction'),
    category: str(r.category, 'Other'),
    type: normalizeTxType(r.type),
    account: str(r.account, 'Primary'),
    amount: Math.abs(num(r.amount)),
    currency: str(r.currency, 'INR'),
    refId: str(r.refId || r.ref),
    notes: str(r.notes),
    createdAt: str(r.createdAt, now),
    updatedAt: str(r.updatedAt, now),
  }));

  const accounts: AccountRecord[] = asArray(parsed.accounts).map((r) => ({
    id: str(r.id) || generateId('acc'),
    name: str(r.name, 'Account'),
    type: (str(r.type, 'Bank Account') as AccountRecord['type']),
    balance: num(r.balance),
    currency: str(r.currency, 'INR'),
    institution: str(r.institution || r.bank),
    lastUpdated: str(r.lastUpdated, todayISO()),
  }));

  const budgets: BudgetRecord[] = asArray(parsed.budgets).map((r) => ({
    id: str(r.id) || generateId('bud'),
    category: str(r.category, 'Other'),
    planned: Math.max(0, num(r.planned ?? r.limit ?? r.budget)),
    currency: str(r.currency, 'INR'),
    updatedAt: str(r.updatedAt, now),
  }));

  const loans: LoanRecord[] = asArray(parsed.loans).map((r) => ({
    id: str(r.id) || generateId('loan'),
    name: str(r.name || r.lender, 'Loan'),
    lender: str(r.lender || r.name),
    principal: Math.max(0, num(r.principal)),
    overdue: Math.max(0, num(r.overdue)),
    foreclosureTotal: Math.max(0, num(r.foreclosureTotal ?? r.foreclosure ?? r.totalDue ?? r.principal)),
    interestRate: Math.max(0, num(r.interestRate ?? r.apr ?? r.rate, 18)),
    emi: Math.max(0, num(r.emi)),
    dueDate: str(r.dueDate || r.nextDueDate),
    status: (str(r.status, num(r.overdue) > 0 ? 'Overdue' : 'Active') as LoanRecord['status']),
    notes: str(r.notes),
  }));

  const subscriptions: SubscriptionRecord[] = asArray(parsed.subscriptions).map((r) => ({
    id: str(r.id) || generateId('sub'),
    name: str(r.name, 'Subscription'),
    amount: Math.max(0, num(r.amount)),
    currency: str(r.currency, 'INR'),
    billingCycle: (str(r.billingCycle || r.cycle, 'Monthly') as SubscriptionRecord['billingCycle']),
    nextDueDate: str(r.nextDueDate || r.dueDate || r.renewalDate),
    status: (str(r.status, r.isTrial ? 'Trial' : 'Active') as SubscriptionRecord['status']),
    isTrial: Boolean(r.isTrial),
    cancelUrl: str(r.cancelUrl || r.url),
    notes: str(r.notes),
  }));

  const investments: InvestmentRecord[] = asArray(parsed.investments).map((r) => ({
    id: str(r.id) || generateId('inv'),
    name: str(r.name, 'Investment'),
    assetClass: (str(r.assetClass || r.type, 'Mutual Fund') as InvestmentRecord['assetClass']),
    platform: str(r.platform),
    investedAmount: Math.max(0, num(r.investedAmount ?? r.invested)),
    currentValue: Math.max(0, num(r.currentValue ?? r.current ?? r.investedAmount ?? r.invested)),
    sipAmount: Math.max(0, num(r.sipAmount)),
    sipDate: str(r.sipDate),
    notes: str(r.notes),
  }));

  const skills: SkillRecord[] = asArray(parsed.skills).map((r) => ({
    id: str(r.id) || generateId('sk'),
    code: str(r.code),
    module: str(r.module, 'General'),
    topic: str(r.topic || r.title, 'Topic'),
    status: (str(r.status, 'Not Started') as SkillRecord['status']),
    hoursLogged: Math.max(0, num(r.hoursLogged ?? r.hours)),
    targetHours: Math.max(1, num(r.targetHours ?? r.target, 10)),
    notes: str(r.notes),
    resourceUrl: str(r.resourceUrl || r.url),
  }));

  const clients: ClientRecord[] = asArray(parsed.clients).map((r) => ({
    id: str(r.id) || generateId('cl'),
    name: str(r.name, 'Client'),
    company: str(r.company),
    service: str(r.service),
    status: (str(r.status, 'Lead') as ClientRecord['status']),
    value: Math.max(0, num(r.value)),
    contact: str(r.contact || r.email),
    nextAction: str(r.nextAction),
    notes: str(r.notes),
  }));

  const portfolioTasks: PortfolioTaskRecord[] = asArray(parsed.portfolioTasks).map((r) => ({
    id: str(r.id) || generateId('pt'),
    code: str(r.code),
    title: str(r.title || r.task, 'Task'),
    release: str(r.release, 'v1.0'),
    priority: (str(r.priority, 'Medium') as PortfolioTaskRecord['priority']),
    status: (str(r.status, 'Todo') as PortfolioTaskRecord['status']),
    notes: str(r.notes),
  }));

  // Supports both v4 `keepTasks` and v3 `tasks`
  const rawKeep = parsed.keepTasks ?? parsed.tasks;
  const keepTasks: KeepTaskRecord[] = asArray(rawKeep).map((r) => ({
    id: str(r.id) || generateId('kt'),
    title: str(r.title || r.text || r.task, 'Task'),
    scope: (str(r.scope, 'Today') as KeepTaskRecord['scope']),
    completed: Boolean(r.completed ?? r.done),
    notes: str(r.notes),
  }));

  // Supports both v4 `updates` and v3 `industryUpdates`
  const rawUpdates = parsed.updates ?? parsed.industryUpdates;
  const updates: UpdateRecord[] = asArray(rawUpdates).map((r) => ({
    id: str(r.id) || generateId('up'),
    title: str(r.title, 'Update'),
    topic: str(r.topic, 'Paid Media'),
    source: str(r.source),
    date: str(r.date, todayISO()),
    url: str(r.url),
    summary: str(r.summary),
  }));

  // Supports both v4 `feedState` + `customFeedPosts` and v3 `feed: { savedIds, readIds, customPosts }`
  const legacyFeed =
    parsed.feed && typeof parsed.feed === 'object'
      ? (parsed.feed as Record<string, unknown>)
      : null;
  const v4FeedState =
    parsed.feedState && typeof parsed.feedState === 'object'
      ? (parsed.feedState as Record<string, unknown>)
      : null;

  const feedState: FeedStateRecord = {
    savedIds: Array.isArray(v4FeedState?.savedIds ?? legacyFeed?.savedIds)
      ? ((v4FeedState?.savedIds ?? legacyFeed?.savedIds) as unknown[]).map((x) => String(x))
      : [],
    readIds: Array.isArray(v4FeedState?.readIds ?? legacyFeed?.readIds)
      ? ((v4FeedState?.readIds ?? legacyFeed?.readIds) as unknown[]).map((x) => String(x))
      : [],
    updatedAt: str(v4FeedState?.updatedAt, now),
  };

  const rawCustomPosts = parsed.customFeedPosts ?? legacyFeed?.customPosts;
  const customFeedPosts: FeedPostRecord[] = asArray(rawCustomPosts).map((r) => ({
    id: str(r.id) || generateId('fp'),
    title: str(r.title, 'Untitled Post'),
    topic: (str(r.topic, 'AI & Tech') as FeedPostRecord['topic']),
    format: (str(r.format, 'Guide') as FeedPostRecord['format']),
    kind: r.kind === 'visual' ? 'visual' : 'brief',
    source: str(r.source, 'Custom Bookmark'),
    date: str(r.date, todayISO()),
    readTime: str(r.readTime, '3 min read'),
    url: str(r.url),
    summary: str(r.summary),
    takeaways: Array.isArray(r.takeaways) ? r.takeaways.map((x) => String(x)) : [],
    action: str(r.action),
    tags: Array.isArray(r.tags) ? r.tags.map((x) => String(x)) : [],
    image: typeof r.image === 'string' && r.image ? r.image : undefined,
    isCustom: true,
  }));

  return {
    version: str(parsed.version, '4.0'),
    exportedAt: str(parsed.exportedAt, now),
    transactions,
    accounts,
    budgets,
    loans,
    subscriptions,
    investments,
    skills,
    clients,
    portfolioTasks,
    keepTasks,
    updates,
    feedState,
    customFeedPosts,
  };
}

export interface ImportedTransactionsResult {
  newTransactions: TransactionRecord[];
  duplicateCount: number;
  totalRows: number;
}

function buildTxKey(date: string, amount: number, descOrRef: string): string {
  return `${date.slice(0, 10)}|${Math.round(Math.abs(amount))}|${descOrRef.toLowerCase().trim()}`;
}

export async function parseTransactionsSpreadsheet(
  file: File,
  existing: TransactionRecord[]
): Promise<ImportedTransactionsResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error('The uploaded file contains no readable sheets.');
  }
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  const existingKeys = new Set<string>();
  const existingRefs = new Set<string>();
  for (const tx of existing) {
    existingKeys.add(buildTxKey(tx.date, tx.amount, tx.description));
    if (tx.refId?.trim()) {
      existingRefs.add(`${tx.date.slice(0, 10)}|${Math.round(Math.abs(tx.amount))}|${tx.refId.toLowerCase().trim()}`);
    }
  }

  const now = new Date().toISOString();
  const newTransactions: TransactionRecord[] = [];
  let duplicateCount = 0;

  for (const row of rows) {
    const normalized: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(row)) {
      normalized[k.toLowerCase().replace(/[^a-z0-9]/g, '')] = v;
    }

    const rawDate = normalized.date ?? normalized.txndate ?? normalized.valuedate;
    let date = todayISO();
    if (rawDate instanceof Date && !Number.isNaN(rawDate.getTime())) {
      const y = rawDate.getFullYear();
      const m = String(rawDate.getMonth() + 1).padStart(2, '0');
      const d = String(rawDate.getDate()).padStart(2, '0');
      date = `${y}-${m}-${d}`;
    } else if (typeof rawDate === 'string' && rawDate.trim()) {
      const s = rawDate.trim();
      const iso = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
      const dmy = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
      if (iso) {
        date = `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`;
      } else if (dmy) {
        date = `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
      } else {
        const parsedDate = new Date(s);
        if (!Number.isNaN(parsedDate.getTime())) {
          date = parsedDate.toISOString().slice(0, 10);
        }
      }
    }

    const description = str(
      normalized.description ?? normalized.narration ?? normalized.particulars ?? normalized.title ?? normalized.merchant
    ).trim();
    const amountRaw =
      normalized.amount ??
      normalized.debit ??
      normalized.withdrawal ??
      normalized.credit ??
      normalized.deposit;
    const amount = Math.abs(num(amountRaw));

    if (!description && amount === 0) continue;

    const refId = str(normalized.refid ?? normalized.ref ?? normalized.reference ?? normalized.utr).trim();
    const descKey = buildTxKey(date, amount, description);
    const refKey = refId ? buildTxKey(date, amount, refId) : '';

    if (existingKeys.has(descKey) || (refKey && existingRefs.has(refKey))) {
      duplicateCount += 1;
      continue;
    }

    existingKeys.add(descKey);
    if (refKey) existingRefs.add(refKey);

    let inferredType = normalized.type;
    if (!inferredType) {
      if (num(normalized.credit ?? normalized.deposit) > 0 && num(normalized.debit ?? normalized.withdrawal) === 0) {
        inferredType = 'Earned Income';
      } else {
        inferredType = 'Expense';
      }
    }

    newTransactions.push({
      id: generateId('tx'),
      date,
      description: description || 'Imported Transaction',
      category: str(normalized.category, 'Other').trim() || 'Other',
      type: normalizeTxType(inferredType),
      account: str(normalized.account ?? normalized.bank, 'Primary').trim() || 'Primary',
      amount,
      currency: str(normalized.currency, 'INR').trim().toUpperCase() || 'INR',
      refId,
      notes: str(normalized.notes).trim(),
      createdAt: now,
      updatedAt: now,
    });
  }

  return {
    newTransactions,
    duplicateCount,
    totalRows: rows.length,
  };
}

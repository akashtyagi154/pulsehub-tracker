export type WorkspaceId = 'overview' | 'finance' | 'freelance' | 'feed';

export type FinanceTabId =
  | 'dashboard'
  | 'transactions'
  | 'budget'
  | 'loans'
  | 'accounts'
  | 'subscriptions'
  | 'investments';

export type FreelanceTabId =
  | 'dashboard'
  | 'skills'
  | 'clients'
  | 'portfolio'
  | 'tasks'
  | 'updates';

export type TransactionType =
  | 'Earned Income'
  | 'Debt Disbursement'
  | 'Expense'
  | 'Debt Payment'
  | 'Self Transfer'
  | 'Refund';

export const TRANSACTION_TYPES: TransactionType[] = [
  'Earned Income',
  'Debt Disbursement',
  'Expense',
  'Debt Payment',
  'Self Transfer',
  'Refund',
];

export type AccountType =
  | 'Bank Account'
  | 'Cash'
  | 'Wallet'
  | 'Credit Card'
  | 'Loan Liability'
  | 'Savings';

export type BillingCycle = 'Monthly' | 'Quarterly' | 'Yearly' | 'Weekly' | 'One-Time';
export type SubscriptionStatus = 'Active' | 'Trial' | 'Paused' | 'Cancelled';
export type LoanStatus = 'Active' | 'Overdue' | 'Consolidating' | 'Closed';
export type InvestmentClass = 'Mutual Fund' | 'SIP' | 'Stock' | 'FD' | 'Gold' | 'EPF/PPF' | 'Other';
export type SkillStatus = 'Not Started' | 'In Progress' | 'Completed';
export type ClientStatus = 'Lead' | 'Contacted' | 'Proposal' | 'Won' | 'Lost';
export type TaskPriority = 'High' | 'Medium' | 'Low';
export type PortfolioTaskStatus = 'Todo' | 'In Progress' | 'Review' | 'Done';
export type KeepTaskScope = 'Today' | 'This Week' | 'Backlog';

export type FeedTopic = 'Paid Media' | 'Analytics & GEO' | 'Finance' | 'AI & Tech';
export type FeedFormat = 'Guide' | 'Tutorial' | 'News' | 'Tool';
export type FeedKind = 'visual' | 'brief';

export const FEED_TOPICS: FeedTopic[] = [
  'Paid Media',
  'Analytics & GEO',
  'Finance',
  'AI & Tech',
];

export const FEED_FORMATS: FeedFormat[] = ['Guide', 'Tutorial', 'News', 'Tool'];

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
  lastLoginAt: string;
  theme?: 'light' | 'dark';
  sheetsWebhookUrl?: string;
  lastSyncAt?: string;
}

export interface TransactionRecord {
  id: string;
  date: string; // YYYY-MM-DD
  description: string;
  category: string;
  type: TransactionType;
  account: string;
  amount: number;
  currency: string;
  refId: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface AccountRecord {
  id: string;
  name: string;
  type: AccountType;
  balance: number;
  currency: string;
  institution: string;
  lastUpdated: string;
}

export interface BudgetRecord {
  id: string;
  category: string;
  planned: number;
  currency: string;
  updatedAt: string;
}

export interface LoanRecord {
  id: string;
  name: string;
  lender: string;
  principal: number;
  overdue: number;
  foreclosureTotal: number;
  interestRate: number; // annual %
  emi: number;
  dueDate: string; // YYYY-MM-DD
  status: LoanStatus;
  notes: string;
}

export interface SubscriptionRecord {
  id: string;
  name: string;
  amount: number;
  currency: string;
  billingCycle: BillingCycle;
  nextDueDate: string; // YYYY-MM-DD
  status: SubscriptionStatus;
  isTrial: boolean;
  cancelUrl: string;
  notes: string;
}

export interface InvestmentRecord {
  id: string;
  name: string;
  assetClass: InvestmentClass;
  platform: string;
  investedAmount: number;
  currentValue: number;
  sipAmount: number;
  sipDate: string;
  notes: string;
}

export interface SkillRecord {
  id: string;
  code: string;
  module: string;
  topic: string;
  status: SkillStatus;
  hoursLogged: number;
  targetHours: number;
  notes: string;
  resourceUrl: string;
}

export interface ClientRecord {
  id: string;
  name: string;
  company: string;
  service: string;
  status: ClientStatus;
  value: number;
  contact: string;
  nextAction: string;
  notes: string;
}

export interface PortfolioTaskRecord {
  id: string;
  code: string;
  title: string;
  release: string;
  priority: TaskPriority;
  status: PortfolioTaskStatus;
  notes: string;
}

export interface KeepTaskRecord {
  id: string;
  title: string;
  scope: KeepTaskScope;
  completed: boolean;
  notes: string;
}

export interface UpdateRecord {
  id: string;
  title: string;
  topic: string;
  source: string;
  date: string;
  url: string;
  summary: string;
}

export interface FeedStateRecord {
  savedIds: string[];
  readIds: string[];
  updatedAt: string;
}

export interface FeedPostRecord {
  id: string;
  title: string;
  topic: FeedTopic;
  format: FeedFormat;
  kind: FeedKind;
  source: string;
  date: string;
  readTime: string;
  url: string;
  summary: string;
  takeaways: string[];
  action: string;
  tags: string[];
  image?: string;
  isCustom?: boolean;
}

export interface PulseHubData {
  transactions: TransactionRecord[];
  accounts: AccountRecord[];
  budgets: BudgetRecord[];
  loans: LoanRecord[];
  subscriptions: SubscriptionRecord[];
  investments: InvestmentRecord[];
  skills: SkillRecord[];
  clients: ClientRecord[];
  portfolioTasks: PortfolioTaskRecord[];
  keepTasks: KeepTaskRecord[];
  updates: UpdateRecord[];
  feedState: FeedStateRecord;
  customFeedPosts: FeedPostRecord[];
  curatedFeed: FeedPostRecord[];
}

export interface PulseHubBackupPayload {
  version: string;
  exportedAt: string;
  transactions: TransactionRecord[];
  accounts: AccountRecord[];
  budgets: BudgetRecord[];
  loans: LoanRecord[];
  subscriptions: SubscriptionRecord[];
  investments: InvestmentRecord[];
  skills: SkillRecord[];
  clients: ClientRecord[];
  portfolioTasks: PortfolioTaskRecord[];
  keepTasks: KeepTaskRecord[];
  updates: UpdateRecord[];
  feedState: FeedStateRecord;
  customFeedPosts: FeedPostRecord[];
}

export type QuickAddKind = 'transaction' | 'loan' | 'client' | 'investment' | 'feedPost';

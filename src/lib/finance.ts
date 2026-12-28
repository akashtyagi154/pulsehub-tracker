import type {
  AccountRecord,
  BillingCycle,
  InvestmentRecord,
  LoanRecord,
  SubscriptionRecord,
  TransactionRecord,
} from '@/types/pulsehub';
import { daysUntil } from './format';

export interface CashFlowSummary {
  earnedIncome: number;
  borrowedFunds: number;
  expenses: number;
  debtPaid: number;
  selfTransfers: number;
  refunds: number;
  /** Strictly Earned Income - Expenses (excludes Debt Disbursement & Self Transfer) */
  operatingNetCashFlow: number;
}

export interface MonthlyCashFlowPoint {
  month: string; // YYYY-MM
  earnedIncome: number;
  expenses: number;
  debtPaid: number;
  borrowedFunds: number;
  operatingNet: number;
}

export interface CategorySpendPoint {
  category: string;
  amount: number;
  percentage: number;
}

export function getAvailableMonths(transactions: TransactionRecord[]): string[] {
  const set = new Set<string>();
  for (const tx of transactions) {
    if (tx.date && /^\d{4}-\d{2}/.test(tx.date)) {
      set.add(tx.date.slice(0, 7));
    }
  }
  return Array.from(set).sort((a, b) => b.localeCompare(a));
}

export function filterTransactionsByPeriod(
  transactions: TransactionRecord[],
  period: string
): TransactionRecord[] {
  if (!period || period === 'all') return transactions;
  return transactions.filter((tx) => tx.date && tx.date.startsWith(period));
}

export function computeCashFlowSummary(transactions: TransactionRecord[]): CashFlowSummary {
  let earnedIncome = 0;
  let borrowedFunds = 0;
  let expenses = 0;
  let debtPaid = 0;
  let selfTransfers = 0;
  let refunds = 0;

  for (const tx of transactions) {
    const amt = Math.abs(Number(tx.amount) || 0);
    switch (tx.type) {
      case 'Earned Income':
        earnedIncome += amt;
        break;
      case 'Debt Disbursement':
        borrowedFunds += amt;
        break;
      case 'Expense':
        expenses += amt;
        break;
      case 'Debt Payment':
        debtPaid += amt;
        break;
      case 'Self Transfer':
        selfTransfers += amt;
        break;
      case 'Refund':
        refunds += amt;
        break;
    }
  }

  return {
    earnedIncome,
    borrowedFunds,
    expenses,
    debtPaid,
    selfTransfers,
    refunds,
    operatingNetCashFlow: earnedIncome - expenses,
  };
}

export function buildMonthlyCashFlow(transactions: TransactionRecord[]): MonthlyCashFlowPoint[] {
  const map = new Map<string, MonthlyCashFlowPoint>();
  for (const tx of transactions) {
    if (!tx.date || !/^\d{4}-\d{2}/.test(tx.date)) continue;
    const month = tx.date.slice(0, 7);
    if (!map.has(month)) {
      map.set(month, {
        month,
        earnedIncome: 0,
        expenses: 0,
        debtPaid: 0,
        borrowedFunds: 0,
        operatingNet: 0,
      });
    }
    const point = map.get(month)!;
    const amt = Math.abs(Number(tx.amount) || 0);
    if (tx.type === 'Earned Income') point.earnedIncome += amt;
    else if (tx.type === 'Expense') point.expenses += amt;
    else if (tx.type === 'Debt Payment') point.debtPaid += amt;
    else if (tx.type === 'Debt Disbursement') point.borrowedFunds += amt;
  }

  return Array.from(map.values())
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((p) => ({
      ...p,
      operatingNet: p.earnedIncome - p.expenses,
    }));
}

export function buildCategorySpend(transactions: TransactionRecord[]): CategorySpendPoint[] {
  const map = new Map<string, number>();
  let total = 0;
  for (const tx of transactions) {
    if (tx.type !== 'Expense') continue;
    const cat = tx.category?.trim() || 'Uncategorized';
    const amt = Math.abs(Number(tx.amount) || 0);
    map.set(cat, (map.get(cat) || 0) + amt);
    total += amt;
  }

  return Array.from(map.entries())
    .map(([category, amount]) => ({
      category,
      amount,
      percentage: total > 0 ? (amount / total) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}

export function computeTrailing3MonthAverages(
  transactions: TransactionRecord[]
): Record<string, number> {
  const expenseTx = transactions.filter((t) => t.type === 'Expense' && /^\d{4}-\d{2}/.test(t.date));
  const months = Array.from(new Set(expenseTx.map((t) => t.date.slice(0, 7)))).sort((a, b) =>
    b.localeCompare(a)
  );
  const trailing = months.slice(0, 3);
  const divisor = Math.max(1, trailing.length);
  const allowed = new Set(trailing);

  const totals: Record<string, number> = {};
  for (const tx of expenseTx) {
    const m = tx.date.slice(0, 7);
    if (!allowed.has(m)) continue;
    const cat = tx.category?.trim() || 'Uncategorized';
    totals[cat] = (totals[cat] || 0) + Math.abs(Number(tx.amount) || 0);
  }

  const averages: Record<string, number> = {};
  for (const [cat, total] of Object.entries(totals)) {
    averages[cat] = Math.round(total / divisor);
  }
  return averages;
}

export function computeMonthlySubscriptionEquivalent(amount: number, cycle: BillingCycle): number {
  const a = Math.abs(Number(amount) || 0);
  switch (cycle) {
    case 'Weekly':
      return a * 4.333;
    case 'Monthly':
      return a;
    case 'Quarterly':
      return a / 3;
    case 'Yearly':
      return a / 12;
    case 'One-Time':
      return 0;
  }
}

export function computeMonthlySubscriptionBurn(subscriptions: SubscriptionRecord[]): number {
  return subscriptions
    .filter((s) => s.status === 'Active' || s.status === 'Trial')
    .reduce((sum, s) => sum + computeMonthlySubscriptionEquivalent(s.amount, s.billingCycle), 0);
}

export function getUrgentSubscriptions(
  subscriptions: SubscriptionRecord[],
  withinDays = 7
): Array<SubscriptionRecord & { daysLeft: number | null }> {
  return subscriptions
    .filter((s) => s.status === 'Active' || s.status === 'Trial')
    .map((s) => ({ ...s, daysLeft: daysUntil(s.nextDueDate) }))
    .filter((s) => s.isTrial || (s.daysLeft !== null && s.daysLeft <= withinDays))
    .sort((a, b) => (a.daysLeft ?? 999) - (b.daysLeft ?? 999));
}

export function isLiabilityAccount(account: AccountRecord): boolean {
  return account.type === 'Credit Card' || account.type === 'Loan Liability';
}

export function computeNetKnownPosition(
  accounts: AccountRecord[],
  investments: InvestmentRecord[],
  loans: LoanRecord[]
): {
  liquidAssets: number;
  investmentValue: number;
  totalAssets: number;
  accountLiabilities: number;
  loanLiabilities: number;
  totalLiabilities: number;
  netPosition: number;
} {
  let liquidAssets = 0;
  let accountLiabilities = 0;

  for (const acc of accounts) {
    const bal = Number(acc.balance) || 0;
    if (isLiabilityAccount(acc)) {
      accountLiabilities += Math.abs(bal);
    } else if (bal >= 0) {
      liquidAssets += bal;
    } else {
      accountLiabilities += Math.abs(bal);
    }
  }

  const investmentValue = investments.reduce(
    (sum, inv) => sum + Math.max(0, Number(inv.currentValue) || 0),
    0
  );

  const loanLiabilities = loans
    .filter((l) => l.status !== 'Closed')
    .reduce((sum, l) => sum + Math.max(0, Number(l.foreclosureTotal || l.principal) || 0), 0);

  const totalAssets = liquidAssets + investmentValue;
  const totalLiabilities = accountLiabilities + loanLiabilities;
  return {
    liquidAssets,
    investmentValue,
    totalAssets,
    accountLiabilities,
    loanLiabilities,
    totalLiabilities,
    netPosition: totalAssets - totalLiabilities,
  };
}

export type PayoffStrategy = 'avalanche' | 'snowball';

export interface LoanPayoffRow {
  id: string;
  name: string;
  lender: string;
  balance: number;
  interestRate: number;
  emi: number;
  order: number;
  monthsToPayoff: number;
  interestPaid: number;
  payoffDateLabel: string;
}

export interface PayoffSimulationResult {
  strategy: PayoffStrategy;
  extraMonthly: number;
  totalMonths: number;
  debtFreeLabel: string;
  totalInterest: number;
  interestSavedVsBaseline: number;
  monthsSavedVsBaseline: number;
  order: LoanPayoffRow[];
}

function runPayoffLoop(
  loans: LoanRecord[],
  strategy: PayoffStrategy,
  extraMonthly: number
): { totalMonths: number; totalInterest: number; rows: LoanPayoffRow[] } {
  const active = loans
    .filter((l) => l.status !== 'Closed')
    .map((l) => ({
      id: l.id,
      name: l.name,
      lender: l.lender,
      balance: Math.max(0, Number(l.foreclosureTotal || l.principal) || 0),
      interestRate: Math.max(0, Number(l.interestRate) || 0),
      emi: Math.max(0, Number(l.emi) || 0),
      interestPaid: 0,
      monthsToPayoff: 0,
      paidOff: false,
    }))
    .filter((l) => l.balance > 0);

  if (active.length === 0) {
    return { totalMonths: 0, totalInterest: 0, rows: [] };
  }

  // Sort for payoff priority
  active.sort((a, b) =>
    strategy === 'avalanche'
      ? b.interestRate - a.interestRate || a.balance - b.balance
      : a.balance - b.balance || b.interestRate - a.interestRate
  );

  // Ensure every loan has at least a minimum payment if user didn't enter EMI
  for (const item of active) {
    if (item.emi <= 0) {
      item.emi = Math.max(500, Math.round(item.balance * 0.05));
    }
  }

  const MAX_MONTHS = 360;
  let month = 0;
  let totalInterest = 0;
  const payoffOrderIds: string[] = [];

  while (month < MAX_MONTHS && active.some((l) => !l.paidOff)) {
    month += 1;

    // Step 1: accrue monthly interest
    for (const loan of active) {
      if (loan.paidOff) continue;
      const monthlyRate = loan.interestRate / 100 / 12;
      const interest = loan.balance * monthlyRate;
      loan.balance += interest;
      loan.interestPaid += interest;
      totalInterest += interest;
    }

    // Step 2: pay minimum EMIs; freed EMIs from closed loans roll into extra snowball/avalanche pool
    let extraPool = Math.max(0, extraMonthly);
    for (const loan of active) {
      if (loan.paidOff) {
        extraPool += loan.emi;
        continue;
      }
      const payment = Math.min(loan.balance, loan.emi);
      loan.balance -= payment;
      if (payment < loan.emi) {
        extraPool += loan.emi - payment;
      }
      if (loan.balance <= 0.5) {
        loan.balance = 0;
        loan.paidOff = true;
        loan.monthsToPayoff = month;
        payoffOrderIds.push(loan.id);
      }
    }

    // Step 3: apply extra pool in priority order
    for (const loan of active) {
      if (extraPool <= 0.5) break;
      if (loan.paidOff) continue;
      const payment = Math.min(loan.balance, extraPool);
      loan.balance -= payment;
      extraPool -= payment;
      if (loan.balance <= 0.5) {
        loan.balance = 0;
        loan.paidOff = true;
        loan.monthsToPayoff = month;
        payoffOrderIds.push(loan.id);
      }
    }
  }

  const now = new Date();
  const formatFuture = (m: number) => {
    if (m >= MAX_MONTHS) return '30+ yrs';
    const d = new Date(now.getFullYear(), now.getMonth() + m, 1);
    return d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
  };

  const originalBalances = new Map(
    loans.map((l) => [l.id, Math.max(0, Number(l.foreclosureTotal || l.principal) || 0)])
  );

  const rows: LoanPayoffRow[] = active.map((loan, idx) => {
    const orderIdx = payoffOrderIds.indexOf(loan.id);
    const months = loan.paidOff ? loan.monthsToPayoff : MAX_MONTHS;
    return {
      id: loan.id,
      name: loan.name,
      lender: loan.lender,
      balance: originalBalances.get(loan.id) || 0,
      interestRate: loan.interestRate,
      emi: loan.emi,
      order: orderIdx >= 0 ? orderIdx + 1 : idx + 1,
      monthsToPayoff: months,
      interestPaid: Math.round(loan.interestPaid),
      payoffDateLabel: formatFuture(months),
    };
  });

  rows.sort((a, b) => a.order - b.order);

  return {
    totalMonths: month,
    totalInterest: Math.round(totalInterest),
    rows,
  };
}

export function simulateLoanPayoff(
  loans: LoanRecord[],
  strategy: PayoffStrategy,
  extraMonthly: number
): PayoffSimulationResult {
  const baseline = runPayoffLoop(loans, 'snowball', 0);
  const sim = runPayoffLoop(loans, strategy, extraMonthly);
  const now = new Date();
  const debtFreeDate = new Date(now.getFullYear(), now.getMonth() + sim.totalMonths, 1);
  const debtFreeLabel =
    sim.totalMonths === 0
      ? 'Debt-free'
      : sim.totalMonths >= 360
        ? '30+ years'
        : debtFreeDate.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });

  return {
    strategy,
    extraMonthly,
    totalMonths: sim.totalMonths,
    debtFreeLabel,
    totalInterest: sim.totalInterest,
    interestSavedVsBaseline: Math.max(0, baseline.totalInterest - sim.totalInterest),
    monthsSavedVsBaseline: Math.max(0, baseline.totalMonths - sim.totalMonths),
    order: sim.rows,
  };
}

export function getSuggestedCategories(transactions: TransactionRecord[]): string[] {
  const defaults = [
    'Client Retainer',
    'Freelance Project',
    'Salary',
    'Food & Dining',
    'Rent & Utilities',
    'Transport',
    'Software & SaaS',
    'Marketing Tools',
    'Shopping',
    'Healthcare',
    'EMI / Loan',
    'Investment',
    'Entertainment',
    'Travel',
    'Transfer',
    'Other',
  ];
  const set = new Set(defaults);
  for (const tx of transactions) {
    if (tx.category?.trim()) set.add(tx.category.trim());
  }
  return Array.from(set).sort();
}

export type NavSection =
  | 'dashboard'
  | 'ledger'
  | 'budget'
  | 'borrow'
  | 'loans'
  | 'savings'
  | 'analytics'
  | 'calendar';

export type CategoryKey =
  | 'Food & Fridge'
  | 'Travel'
  | 'Home'
  | 'House Rent'
  | 'HDFC Loan'
  | 'Canara Loan'
  | 'SBI Loan'
  | 'Mutual Fund'
  | 'Sabarimala'
  | 'Miscellaneous';

export type CategoryGroup = 'essentials' | 'emis' | 'investments' | 'savings';

export interface Transaction {
  id: string;
  monthKey: string; // YYYY-MM
  title: string;
  subtitle: string;
  category: CategoryKey;
  amount: number;
  date: string; // YYYY-MM-DD
  paymentMethod: string;
  type: 'debit' | 'credit';
  staticCommitmentId?: string;
}

export interface StaticCommitment {
  id: string;
  title: string;
  category: CategoryKey;
  amount: number;
  completedMonths: string[]; // array of YYYY-MM
}

export interface BorrowLendEntry {
  id: string;
  monthKey: string;
  direction: 'borrowed' | 'lent'; // borrowed = I took money, lent = I gave someone
  personName: string;
  amount: number;
  date: string; // YYYY-MM-DD
  note: string;
  settled: boolean;
  settledDate?: string;
}

export interface CategoryBudget {
  category: CategoryKey;
  label: string;
  allocated: number;
  color: string;
  group: CategoryGroup;
}

export interface LoanEMI {
  id: string;
  name: string;
  lender: string;
  category: CategoryKey;
  mandateCode: string;
  monthlyEmi: number;
  dueDay: number;
  principalTotal: number;
  principalRemaining: number;
  interestRate: number;
  tenureMonths: number;
  paidMonths: number;
  channel: string;
  accentColor: string;
  clearedMonths: string[];
}

export interface SavingsInvestmentGoal {
  id: string;
  name: string;
  kind: 'savings' | 'investment';
  category: CategoryKey;
  targetAmount: number;
  currentAmount: number;
  monthlyContribution: number;
  institution: string;
  expectedReturnPct?: number;
  nextDueDate: string;
}

export interface MonthCycle {
  key: string; // YYYY-MM
  label: string;
  shortLabel: string;
  salary: number;
  sheetId: string;
}

export interface GoogleSheetsConfig {
  scriptUrl: string;
  spreadsheetName: string;
  autoSync: boolean;
  lastSyncedAt: string | null;
}

export interface NotificationSettings {
  enabled: boolean;
  budgetAlerts: boolean;
  emiAlerts: boolean;
}

export interface FinanceState {
  activeMonthKey: string;
  months: MonthCycle[];
  budgetsByMonth: Record<string, CategoryBudget[]>;
  staticCommitments: StaticCommitment[];
  borrowLend: BorrowLendEntry[];
  transactions: Transaction[];
  loans: LoanEMI[];
  goals: SavingsInvestmentGoal[];
  lastSavedAt: string;
}

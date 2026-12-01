import { CategoryBudget, FinanceState, StaticCommitment } from '../types/finance';
import { getCurrentMonthInfo } from '../utils/format';

export const DEFAULT_CATEGORY_BUDGETS: CategoryBudget[] = [
  { category: 'Food & Fridge', label: 'Food & Fridge', allocated: 0, color: '#5c5e99', group: 'essentials' },
  { category: 'Travel', label: 'Travel', allocated: 0, color: '#b0b0e6', group: 'essentials' },
  { category: 'Home', label: 'Home', allocated: 0, color: '#c1c1ff', group: 'essentials' },
  { category: 'House Rent', label: 'House Rent', allocated: 0, color: '#c2c2f9', group: 'essentials' },
  { category: 'HDFC Loan', label: 'HDFC Loan', allocated: 0, color: '#4040a7', group: 'emis' },
  { category: 'Canara Loan', label: 'Canara Loan', allocated: 0, color: '#ffb4ab', group: 'emis' },
  { category: 'SBI Loan', label: 'SBI Loan', allocated: 0, color: '#e1dfff', group: 'emis' },
  { category: 'Mutual Fund', label: 'Mutual Fund', allocated: 0, color: '#2ee195', group: 'investments' },
  { category: 'Sabarimala', label: 'Sabarimala', allocated: 0, color: '#57feaf', group: 'savings' },
  { category: 'Miscellaneous', label: 'Miscellaneous', allocated: 0, color: '#918f9e', group: 'essentials' },
];

export const DEFAULT_STATIC_COMMITMENTS: StaticCommitment[] = [
  { id: 'sc-sabarimala', title: 'Sabarimala', category: 'Sabarimala', amount: 1000, completedMonths: [] },
  { id: 'sc-house-rent', title: 'House rent', category: 'House Rent', amount: 3000, completedMonths: [] },
  { id: 'sc-sbi', title: 'SBI', category: 'SBI Loan', amount: 1000, completedMonths: [] },
  { id: 'sc-hdfc', title: 'HDFC', category: 'HDFC Loan', amount: 4000, completedMonths: [] },
  { id: 'sc-home', title: 'Home', category: 'Home', amount: 14000, completedMonths: [] },
  { id: 'sc-mutual-fund', title: 'Mutual fund', category: 'Mutual Fund', amount: 2500, completedMonths: [] },
  { id: 'sc-canara', title: 'Canara Bank loan', category: 'Canara Loan', amount: 3300, completedMonths: [] },
];

export function createInitialFinanceState(initialSalary = 33900): FinanceState {
  const current = getCurrentMonthInfo();
  return {
    activeMonthKey: current.key,
    months: [
      {
        key: current.key,
        label: current.label,
        shortLabel: current.shortLabel,
        salary: initialSalary,
        sheetId: `#RF-${current.key.replace('-', '')}`,
      },
    ],
    budgetsByMonth: {
      [current.key]: DEFAULT_CATEGORY_BUDGETS.map((b) => ({ ...b })),
    },
    staticCommitments: DEFAULT_STATIC_COMMITMENTS.map((s) => ({ ...s, completedMonths: [] })),
    borrowLend: [],
    transactions: [],
    loans: [],
    goals: [],
    lastSavedAt: new Date().toISOString(),
  };
}

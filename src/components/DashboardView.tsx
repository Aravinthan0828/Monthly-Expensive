import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Landmark,
  PieChart,
  CreditCard,
  LockOpen,
  Shield,
  TrendingUp,
  PlusCircle,
  Download,
  ArrowRight,
  Pencil,
  Trash2,
  TableProperties,
  RefreshCw,
  Check,
  CheckCircle2,
  PartyPopper,
  HandCoins,
  Home,
  Utensils,
  KeyRound,
  Train,
  Receipt,
  Sparkles,
  Plus,
} from 'lucide-react';
import {
  BorrowLendEntry,
  CategoryBudget,
  CategoryKey,
  GoogleSheetsConfig,
  LoanEMI,
  MonthCycle,
  NavSection,
  StaticCommitment,
  Transaction,
} from '../types/finance';
import { formatDisplayDate, formatINR, getCategoryGroup } from '../utils/format';
import { DonutChart, DonutSlice } from './DonutChart';
import { WaterfallChart } from './WaterfallChart';

interface DashboardViewProps {
  activeMonth: MonthCycle;
  budgets: CategoryBudget[];
  staticCommitments: StaticCommitment[];
  borrowLend: BorrowLendEntry[];
  transactions: Transaction[];
  loans: LoanEMI[];
  sheetsConfig: GoogleSheetsConfig;
  syncStatus: 'idle' | 'syncing' | 'error';
  onOpenAddExpense: (defaultCategory?: CategoryKey) => void;
  onOpenSalaryModal: () => void;
  onOpenSheetsModal: () => void;
  onPushToSheet: () => Promise<void>;
  onUpdateBudget: (category: CategoryKey, allocated: number) => void;
  onToggleStaticCommitment: (id: string) => void;
  onAddStaticCommitment: (title: string, amount: number, category: CategoryKey) => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
  onNavigate: (section: NavSection) => void;
  onExportCSV: () => void;
}

type FilterKey = 'all' | 'emis' | 'investments' | 'essentials';

export function getCategoryIcon(category: CategoryKey) {
  switch (category) {
    case 'Home':
      return Home;
    case 'HDFC Loan':
    case 'SBI Loan':
      return Landmark;
    case 'Canara Loan':
      return CreditCard;
    case 'House Rent':
      return KeyRound;
    case 'Mutual Fund':
      return TrendingUp;
    case 'Food & Fridge':
      return Utensils;
    case 'Sabarimala':
      return Sparkles;
    case 'Travel':
      return Train;
    default:
      return Receipt;
  }
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  activeMonth,
  budgets,
  staticCommitments,
  borrowLend,
  transactions,
  sheetsConfig,
  syncStatus,
  onOpenAddExpense,
  onOpenSalaryModal,
  onOpenSheetsModal,
  onPushToSheet,
  onUpdateBudget,
  onToggleStaticCommitment,
  onAddStaticCommitment,
  onEditTransaction,
  onDeleteTransaction,
  onNavigate,
  onExportCSV,
}) => {
  const [ledgerFilter, setLedgerFilter] = useState<FilterKey>('all');
  const [donutMode, setDonutMode] = useState<'actual' | 'budget'>('actual');
  const [editingCapCategory, setEditingCapCategory] = useState<CategoryKey | null>(null);
  const [capDraft, setCapDraft] = useState('');

  const [showAddStatic, setShowAddStatic] = useState(false);
  const [newStaticTitle, setNewStaticTitle] = useState('');
  const [newStaticAmount, setNewStaticAmount] = useState('');
  const [newStaticCategory, setNewStaticCategory] = useState<CategoryKey>('Miscellaneous');

  const monthTransactions = useMemo(
    () =>
      transactions
        .filter((t) => t.monthKey === activeMonth.key)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [transactions, activeMonth.key]
  );

  const spentByCategory = useMemo(() => {
    const map = new Map<CategoryKey, number>();
    for (const tx of monthTransactions) {
      if (tx.type === 'debit') {
        map.set(tx.category, (map.get(tx.category) || 0) + tx.amount);
      } else {
        map.set(tx.category, Math.max(0, (map.get(tx.category) || 0) - tx.amount));
      }
    }
    return map;
  }, [monthTransactions]);

  const metrics = useMemo(() => {
    const totalBudget = budgets.reduce((sum, b) => sum + b.allocated, 0);
    const totalDebits = monthTransactions
      .filter((t) => t.type === 'debit')
      .reduce((sum, t) => sum + t.amount, 0);
    const totalCredits = monthTransactions
      .filter((t) => t.type === 'credit')
      .reduce((sum, t) => sum + t.amount, 0);

    const netInflow = activeMonth.salary + totalCredits;
    const remaining = netInflow - totalDebits;

    const savingsTotal = monthTransactions
      .filter((t) => t.type === 'debit' && getCategoryGroup(t.category) === 'savings')
      .reduce((sum, t) => sum + t.amount, 0);

    const investmentsTotal = monthTransactions
      .filter((t) => t.type === 'debit' && getCategoryGroup(t.category) === 'investments')
      .reduce((sum, t) => sum + t.amount, 0);

    const budgetPct = netInflow > 0 ? ((totalBudget / netInflow) * 100).toFixed(1) : '0.0';
    const spentPct = netInflow > 0 ? ((totalDebits / netInflow) * 100).toFixed(1) : '0.0';
    const bufferPct = netInflow > 0 ? ((remaining / netInflow) * 100).toFixed(1) : '0.0';
    const sipSharePct = totalDebits > 0 ? ((investmentsTotal / totalDebits) * 100).toFixed(1) : '0.0';

    return {
      totalBudget,
      totalDebits,
      netInflow,
      remaining,
      savingsTotal,
      investmentsTotal,
      budgetPct,
      spentPct,
      bufferPct,
      sipSharePct,
    };
  }, [budgets, monthTransactions, activeMonth.salary]);

  const staticStats = useMemo(() => {
    const totalCount = staticCommitments.length;
    const doneItems = staticCommitments.filter((s) => s.completedMonths.includes(activeMonth.key));
    const totalAmount = staticCommitments.reduce((sum, s) => sum + s.amount, 0);
    const doneAmount = doneItems.reduce((sum, s) => sum + s.amount, 0);
    const isAllSuccess = totalCount > 0 && doneItems.length === totalCount;
    const progressPct = totalCount > 0 ? (doneItems.length / totalCount) * 100 : 0;
    return {
      totalCount,
      doneCount: doneItems.length,
      totalAmount,
      doneAmount,
      isAllSuccess,
      progressPct,
    };
  }, [staticCommitments, activeMonth.key]);

  const borrowStats = useMemo(() => {
    const openLent = borrowLend
      .filter((e) => e.direction === 'lent' && !e.settled)
      .reduce((s, e) => s + e.amount, 0);
    const openBorrowed = borrowLend
      .filter((e) => e.direction === 'borrowed' && !e.settled)
      .reduce((s, e) => s + e.amount, 0);
    const openCount = borrowLend.filter((e) => !e.settled).length;
    return { openLent, openBorrowed, openCount };
  }, [borrowLend]);

  const donutSlices: DonutSlice[] = useMemo(() => {
    return budgets.map((b) => ({
      category: b.category,
      label: b.label,
      amount: donutMode === 'actual' ? spentByCategory.get(b.category) || 0 : b.allocated,
      color: b.color,
      note: b.category === 'Mutual Fund' ? 'SIP' : undefined,
    }));
  }, [budgets, spentByCategory, donutMode]);

  const filteredLedger = useMemo(() => {
    if (ledgerFilter === 'all') return monthTransactions;
    return monthTransactions.filter((t) => {
      const grp = getCategoryGroup(t.category);
      if (ledgerFilter === 'essentials') return grp === 'essentials' || grp === 'savings';
      return grp === ledgerFilter;
    });
  }, [monthTransactions, ledgerFilter]);

  const visibleLedger = filteredLedger.slice(0, 6);

  const commitCapEdit = (category: CategoryKey) => {
    const num = Number(capDraft);
    if (!Number.isNaN(num) && num >= 0) {
      onUpdateBudget(category, num);
    }
    setEditingCapCategory(null);
  };

  const handleCreateStatic = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(newStaticAmount);
    if (!newStaticTitle.trim() || !num || num <= 0) return;
    onAddStaticCommitment(newStaticTitle.trim(), num, newStaticCategory);
    setNewStaticTitle('');
    setNewStaticAmount('');
    setShowAddStatic(false);
  };

  return (
    <div className="w-full px-4 sm:px-6 py-5 space-y-6 max-w-[1400px] mx-auto">
      {/* Top Headline Strip */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="flex flex-col md:flex-row md:items-end justify-between gap-4"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <span className="font-semibold text-[var(--accent-tertiary)]">
              {activeMonth.label} Cycle Active
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">Sheet ID {activeMonth.sheetId}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight">
            Executive Treasury Overview
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenSalaryModal}
            className="h-10 px-4 rounded-xl bg-[var(--bg-surface-high)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-semibold flex items-center gap-1.5 hover:bg-[var(--bg-surface-bright)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-[var(--accent-tertiary)]" />
            <span>Add / Update Salary</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenAddExpense()}
            className="h-10 px-4 rounded-xl bg-[var(--accent-primary-container)] text-[var(--text-on-primary-container)] text-xs font-semibold flex items-center gap-1.5 hover:opacity-90 transition-all shadow-[var(--shadow-glow-primary)] cursor-pointer whitespace-nowrap"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Quick Log Expense</span>
          </button>
        </div>
      </motion.div>

      {/* Top Row: 6 Animated Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        <motion.button
          type="button"
          onClick={onOpenSalaryModal}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.03 }}
          whileHover={{ y: -2 }}
          className="p-4 rounded-2xl bg-[var(--bg-surface-low)] hover:bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-[var(--shadow-card)] flex flex-col justify-between gap-2.5 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between w-full">
            <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
              Monthly Salary
            </span>
            <Landmark className="w-4 h-4 text-[var(--accent-primary)]" />
          </div>
          <div className="font-display text-[22px] font-bold text-[var(--text-primary)] font-mono-tabular tracking-tight">
            {formatINR(metrics.netInflow)}
          </div>
          <div className="flex items-center justify-between w-full text-[11px] pt-1 border-t border-[var(--border-subtle)]">
            <span className="font-semibold text-[var(--accent-tertiary)]">Edit / Add</span>
            <span className="text-[var(--text-muted)]">Net Inflow</span>
          </div>
        </motion.button>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.06 }}
          whileHover={{ y: -2 }}
          className="p-4 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] shadow-[var(--shadow-card)] flex flex-col justify-between gap-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
              Total Budget
            </span>
            <PieChart className="w-4 h-4 text-[var(--accent-secondary)]" />
          </div>
          <div className="font-display text-[22px] font-bold text-[var(--text-primary)] font-mono-tabular tracking-tight">
            {formatINR(metrics.totalBudget)}
          </div>
          <div className="flex items-center justify-between text-[11px] pt-1 border-t border-[var(--border-subtle)]">
            <span className="font-semibold text-[var(--accent-secondary)] tabular-nums">
              {metrics.budgetPct}% Cap
            </span>
            <span className="text-[var(--text-muted)]">Target Plan</span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.09 }}
          whileHover={{ y: -2 }}
          className="p-4 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] shadow-[var(--shadow-card)] flex flex-col justify-between gap-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
              Spent &amp; Committed
            </span>
            <CreditCard className="w-4 h-4 text-[var(--accent-error)]" />
          </div>
          <div className="font-display text-[22px] font-bold text-[var(--text-primary)] font-mono-tabular tracking-tight">
            {formatINR(metrics.totalDebits)}
          </div>
          <div className="flex items-center justify-between text-[11px] pt-1 border-t border-[var(--border-subtle)]">
            <span className="font-semibold text-[var(--accent-error)] tabular-nums">
              {formatINR(metrics.totalDebits)} Bound
            </span>
            <span className="text-[var(--text-muted)] tabular-nums">{metrics.spentPct}% Total</span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.12 }}
          whileHover={{ y: -2 }}
          className={`p-4 rounded-2xl border flex flex-col justify-between gap-2.5 ${
            metrics.remaining < 0
              ? 'bg-[var(--accent-error-container)] border-[var(--accent-error)]/40'
              : 'bg-[var(--bg-surface)] border-[var(--accent-tertiary)]/30 shadow-[var(--shadow-glow-tertiary)]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-[10px] font-bold uppercase tracking-wider ${
                metrics.remaining < 0 ? 'text-[var(--accent-error)]' : 'text-[var(--accent-tertiary)]'
              }`}
            >
              Remaining Balance
            </span>
            <LockOpen
              className={`w-4 h-4 ${
                metrics.remaining < 0 ? 'text-[var(--accent-error)]' : 'text-[var(--accent-tertiary)]'
              }`}
            />
          </div>
          <div
            className={`font-display text-[22px] font-extrabold font-mono-tabular tracking-tight ${
              metrics.remaining < 0 ? 'text-[var(--accent-error)]' : 'text-[var(--accent-tertiary)]'
            }`}
          >
            {formatINR(metrics.remaining)}
          </div>
          <div className="flex items-center justify-between text-[11px] pt-1 border-t border-[var(--border-subtle)]">
            <span
              className={`font-bold ${
                metrics.remaining < 0 ? 'text-[var(--accent-error)]' : 'text-[var(--accent-tertiary)]'
              }`}
            >
              {metrics.remaining < 0 ? 'Over Budget' : 'Safe to spend'}
            </span>
            <span className="text-[var(--text-secondary)] font-medium tabular-nums">
              {metrics.remaining >= 0 ? `+${metrics.bufferPct}%` : `${metrics.bufferPct}%`} Buffer
            </span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.15 }}
          whileHover={{ y: -2 }}
          className="p-4 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] shadow-[var(--shadow-card)] flex flex-col justify-between gap-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
              Total Savings
            </span>
            <Shield className="w-4 h-4 text-[var(--accent-secondary)]" />
          </div>
          <div className="font-display text-[22px] font-bold text-[var(--text-primary)] font-mono-tabular tracking-tight">
            {formatINR(metrics.savingsTotal)}
          </div>
          <div className="flex items-center justify-between text-[11px] pt-1 border-t border-[var(--border-subtle)]">
            <span className="text-[var(--text-secondary)] truncate">Sabarimala</span>
            <span className="text-[var(--text-muted)] shrink-0">Reserve</span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.18 }}
          whileHover={{ y: -2 }}
          className="p-4 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] shadow-[var(--shadow-card)] flex flex-col justify-between gap-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
              Investments
            </span>
            <TrendingUp className="w-4 h-4 text-[var(--accent-primary)]" />
          </div>
          <div className="font-display text-[22px] font-bold text-[var(--accent-primary)] font-mono-tabular tracking-tight">
            {formatINR(metrics.investmentsTotal)}
          </div>
          <div className="flex items-center justify-between text-[11px] pt-1 border-t border-[var(--border-subtle)]">
            <span className="text-[var(--accent-primary)] font-semibold tabular-nums">
              MF SIP ({metrics.sipSharePct}%)
            </span>
            <span className="text-[var(--accent-tertiary)] font-semibold">
              {metrics.investmentsTotal > 0 ? 'Active' : 'Empty'}
            </span>
          </div>
        </motion.div>
      </div>

      {/* Static Fixed Monthly Commitments Checklist (Tick Icon -> This Month is Success) */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
        className={`p-5 rounded-2xl border shadow-[var(--shadow-card)] space-y-4 transition-colors ${
          staticStats.isAllSuccess
            ? 'bg-[var(--accent-tertiary-container)]/50 border-[var(--accent-tertiary)]/50'
            : 'bg-[var(--bg-surface-low)] border-[var(--border-subtle)]'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
              Fixed Monthly Static Commitments · {activeMonth.label}
            </span>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)] mt-0.5 flex items-center gap-2">
              <span>Monthly Obligations Checklist</span>
              <span className="text-xs font-mono-tabular font-semibold text-[var(--accent-tertiary)]">
                ({staticStats.doneCount}/{staticStats.totalCount} Ticked)
              </span>
            </h2>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-xs font-mono-tabular text-[var(--text-secondary)]">
              Cleared:{' '}
              <strong className="text-[var(--text-primary)]">{formatINR(staticStats.doneAmount)}</strong> /{' '}
              {formatINR(staticStats.totalAmount)}
            </span>
            <button
              type="button"
              onClick={() => setShowAddStatic((p) => !p)}
              className="h-8 px-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-high)] cursor-pointer flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Static</span>
            </button>
          </div>
        </div>

        {/* Animated Success Banner when all static items are ticked */}
        <AnimatePresence>
          {staticStats.isAllSuccess && (
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 320, damping: 24 }}
              className="p-3.5 rounded-xl bg-[var(--accent-tertiary)] text-[var(--text-on-tertiary)] flex items-center justify-between gap-3 shadow-[var(--shadow-glow-tertiary)]"
            >
              <div className="flex items-center gap-2.5">
                <PartyPopper className="w-5 h-5 shrink-0" />
                <div>
                  <div className="text-sm font-extrabold tracking-tight">
                    This month is Success!
                  </div>
                  <div className="text-xs opacity-90">
                    All {staticStats.totalCount} fixed monthly commitments ({formatINR(staticStats.totalAmount)}) are ticked &amp; completed for {activeMonth.label}.
                  </div>
                </div>
              </div>
              <CheckCircle2 className="w-6 h-6 shrink-0" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Progress Bar */}
        <div className="h-2 rounded-full bg-[var(--bg-surface-high)] overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-[var(--accent-tertiary)]"
            initial={false}
            animate={{ width: `${staticStats.progressPct}%` }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>

        {/* Optional Add Static Item Inline Form */}
        <AnimatePresence>
          {showAddStatic && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={handleCreateStatic}
              className="overflow-hidden grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1"
            >
              <input
                type="text"
                required
                placeholder="Commitment Name"
                value={newStaticTitle}
                onChange={(e) => setNewStaticTitle(e.target.value)}
                className="h-9 px-3 rounded-lg bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] outline-none"
              />
              <input
                type="number"
                required
                min="1"
                placeholder="Amount (₹)"
                value={newStaticAmount}
                onChange={(e) => setNewStaticAmount(e.target.value)}
                className="h-9 px-3 rounded-lg bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] text-xs font-mono-tabular text-[var(--text-primary)] outline-none"
              />
              <select
                value={newStaticCategory}
                onChange={(e) => setNewStaticCategory(e.target.value as CategoryKey)}
                className="h-9 px-3 rounded-lg bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] outline-none"
              >
                {budgets.map((b) => (
                  <option key={b.category} value={b.category}>
                    {b.label}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="h-9 rounded-lg bg-[var(--accent-primary-container)] text-[var(--text-on-primary-container)] text-xs font-bold cursor-pointer"
              >
                Save Item
              </button>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Static Items Grid with Tick Icons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {staticCommitments.map((item) => {
            const isDone = item.completedMonths.includes(activeMonth.key);
            return (
              <motion.button
                key={item.id}
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={() => onToggleStaticCommitment(item.id)}
                className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2.5 transition-all cursor-pointer ${
                  isDone
                    ? 'bg-[var(--accent-tertiary-container)]/40 border-[var(--accent-tertiary)]/50'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--accent-primary)]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                      isDone
                        ? 'bg-[var(--accent-tertiary)] border-[var(--accent-tertiary)] text-[var(--text-on-tertiary)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-surface-low)]'
                    }`}
                  >
                    <AnimatePresence mode="wait">
                      {isDone && (
                        <motion.span
                          key="check"
                          initial={{ scale: 0.4, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.4, opacity: 0 }}
                          transition={{ type: 'spring', stiffness: 450, damping: 22 }}
                        >
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>
                  <div className="min-w-0">
                    <div
                      className={`text-xs font-bold truncate ${
                        isDone ? 'text-[var(--accent-tertiary)]' : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {item.title}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {isDone ? 'Done · Paid' : 'Tap tick when paid'}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-mono-tabular font-bold text-[var(--text-primary)] shrink-0">
                  {formatINR(item.amount)}
                </span>
              </motion.button>
            );
          })}
        </div>
      </motion.div>

      {/* Category Allowances & Live Deduction Tracker */}
      <div className="bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] p-5 rounded-2xl shadow-[var(--shadow-card)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
              Category Envelope Balances
            </span>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)] mt-0.5">
              Set Category Budgets &amp; Track Remaining Value
            </h2>
          </div>
          <span className="text-xs text-[var(--text-muted)]">
            Set a cap (e.g. Food &amp; Fridge ₹2,000) — logging daily spend automatically lowers remaining balance
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {budgets.map((b) => {
            const spent = spentByCategory.get(b.category) || 0;
            const remaining = b.allocated - spent;
            const pct = b.allocated > 0 ? Math.min(100, (spent / b.allocated) * 100) : 0;
            const isOver = b.allocated > 0 && remaining < 0;
            const isEditing = editingCapCategory === b.category;

            return (
              <div
                key={b.category}
                className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: b.color }}
                    />
                    <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                      {b.label}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenAddExpense(b.category)}
                    title={`Log expense in ${b.label}`}
                    className="px-2 py-0.5 rounded-md bg-[var(--bg-surface-high)] hover:bg-[var(--accent-primary-container)] hover:text-[var(--text-on-primary-container)] text-[10px] font-semibold text-[var(--text-secondary)] transition-colors cursor-pointer shrink-0"
                  >
                    + Spend
                  </button>
                </div>

                <div className="flex items-baseline justify-between gap-2">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                      {b.allocated > 0 ? 'Remaining' : 'Spent'}
                    </div>
                    <div
                      className={`font-mono-tabular text-base font-bold ${
                        b.allocated > 0
                          ? isOver
                            ? 'text-[var(--accent-error)]'
                            : 'text-[var(--accent-tertiary)]'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {b.allocated > 0 ? formatINR(remaining) : formatINR(spent)}
                    </div>
                  </div>
                  {b.allocated > 0 && (
                    <div className="text-right">
                      <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                        Spent
                      </div>
                      <div className="font-mono-tabular text-xs font-semibold text-[var(--text-secondary)]">
                        {formatINR(spent)}
                      </div>
                    </div>
                  )}
                </div>

                {b.allocated > 0 && (
                  <div className="h-1.5 rounded-full bg-[var(--bg-surface-high)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: isOver ? 'var(--accent-error)' : b.color,
                      }}
                    />
                  </div>
                )}

                <div className="pt-1.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-[var(--text-muted)]">Cap:</span>
                  {isEditing ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        commitCapEdit(b.category);
                      }}
                      className="flex items-center gap-1"
                    >
                      <input
                        type="number"
                        min="0"
                        step="50"
                        autoFocus
                        value={capDraft}
                        onChange={(e) => setCapDraft(e.target.value)}
                        onBlur={() => commitCapEdit(b.category)}
                        className="w-20 h-6 px-1.5 rounded bg-[var(--bg-surface-lowest)] border border-[var(--accent-primary)] text-right font-mono-tabular text-[11px] text-[var(--text-primary)] outline-none"
                      />
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCapCategory(b.category);
                        setCapDraft(String(b.allocated));
                      }}
                      className="font-mono-tabular font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
                    >
                      {b.allocated > 0 ? formatINR(b.allocated) : 'Set ₹ Cap'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Middle Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7">
          <DonutChart
            slices={donutSlices}
            salary={metrics.netInflow}
            totalAllocated={metrics.totalBudget}
            mode={donutMode}
            onChangeMode={setDonutMode}
          />
        </div>
        <div className="lg:col-span-5">
          <WaterfallChart salary={metrics.netInflow} expenses={metrics.totalDebits} />
        </div>
      </div>

      {/* Lower Section: Recent Transaction Ledger + Borrow/Give & Google Sheets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] p-6 rounded-2xl shadow-[var(--shadow-card)] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                Synchronized Outlays
              </span>
              <h3 className="font-display text-lg font-bold text-[var(--text-primary)] mt-0.5">
                Recent Transaction Ledger
              </h3>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-x-auto">
              {(
                [
                  { id: 'all', label: `All (${monthTransactions.length})` },
                  { id: 'emis', label: 'EMIs' },
                  { id: 'investments', label: 'Investments' },
                  { id: 'essentials', label: 'Essentials' },
                ] as { id: FilterKey; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLedgerFilter(tab.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    ledgerFilter === tab.id
                      ? 'bg-[var(--accent-primary-container)] text-[var(--text-on-primary-container)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {visibleLedger.length === 0 ? (
            <div className="py-10 text-center space-y-3 border border-dashed border-[var(--border-strong)] rounded-xl">
              <p className="text-sm text-[var(--text-muted)]">
                No expenses logged yet for {activeMonth.label}. Tick a fixed obligation above or log daily spending.
              </p>
              <button
                type="button"
                onClick={() => onOpenAddExpense()}
                className="px-4 py-2 rounded-xl bg-[var(--accent-primary-container)] text-[var(--text-on-primary-container)] text-xs font-semibold cursor-pointer"
              >
                Log First Expense Today
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[var(--bg-surface)] text-[var(--text-muted)] text-[11px] font-bold uppercase tracking-wider">
                    <th className="py-2.5 px-3.5 rounded-l-lg">Channel &amp; Merchant</th>
                    <th className="py-2.5 px-3.5">Category</th>
                    <th className="py-2.5 px-3.5">Date</th>
                    <th className="py-2.5 px-3.5 text-right">Amount</th>
                    <th className="py-2.5 px-3.5 rounded-r-lg text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                  {visibleLedger.map((tx) => {
                    const Icon = getCategoryIcon(tx.category);
                    const isInvestment = tx.category === 'Mutual Fund';
                    const isEmi = getCategoryGroup(tx.category) === 'emis';
                    return (
                      <tr
                        key={tx.id}
                        className="hover:bg-[var(--bg-surface)]/70 transition-colors group"
                      >
                        <td className="py-3 px-3.5">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                isInvestment
                                  ? 'bg-[var(--accent-tertiary-container)] text-[var(--accent-tertiary)]'
                                  : isEmi
                                  ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                              }`}
                            >
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-[var(--text-primary)] truncate">
                                {tx.title}
                              </div>
                              <div className="text-[11px] text-[var(--text-muted)] truncate">
                                {tx.subtitle}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3.5 whitespace-nowrap">
                          <span
                            className={`font-medium ${
                              isInvestment
                                ? 'text-[var(--accent-tertiary)]'
                                : isEmi
                                ? 'text-[var(--accent-primary)]'
                                : 'text-[var(--text-secondary)]'
                            }`}
                          >
                            {tx.category}
                          </span>
                        </td>
                        <td className="py-3 px-3.5 text-[var(--text-muted)] whitespace-nowrap tabular-nums">
                          {formatDisplayDate(tx.date)}
                        </td>
                        <td
                          className={`py-3 px-3.5 text-right font-mono-tabular font-bold whitespace-nowrap ${
                            tx.type === 'credit' || isInvestment
                              ? 'text-[var(--accent-tertiary)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {tx.type === 'credit' ? '+' : '-'}
                          {formatINR(tx.amount, 2)}
                        </td>
                        <td className="py-3 px-3.5 text-center">
                          <div className="flex items-center justify-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                            <button
                              type="button"
                              onClick={() => onEditTransaction(tx)}
                              title="Edit entry"
                              aria-label={`Edit ${tx.title}`}
                              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-high)] cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteTransaction(tx.id)}
                              title="Delete entry"
                              aria-label={`Delete ${tx.title}`}
                              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-error)] hover:bg-[var(--accent-error-container)] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex items-center justify-between pt-1 border-t border-[var(--border-subtle)]">
            <span className="text-xs text-[var(--text-muted)] tabular-nums">
              Showing {visibleLedger.length} of {filteredLedger.length} entries
            </span>
            <button
              type="button"
              onClick={() => onNavigate('ledger')}
              className="text-xs font-semibold text-[var(--accent-primary)] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>View Full Ledger</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Right Column (4 cols): Borrow & Give Summary + Google Sheet Card */}
        <div className="lg:col-span-4 flex flex-col gap-5">
          {/* Borrow & Give Quick Card */}
          <div className="p-5 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] shadow-[var(--shadow-card)] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HandCoins className="w-4 h-4 text-[var(--accent-primary)]" />
                <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                  Borrow &amp; Give
                </h3>
              </div>
              <span className="text-[11px] font-semibold text-[var(--text-muted)] tabular-nums">
                {borrowStats.openCount} Open
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
                  Given (To Receive)
                </div>
                <div className="font-mono-tabular text-base font-bold text-[var(--accent-tertiary)] mt-1">
                  {formatINR(borrowStats.openLent)}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
                  Borrowed (To Pay)
                </div>
                <div className="font-mono-tabular text-base font-bold text-[var(--accent-error)] mt-1">
                  {formatINR(borrowStats.openBorrowed)}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('borrow')}
              className="w-full h-9 rounded-xl bg-[var(--accent-primary-container)] text-[var(--text-on-primary-container)] text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Record Borrow / Give Someone</span>
            </button>
          </div>

          {/* Google Sheets Apps Script Sync Card */}
          <div className="p-5 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] shadow-[var(--shadow-card)] space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[var(--accent-tertiary-container)] flex items-center justify-center text-[var(--accent-tertiary)]">
                  <TableProperties className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-[var(--text-primary)]">
                    Google Sheet (Apps Script)
                  </h4>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {sheetsConfig.scriptUrl
                      ? sheetsConfig.spreadsheetName || 'Connected Spreadsheet'
                      : 'Connect Code.gs to store in Excel/Sheet'}
                  </span>
                </div>
              </div>
              <span
                className={`text-[11px] font-semibold ${
                  sheetsConfig.scriptUrl ? 'text-[var(--accent-tertiary)]' : 'text-[var(--text-muted)]'
                }`}
              >
                {sheetsConfig.scriptUrl ? 'Linked' : 'Local Only'}
              </span>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-muted)]">Active Cycle</span>
                <span className="text-[var(--text-primary)] font-mono-tabular">{activeMonth.label}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-muted)]">Last Sheet Sync</span>
                <span className="text-[var(--accent-tertiary)] font-mono-tabular">
                  {sheetsConfig.lastSyncedAt
                    ? new Date(sheetsConfig.lastSyncedAt).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : 'Not synced yet'}
                </span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onExportCSV}
                className="flex-1 h-9 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-semibold hover:bg-[var(--bg-surface-high)] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
              {sheetsConfig.scriptUrl ? (
                <button
                  type="button"
                  disabled={syncStatus === 'syncing'}
                  onClick={onPushToSheet}
                  className="flex-1 h-9 rounded-xl bg-[var(--accent-tertiary)] text-[var(--text-on-tertiary)] text-xs font-bold hover:opacity-90 transition-opacity flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                  <span>Sync Sheet</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenSheetsModal}
                  className="flex-1 h-9 rounded-xl bg-[var(--accent-primary-container)] text-[var(--text-on-primary-container)] text-xs font-semibold hover:opacity-90 transition-opacity flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <TableProperties className="w-3.5 h-3.5" />
                  <span>Setup Code.gs</span>
                </button>
              )}
            </div>

            {sheetsConfig.scriptUrl && (
              <button
                type="button"
                onClick={onOpenSheetsModal}
                className="w-full text-[11px] font-semibold text-[var(--accent-primary)] hover:underline text-center cursor-pointer"
              >
                Manage Apps Script URL &amp; Code.gs
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

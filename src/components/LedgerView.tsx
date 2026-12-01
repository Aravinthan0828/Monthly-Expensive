import React, { useMemo, useState } from 'react';
import {
  Search,
  PlusCircle,
  Download,
  Pencil,
  Trash2,
  ArrowUpDown,
} from 'lucide-react';
import { CategoryKey, MonthCycle, Transaction } from '../types/finance';
import { formatDisplayDate, formatINR, getCategoryGroup } from '../utils/format';
import { getCategoryIcon } from './DashboardView';

interface LedgerViewProps {
  activeMonth: MonthCycle;
  transactions: Transaction[];
  onOpenAddExpense: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
  onExportCSV: () => void;
}

const ALL_CATEGORIES: ('All' | CategoryKey)[] = [
  'All',
  'Food & Fridge',
  'Travel',
  'Home',
  'House Rent',
  'HDFC Loan',
  'Canara Loan',
  'SBI Loan',
  'Mutual Fund',
  'Sabarimala',
  'Miscellaneous',
];

export const LedgerView: React.FC<LedgerViewProps> = ({
  activeMonth,
  transactions,
  onOpenAddExpense,
  onEditTransaction,
  onDeleteTransaction,
  onExportCSV,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | CategoryKey>('All');
  const [groupFilter, setGroupFilter] = useState<'all' | 'essentials' | 'emis' | 'investments' | 'savings'>('all');
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc'>('date-desc');

  const monthTransactions = useMemo(
    () => transactions.filter((t) => t.monthKey === activeMonth.key),
    [transactions, activeMonth.key]
  );

  const filteredTransactions = useMemo(() => {
    return monthTransactions
      .filter((t) => {
        if (categoryFilter !== 'All' && t.category !== categoryFilter) return false;
        if (groupFilter !== 'all' && getCategoryGroup(t.category) !== groupFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return (
            t.title.toLowerCase().includes(q) ||
            t.subtitle.toLowerCase().includes(q) ||
            t.category.toLowerCase().includes(q) ||
            t.paymentMethod.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'date-desc') return b.date.localeCompare(a.date);
        if (sortBy === 'date-asc') return a.date.localeCompare(b.date);
        if (sortBy === 'amount-desc') return b.amount - a.amount;
        return a.amount - b.amount;
      });
  }, [monthTransactions, categoryFilter, groupFilter, searchQuery, sortBy]);

  const summary = useMemo(() => {
    const debits = filteredTransactions
      .filter((t) => t.type === 'debit')
      .reduce((s, t) => s + t.amount, 0);
    const credits = filteredTransactions
      .filter((t) => t.type === 'credit')
      .reduce((s, t) => s + t.amount, 0);
    return { debits, credits, count: filteredTransactions.length };
  }, [filteredTransactions]);

  return (
    <div className="w-full px-4 sm:px-6 py-5 space-y-6 max-w-[1400px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold text-[var(--accent-tertiary)] uppercase tracking-wider">
            {activeMonth.label} · Complete Cashbook
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight mt-0.5">
            Daily Expenses & Ledger
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onExportCSV}
            className="h-10 px-4 rounded-xl bg-[var(--bg-surface-high)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-semibold flex items-center gap-1.5 hover:bg-[var(--bg-surface-bright)] cursor-pointer"
          >
            <Download className="w-4 h-4 text-[var(--accent-tertiary)]" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={onOpenAddExpense}
            className="h-10 px-4 rounded-xl bg-[var(--accent-primary-container)] text-[var(--text-on-primary-container)] text-xs font-semibold flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Add Transaction</span>
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)]">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Filtered Entries
          </div>
          <div className="font-display text-xl font-bold text-[var(--text-primary)] font-mono-tabular mt-1">
            {summary.count} transactions
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)]">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Total Outflow (Debits)
          </div>
          <div className="font-display text-xl font-bold text-[var(--accent-error)] font-mono-tabular mt-1">
            -{formatINR(summary.debits, 2)}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)]">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Total Inflow (Credits)
          </div>
          <div className="font-display text-xl font-bold text-[var(--accent-tertiary)] font-mono-tabular mt-1">
            +{formatINR(summary.credits, 2)}
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] p-4 rounded-2xl space-y-3">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search merchant, notes, payment method..."
              className="w-full h-10 pl-10 pr-3 rounded-xl bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] text-xs text-[var(--text-primary)] outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'All' | CategoryKey)}
              aria-label="Filter by category"
              className="h-10 px-3 rounded-xl bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] outline-none"
            >
              {ALL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  Category: {c}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'essentials', label: 'Essentials' },
                  { id: 'emis', label: 'EMIs' },
                  { id: 'investments', label: 'Investments' },
                  { id: 'savings', label: 'Savings' },
                ] as const
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGroupFilter(g.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    groupFilter === g.id
                      ? 'bg-[var(--accent-primary-container)] text-[var(--text-on-primary-container)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                setSortBy((prev) =>
                  prev === 'date-desc'
                    ? 'date-asc'
                    : prev === 'date-asc'
                    ? 'amount-desc'
                    : prev === 'amount-desc'
                    ? 'amount-asc'
                    : 'date-desc'
                )
              }
              className="h-10 px-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>
                {sortBy === 'date-desc'
                  ? 'Newest'
                  : sortBy === 'date-asc'
                  ? 'Oldest'
                  : sortBy === 'amount-desc'
                  ? 'Highest ₹'
                  : 'Lowest ₹'}
              </span>
            </button>
          </div>
        </div>

        {/* Full Ledger Table */}
        {filteredTransactions.length === 0 ? (
          <div className="py-12 text-center space-y-3 border border-dashed border-[var(--border-strong)] rounded-xl">
            <p className="text-sm text-[var(--text-muted)]">
              No transactions match your search criteria in {activeMonth.label}.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setCategoryFilter('All');
                setGroupFilter('all');
              }}
              className="px-4 py-2 rounded-xl bg-[var(--bg-surface-high)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[var(--bg-surface)] text-[var(--text-muted)] text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-2.5 px-3.5 rounded-l-lg">Merchant & Notes</th>
                  <th className="py-2.5 px-3.5">Category</th>
                  <th className="py-2.5 px-3.5">Channel</th>
                  <th className="py-2.5 px-3.5">Date</th>
                  <th className="py-2.5 px-3.5 text-right">Amount</th>
                  <th className="py-2.5 px-3.5 rounded-r-lg text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                {filteredTransactions.map((tx) => {
                  const Icon = getCategoryIcon(tx.category);
                  return (
                    <tr key={tx.id} className="hover:bg-[var(--bg-surface)]/70 transition-colors">
                      <td className="py-3 px-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-[var(--bg-surface)] flex items-center justify-center text-[var(--text-secondary)] shrink-0">
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-semibold text-[var(--text-primary)]">{tx.title}</div>
                            <div className="text-[11px] text-[var(--text-muted)]">{tx.subtitle}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3.5 text-[var(--text-secondary)] font-medium whitespace-nowrap">
                        {tx.category}
                      </td>
                      <td className="py-3 px-3.5 text-[var(--text-muted)] whitespace-nowrap">
                        {tx.paymentMethod}
                      </td>
                      <td className="py-3 px-3.5 text-[var(--text-muted)] whitespace-nowrap tabular-nums">
                        {formatDisplayDate(tx.date)}
                      </td>
                      <td
                        className={`py-3 px-3.5 text-right font-mono-tabular font-bold whitespace-nowrap ${
                          tx.type === 'credit' ? 'text-[var(--accent-tertiary)]' : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {tx.type === 'credit' ? '+' : '-'}
                        {formatINR(tx.amount, 2)}
                      </td>
                      <td className="py-3 px-3.5 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditTransaction(tx)}
                            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-high)] cursor-pointer"
                            aria-label={`Edit ${tx.title}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTransaction(tx.id)}
                            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-error)] hover:bg-[var(--accent-error-container)] cursor-pointer"
                            aria-label={`Delete ${tx.title}`}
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
      </div>
    </div>
  );
};

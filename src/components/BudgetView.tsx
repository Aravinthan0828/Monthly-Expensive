import React, { useMemo, useState } from 'react';
import { SlidersHorizontal, CheckCircle2, AlertTriangle, RotateCcw } from 'lucide-react';
import { CategoryBudget, CategoryKey, MonthCycle, Transaction } from '../types/finance';
import { formatINR } from '../utils/format';

interface BudgetViewProps {
  activeMonth: MonthCycle;
  budgets: CategoryBudget[];
  transactions: Transaction[];
  onUpdateBudget: (category: CategoryKey, allocated: number) => void;
  onUpdateSalary: (salary: number) => void;
  onResetMonthBudgets: () => void;
}

export const BudgetView: React.FC<BudgetViewProps> = ({
  activeMonth,
  budgets,
  transactions,
  onUpdateBudget,
  onUpdateSalary,
  onResetMonthBudgets,
}) => {
  const [salaryInput, setSalaryInput] = useState(String(activeMonth.salary));

  React.useEffect(() => {
    setSalaryInput(String(activeMonth.salary));
  }, [activeMonth]);

  const actualByCategory = useMemo(() => {
    const map = new Map<CategoryKey, number>();
    for (const tx of transactions) {
      if (tx.monthKey === activeMonth.key && tx.type === 'debit') {
        map.set(tx.category, (map.get(tx.category) || 0) + tx.amount);
      }
    }
    return map;
  }, [transactions, activeMonth.key]);

  const totals = useMemo(() => {
    const totalAllocated = budgets.reduce((s, b) => s + b.allocated, 0);
    const totalSpent = budgets.reduce((s, b) => s + (actualByCategory.get(b.category) || 0), 0);
    const unallocated = activeMonth.salary - totalAllocated;
    return { totalAllocated, totalSpent, unallocated };
  }, [budgets, actualByCategory, activeMonth.salary]);

  const handleSalarySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(salaryInput);
    if (!Number.isNaN(num) && num >= 0) {
      onUpdateSalary(num);
    }
  };

  return (
    <div className="w-full px-4 sm:px-6 py-5 space-y-6 max-w-[1400px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold text-[var(--accent-tertiary)] uppercase tracking-wider">
            {activeMonth.label} · Target Envelope
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight mt-0.5">
            Monthly Budget & Planning
          </h1>
        </div>
        <button
          type="button"
          onClick={onResetMonthBudgets}
          className="h-10 px-4 rounded-xl bg-[var(--bg-surface-high)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5 hover:bg-[var(--bg-surface-bright)] cursor-pointer self-start md:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Default Caps</span>
        </button>
      </div>

      {/* Top Planning Summary + Salary Editor */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <form
          onSubmit={handleSalarySubmit}
          className="p-4 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] flex flex-col justify-between gap-2"
        >
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Monthly Salary Ceiling
          </span>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[var(--text-muted)]">
                ₹
              </span>
              <input
                type="number"
                min="0"
                step="100"
                value={salaryInput}
                onChange={(e) => setSalaryInput(e.target.value)}
                className="w-full h-9 pl-7 pr-2 rounded-lg bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] text-sm font-mono-tabular font-bold text-[var(--text-primary)] outline-none"
              />
            </div>
            <button
              type="submit"
              className="h-9 px-3 rounded-lg bg-[var(--accent-primary-container)] text-[var(--text-on-primary-container)] text-xs font-semibold cursor-pointer"
            >
              Update
            </button>
          </div>
        </form>

        <div className="p-4 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] flex flex-col justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Total Allocated Cap
          </span>
          <div className="font-display text-2xl font-bold font-mono-tabular text-[var(--text-primary)]">
            {formatINR(totals.totalAllocated)}
          </div>
          <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
            {activeMonth.salary > 0
              ? `${((totals.totalAllocated / activeMonth.salary) * 100).toFixed(1)}% of salary planned`
              : 'No salary baseline'}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] flex flex-col justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Actual Category Spend
          </span>
          <div className="font-display text-2xl font-bold font-mono-tabular text-[var(--accent-primary)]">
            {formatINR(totals.totalSpent)}
          </div>
          <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
            {totals.totalAllocated > 0
              ? `${((totals.totalSpent / totals.totalAllocated) * 100).toFixed(1)}% of budget utilized`
              : '0% utilized'}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-col justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Unallocated Buffer
          </span>
          <div
            className={`font-display text-2xl font-bold font-mono-tabular ${
              totals.unallocated < 0 ? 'text-[var(--accent-error)]' : 'text-[var(--accent-tertiary)]'
            }`}
          >
            {formatINR(totals.unallocated)}
          </div>
          <span className="text-[11px] text-[var(--text-muted)]">
            {totals.unallocated < 0 ? 'Planned caps exceed salary' : 'Free cushion remaining'}
          </span>
        </div>
      </div>

      {/* Category Cap Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {budgets.map((b) => {
          const spent = actualByCategory.get(b.category) || 0;
          const pct = b.allocated > 0 ? Math.min(100, (spent / b.allocated) * 100) : 0;
          const isOver = spent > b.allocated;
          const variance = b.allocated - spent;

          return (
            <div
              key={b.category}
              className="p-5 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] shadow-[var(--shadow-card)] space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: b.color }}
                  />
                  <div className="min-w-0">
                    <h3 className="font-display text-sm font-bold text-[var(--text-primary)] truncate">
                      {b.category}
                    </h3>
                    <span className="text-[11px] text-[var(--text-muted)] capitalize">
                      {b.group} bucket
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-xs font-semibold shrink-0">
                  {isOver ? (
                    <span className="text-[var(--accent-error)] flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Over
                    </span>
                  ) : (
                    <span className="text-[var(--accent-tertiary)] flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      On Track
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--text-muted)]">Actual vs Cap</span>
                  <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                    {formatINR(spent)} / {formatINR(b.allocated)}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[var(--bg-surface-high)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: isOver ? 'var(--accent-error)' : b.color,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                  <span className="tabular-nums">{pct.toFixed(0)}% used</span>
                  <span
                    className={`font-mono-tabular font-semibold ${
                      isOver ? 'text-[var(--accent-error)]' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {isOver
                      ? `${formatINR(Math.abs(variance))} over cap`
                      : `${formatINR(variance)} left`}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                <label className="text-[11px] font-semibold text-[var(--text-muted)] flex items-center gap-1">
                  <SlidersHorizontal className="w-3 h-3" />
                  <span>Cap (₹)</span>
                </label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={b.allocated}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!Number.isNaN(val) && val >= 0) {
                      onUpdateBudget(b.category, val);
                    }
                  }}
                  className="w-28 h-8 px-2.5 rounded-lg bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] text-xs font-mono-tabular font-bold text-right text-[var(--text-primary)] outline-none"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

import React, { useMemo } from 'react';
import { Download, TrendingUp, Percent, Scale } from 'lucide-react';
import { CategoryBudget, MonthCycle, Transaction } from '../types/finance';
import { formatCompactINR, formatINR, getCategoryGroup } from '../utils/format';

interface AnalyticsViewProps {
  months: MonthCycle[];
  activeMonth: MonthCycle;
  budgets: CategoryBudget[];
  transactions: Transaction[];
  onExportCSV: () => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  months,
  activeMonth,
  budgets,
  transactions,
  onExportCSV,
}) => {
  const monthlySeries = useMemo(() => {
    return months.map((m) => {
      const mTx = transactions.filter((t) => t.monthKey === m.key);
      const spent = mTx.filter((t) => t.type === 'debit').reduce((s, t) => s + t.amount, 0);
      const credits = mTx.filter((t) => t.type === 'credit').reduce((s, t) => s + t.amount, 0);
      const inflow = m.salary + credits;
      const retained = inflow - spent;
      return {
        key: m.key,
        label: m.shortLabel,
        inflow,
        spent,
        retained,
      };
    });
  }, [months, transactions]);

  const maxChartVal = useMemo(
    () => Math.max(...monthlySeries.map((d) => Math.max(d.inflow, d.spent)), 10000) * 1.15,
    [monthlySeries]
  );

  const activeMetrics = useMemo(() => {
    const mTx = transactions.filter((t) => t.monthKey === activeMonth.key && t.type === 'debit');
    const totalSpent = mTx.reduce((s, t) => s + t.amount, 0);
    const emiTotal = mTx
      .filter((t) => getCategoryGroup(t.category) === 'emis')
      .reduce((s, t) => s + t.amount, 0);
    const wealthTotal = mTx
      .filter((t) => {
        const grp = getCategoryGroup(t.category);
        return grp === 'investments' || grp === 'savings';
      })
      .reduce((s, t) => s + t.amount, 0);

    const savingsRate =
      activeMonth.salary > 0
        ? (((wealthTotal + Math.max(0, activeMonth.salary - totalSpent)) / activeMonth.salary) * 100).toFixed(1)
        : '0.0';
    const dti = activeMonth.salary > 0 ? ((emiTotal / activeMonth.salary) * 100).toFixed(1) : '0.0';
    const budgetAdherence =
      budgets.reduce((s, b) => s + b.allocated, 0) > 0
        ? ((totalSpent / budgets.reduce((s, b) => s + b.allocated, 0)) * 100).toFixed(1)
        : '0.0';

    const categoryRows = budgets.map((b) => {
      const actual = mTx.filter((t) => t.category === b.category).reduce((s, t) => s + t.amount, 0);
      const variance = b.allocated - actual;
      return {
        category: b.category,
        color: b.color,
        allocated: b.allocated,
        actual,
        variance,
      };
    });

    return { savingsRate, dti, budgetAdherence, categoryRows };
  }, [transactions, activeMonth, budgets]);

  return (
    <div className="w-full px-4 sm:px-6 py-5 space-y-6 max-w-[1400px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold text-[var(--accent-primary)] uppercase tracking-wider">
            Multi-Cycle Performance · {activeMonth.label}
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight mt-0.5">
            Analytics & Reports
          </h1>
        </div>
        <button
          type="button"
          onClick={onExportCSV}
          className="h-10 px-4 rounded-xl bg-[var(--accent-primary-container)] text-[var(--text-on-primary-container)] text-xs font-semibold flex items-center gap-1.5 hover:opacity-90 cursor-pointer self-start md:self-auto"
        >
          <Download className="w-4 h-4" />
          <span>Download {activeMonth.shortLabel} Report (CSV)</span>
        </button>
      </div>

      {/* Ratio Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Effective Savings & SIP Rate
            </div>
            <div className="font-display text-2xl font-bold text-[var(--accent-tertiary)] font-mono-tabular mt-1">
              {activeMetrics.savingsRate}%
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-1">
              Includes SIP, Reserves & Unspent Buffer
            </div>
          </div>
          <TrendingUp className="w-6 h-6 text-[var(--accent-tertiary)]" />
        </div>

        <div className="p-5 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              EMI Debt-to-Income Ratio
            </div>
            <div className="font-display text-2xl font-bold text-[var(--accent-primary)] font-mono-tabular mt-1">
              {activeMetrics.dti}%
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-1">
              Recommended ceiling &le; 30%
            </div>
          </div>
          <Percent className="w-6 h-6 text-[var(--accent-primary)]" />
        </div>

        <div className="p-5 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Budget Cap Utilization
            </div>
            <div className="font-display text-2xl font-bold text-[var(--text-primary)] font-mono-tabular mt-1">
              {activeMetrics.budgetAdherence}%
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-1">
              Actual spend vs planned envelope
            </div>
          </div>
          <Scale className="w-6 h-6 text-[var(--accent-secondary)]" />
        </div>
      </div>

      {/* Multi-Month Cashflow Bar Comparison */}
      <div className="p-6 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] shadow-[var(--shadow-card)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Monthly Cashflow Comparison
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Salary inflow vs total committed outflows across billing cycles
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#c1c1ff]" />
              Salary Inflow
            </span>
            <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#ffb4ab]" />
              Total Outflow
            </span>
            <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#2ee195]" />
              Retained Surplus
            </span>
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <svg className="w-full min-w-[540px] h-64" viewBox="0 0 640 220" aria-label="Multi-month cashflow comparison chart">
            {[0.25, 0.5, 0.75, 1].map((frac) => {
              const y = 185 - frac * 150;
              return (
                <g key={frac}>
                  <line
                    x1="50"
                    x2="620"
                    y1={y}
                    y2={y}
                    stroke="var(--border-subtle)"
                    strokeDasharray="3 3"
                  />
                  <text x="8" y={y + 4} fill="var(--text-muted)" fontSize="10">
                    {formatCompactINR(Math.round(maxChartVal * frac))}
                  </text>
                </g>
              );
            })}
            <line x1="50" x2="620" y1="185" y2="185" stroke="var(--border-strong)" />

            {monthlySeries.map((m, idx) => {
              const groupX = 90 + idx * 135;
              const hIn = Math.max(4, (m.inflow / maxChartVal) * 150);
              const hOut = Math.max(4, (m.spent / maxChartVal) * 150);
              const hRet = Math.max(4, (Math.max(0, m.retained) / maxChartVal) * 150);
              const isCurrent = m.key === activeMonth.key;

              return (
                <g key={m.key}>
                  <rect
                    x={groupX}
                    y={185 - hIn}
                    width="24"
                    height={hIn}
                    rx="4"
                    fill="#c1c1ff"
                    opacity={isCurrent ? 1 : 0.7}
                  />
                  <rect
                    x={groupX + 30}
                    y={185 - hOut}
                    width="24"
                    height={hOut}
                    rx="4"
                    fill="#ffb4ab"
                    opacity={isCurrent ? 1 : 0.7}
                  />
                  <rect
                    x={groupX + 60}
                    y={185 - hRet}
                    width="24"
                    height={hRet}
                    rx="4"
                    fill="#2ee195"
                    opacity={isCurrent ? 1 : 0.7}
                  />
                  <text
                    x={groupX + 42}
                    y="206"
                    textAnchor="middle"
                    fill={isCurrent ? 'var(--text-primary)' : 'var(--text-muted)'}
                    fontSize="11"
                    fontWeight={isCurrent ? '700' : '500'}
                  >
                    {m.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Category Variance Table */}
      <div className="p-6 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] shadow-[var(--shadow-card)] space-y-4">
        <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
          Category Budget vs Actual Variance ({activeMonth.label})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[var(--bg-surface)] text-[var(--text-muted)] text-[11px] font-bold uppercase tracking-wider">
                <th className="py-2.5 px-3.5 rounded-l-lg">Category</th>
                <th className="py-2.5 px-3.5 text-right">Planned Budget</th>
                <th className="py-2.5 px-3.5 text-right">Actual Spend</th>
                <th className="py-2.5 px-3.5 rounded-r-lg text-right">Variance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {activeMetrics.categoryRows.map((row) => {
                const isOver = row.variance < 0;
                return (
                  <tr key={row.category} className="hover:bg-[var(--bg-surface)]/60">
                    <td className="py-3 px-3.5 font-semibold text-[var(--text-primary)] flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: row.color }}
                      />
                      <span>{row.category}</span>
                    </td>
                    <td className="py-3 px-3.5 text-right font-mono-tabular text-[var(--text-secondary)]">
                      {formatINR(row.allocated, 2)}
                    </td>
                    <td className="py-3 px-3.5 text-right font-mono-tabular font-semibold text-[var(--text-primary)]">
                      {formatINR(row.actual, 2)}
                    </td>
                    <td
                      className={`py-3 px-3.5 text-right font-mono-tabular font-bold ${
                        isOver ? 'text-[var(--accent-error)]' : 'text-[var(--accent-tertiary)]'
                      }`}
                    >
                      {isOver ? `-${formatINR(Math.abs(row.variance), 2)}` : `+${formatINR(row.variance, 2)}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

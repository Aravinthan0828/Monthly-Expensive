import React, { useMemo, useState } from 'react';
import { Check, Plus, Trash2, CalendarClock, Landmark } from 'lucide-react';
import { CategoryKey, LoanEMI, MonthCycle } from '../types/finance';
import { formatINR } from '../utils/format';

interface LoansViewProps {
  activeMonth: MonthCycle;
  loans: LoanEMI[];
  onToggleLoanCleared: (loanId: string) => void;
  onAddLoan: (loan: Omit<LoanEMI, 'id' | 'clearedMonths'>) => void;
  onDeleteLoan: (loanId: string) => void;
}

export const LoansView: React.FC<LoansViewProps> = ({
  activeMonth,
  loans,
  onToggleLoanCleared,
  onAddLoan,
  onDeleteLoan,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState('');
  const [lender, setLender] = useState('');
  const [monthlyEmi, setMonthlyEmi] = useState('');
  const [dueDay, setDueDay] = useState('15');
  const [principalTotal, setPrincipalTotal] = useState('');
  const [interestRate, setInterestRate] = useState('10.5');
  const [tenureMonths, setTenureMonths] = useState('24');
  const [channel, setChannel] = useState('Bank Auto-Debit');

  const summary = useMemo(() => {
    const monthlyTotal = loans.reduce((s, l) => s + l.monthlyEmi, 0);
    const clearedTotal = loans
      .filter((l) => l.clearedMonths.includes(activeMonth.key))
      .reduce((s, l) => s + l.monthlyEmi, 0);
    const remainingPrincipal = loans.reduce((s, l) => s + l.principalRemaining, 0);
    const dti = activeMonth.salary > 0 ? ((monthlyTotal / activeMonth.salary) * 100).toFixed(1) : '0.0';
    return { monthlyTotal, clearedTotal, remainingPrincipal, dti };
  }, [loans, activeMonth]);

  const handleCreateLoan = (e: React.FormEvent) => {
    e.preventDefault();
    const emiVal = Number(monthlyEmi);
    const principalVal = Number(principalTotal) || emiVal * Number(tenureMonths || 12);
    if (!name.trim() || !emiVal || emiVal <= 0) return;

    onAddLoan({
      name: name.trim(),
      lender: lender.trim() || name.trim(),
      category: 'HDFC Loan' as CategoryKey,
      mandateCode: `Mandate #${Math.floor(1000 + Math.random() * 9000)}`,
      monthlyEmi: emiVal,
      dueDay: Math.min(28, Math.max(1, Number(dueDay) || 15)),
      principalTotal: principalVal,
      principalRemaining: principalVal,
      interestRate: Number(interestRate) || 10.5,
      tenureMonths: Number(tenureMonths) || 24,
      paidMonths: 0,
      channel,
      accentColor: '#c1c1ff',
    });

    setName('');
    setLender('');
    setMonthlyEmi('');
    setPrincipalTotal('');
    setShowAddForm(false);
  };

  return (
    <div className="w-full px-4 sm:px-6 py-5 space-y-6 max-w-[1400px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold text-[var(--accent-primary)] uppercase tracking-wider">
            {activeMonth.label} · Debt & Mandate Register
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight mt-0.5">
            Loans & EMIs Tracking
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="h-10 px-4 rounded-xl bg-[var(--accent-primary-container)] text-[var(--text-on-primary-container)] text-xs font-semibold flex items-center gap-1.5 hover:opacity-90 cursor-pointer self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Loan / EMI</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)]">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Monthly EMI Burden
          </div>
          <div className="font-display text-2xl font-bold font-mono-tabular text-[var(--text-primary)] mt-1">
            {formatINR(summary.monthlyTotal)}
          </div>
          <div className="text-[11px] text-[var(--accent-error)] font-semibold mt-1 tabular-nums">
            {summary.dti}% of monthly salary
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)]">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Cleared This Cycle
          </div>
          <div className="font-display text-2xl font-bold font-mono-tabular text-[var(--accent-tertiary)] mt-1">
            {formatINR(summary.clearedTotal)}
          </div>
          <div className="text-[11px] text-[var(--text-muted)] mt-1 tabular-nums">
            {formatINR(summary.monthlyTotal - summary.clearedTotal)} still pending
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)]">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Principal Outstanding
          </div>
          <div className="font-display text-2xl font-bold font-mono-tabular text-[var(--text-primary)] mt-1">
            {formatINR(summary.remainingPrincipal)}
          </div>
          <div className="text-[11px] text-[var(--text-muted)] mt-1">
            Across {loans.length} active facilities
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)]">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Debt Health Threshold
          </div>
          <div className="font-display text-2xl font-bold text-[var(--accent-tertiary)] mt-1">
            {Number(summary.dti) <= 30 ? 'Healthy' : 'Elevated'}
          </div>
          <div className="text-[11px] text-[var(--text-muted)] mt-1">
            Target EMI-to-income &le; 30%
          </div>
        </div>
      </div>

      {/* Add Loan Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreateLoan}
          className="p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <input
            type="text"
            required
            placeholder="Loan Title (e.g. Bike Loan)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-10 px-3 rounded-xl bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] outline-none"
          />
          <input
            type="text"
            placeholder="Lender (e.g. ICICI Bank)"
            value={lender}
            onChange={(e) => setLender(e.target.value)}
            className="h-10 px-3 rounded-xl bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] outline-none"
          />
          <input
            type="number"
            required
            min="100"
            placeholder="Monthly EMI (₹)"
            value={monthlyEmi}
            onChange={(e) => setMonthlyEmi(e.target.value)}
            className="h-10 px-3 rounded-xl bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] text-xs font-mono-tabular text-[var(--text-primary)] outline-none"
          />
          <input
            type="number"
            min="1000"
            placeholder="Principal Outstanding (₹)"
            value={principalTotal}
            onChange={(e) => setPrincipalTotal(e.target.value)}
            className="h-10 px-3 rounded-xl bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] text-xs font-mono-tabular text-[var(--text-primary)] outline-none"
          />
          <input
            type="number"
            min="1"
            max="28"
            placeholder="Due Day (1-28)"
            value={dueDay}
            onChange={(e) => setDueDay(e.target.value)}
            className="h-10 px-3 rounded-xl bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] text-xs font-mono-tabular text-[var(--text-primary)] outline-none"
          />
          <input
            type="number"
            step="0.1"
            placeholder="Interest Rate (%)"
            value={interestRate}
            onChange={(e) => setInterestRate(e.target.value)}
            className="h-10 px-3 rounded-xl bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] text-xs font-mono-tabular text-[var(--text-primary)] outline-none"
          />
          <select
            value={channel}
            onChange={(e) => setChannel(e.target.value)}
            className="h-10 px-3 rounded-xl bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] outline-none"
          >
            <option value="Bank Auto-Debit">Bank Auto-Debit</option>
            <option value="NACH">NACH Mandate</option>
            <option value="Standing Order">Standing Order</option>
            <option value="UPI Mandate">UPI Mandate</option>
          </select>
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 h-10 rounded-xl bg-[var(--accent-tertiary)] text-[var(--text-on-tertiary)] text-xs font-bold cursor-pointer"
            >
              Save Loan
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="h-10 px-3 rounded-xl bg-[var(--bg-surface-high)] text-xs text-[var(--text-secondary)] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Loan Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loans.map((loan) => {
          const isCleared = loan.clearedMonths.includes(activeMonth.key);
          const repaidPct =
            loan.principalTotal > 0
              ? Math.min(100, ((loan.principalTotal - loan.principalRemaining) / loan.principalTotal) * 100)
              : 0;

          return (
            <div
              key={loan.id}
              className="p-5 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] shadow-[var(--shadow-card)] flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-[var(--accent-primary-soft)] flex items-center justify-center text-[var(--accent-primary)]">
                    <Landmark className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                      {loan.name}
                    </h3>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {loan.lender} · {loan.mandateCode}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteLoan(loan.id)}
                  aria-label={`Remove ${loan.name}`}
                  className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-error)] hover:bg-[var(--accent-error-container)] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-[var(--bg-surface)]">
                <div>
                  <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Monthly EMI</div>
                  <div className="font-mono-tabular text-base font-bold text-[var(--text-primary)] mt-0.5">
                    {formatINR(loan.monthlyEmi)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Remaining</div>
                  <div className="font-mono-tabular text-base font-bold text-[var(--text-primary)] mt-0.5">
                    {formatINR(loan.principalRemaining)}
                  </div>
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  APR: <span className="font-semibold text-[var(--text-primary)]">{loan.interestRate}%</span>
                </div>
                <div className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
                  <CalendarClock className="w-3 h-3" />
                  <span>Due day {loan.dueDay}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--text-muted)]">Tenure Repayment</span>
                  <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                    {loan.paidMonths} / {loan.tenureMonths} EMIs ({repaidPct.toFixed(0)}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[var(--bg-surface-high)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                    style={{ width: `${repaidPct}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => onToggleLoanCleared(loan.id)}
                className={`w-full h-10 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  isCleared
                    ? 'bg-[var(--accent-tertiary-container)] text-[var(--accent-tertiary)] border border-[var(--accent-tertiary)]/30'
                    : 'bg-[var(--accent-primary-container)] text-[var(--text-on-primary-container)] hover:opacity-90'
                }`}
              >
                <Check className="w-4 h-4" />
                <span>
                  {isCleared
                    ? `Cleared for ${activeMonth.shortLabel}`
                    : `Mark ${activeMonth.shortLabel} EMI Cleared`}
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

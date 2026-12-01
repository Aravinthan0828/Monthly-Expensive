import React, { useMemo, useState } from 'react';
import { Shield, TrendingUp, Plus, Calculator } from 'lucide-react';
import { MonthCycle, SavingsInvestmentGoal } from '../types/finance';
import { formatINR } from '../utils/format';

interface SavingsViewProps {
  activeMonth: MonthCycle;
  goals: SavingsInvestmentGoal[];
  onContributeGoal: (goalId: string, amount: number) => void;
  onAddGoal: (goal: Omit<SavingsInvestmentGoal, 'id'>) => void;
}

export const SavingsView: React.FC<SavingsViewProps> = ({
  activeMonth,
  goals,
  onContributeGoal,
  onAddGoal,
}) => {
  const [sipMonthly, setSipMonthly] = useState(2500);
  const [sipYears, setSipYears] = useState(5);
  const [sipReturn, setSipReturn] = useState(14);

  const [showAdd, setShowAdd] = useState(false);
  const [goalName, setGoalName] = useState('');
  const [goalKind, setGoalKind] = useState<'savings' | 'investment'>('savings');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalMonthly, setGoalMonthly] = useState('');
  const [goalInstitution, setGoalInstitution] = useState('');

  const totals = useMemo(() => {
    const savingsCorpus = goals
      .filter((g) => g.kind === 'savings')
      .reduce((s, g) => s + g.currentAmount, 0);
    const investmentCorpus = goals
      .filter((g) => g.kind === 'investment')
      .reduce((s, g) => s + g.currentAmount, 0);
    const monthlyCommitment = goals.reduce((s, g) => s + g.monthlyContribution, 0);
    return { savingsCorpus, investmentCorpus, monthlyCommitment };
  }, [goals]);

  const sipProjection = useMemo(() => {
    const n = sipYears * 12;
    const r = sipReturn / 12 / 100;
    const invested = sipMonthly * n;
    if (r === 0) return { invested, futureValue: invested, gains: 0 };
    const fv = sipMonthly * (((Math.pow(1 + r, n) - 1) / r) * (1 + r));
    return {
      invested: Math.round(invested),
      futureValue: Math.round(fv),
      gains: Math.round(fv - invested),
    };
  }, [sipMonthly, sipYears, sipReturn]);

  const handleAddGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(goalTarget);
    const monthly = Number(goalMonthly) || 1000;
    if (!goalName.trim() || !target || target <= 0) return;

    onAddGoal({
      name: goalName.trim(),
      kind: goalKind,
      category: goalKind === 'investment' ? 'Mutual Fund' : 'Sabarimala',
      targetAmount: target,
      currentAmount: 0,
      monthlyContribution: monthly,
      institution: goalInstitution.trim() || 'Personal Account',
      expectedReturnPct: goalKind === 'investment' ? 12 : undefined,
      nextDueDate: `${activeMonth.key}-10`,
    });

    setGoalName('');
    setGoalTarget('');
    setGoalMonthly('');
    setGoalInstitution('');
    setShowAdd(false);
  };

  return (
    <div className="w-full px-4 sm:px-6 py-5 space-y-6 max-w-[1400px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold text-[var(--accent-tertiary)] uppercase tracking-wider">
            {activeMonth.label} · Wealth & Reserves
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight mt-0.5">
            Savings & Investments
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((p) => !p)}
          className="h-10 px-4 rounded-xl bg-[var(--accent-primary-container)] text-[var(--text-on-primary-container)] text-xs font-semibold flex items-center gap-1.5 hover:opacity-90 cursor-pointer self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Goal / SIP</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)]">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Liquid Savings Corpus
          </div>
          <div className="font-display text-2xl font-bold font-mono-tabular text-[var(--text-primary)] mt-1">
            {formatINR(totals.savingsCorpus)}
          </div>
          <div className="text-[11px] text-[var(--text-muted)] mt-1">
            Sabarimala & emergency reserves
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)]">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Invested Mutual Funds
          </div>
          <div className="font-display text-2xl font-bold font-mono-tabular text-[var(--accent-tertiary)] mt-1">
            {formatINR(totals.investmentCorpus)}
          </div>
          <div className="text-[11px] text-[var(--accent-tertiary)] mt-1">
            Active SIP compounding
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)]">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Monthly Wealth Velocity
          </div>
          <div className="font-display text-2xl font-bold font-mono-tabular text-[var(--accent-primary)] mt-1">
            {formatINR(totals.monthlyCommitment)}
          </div>
          <div className="text-[11px] text-[var(--text-muted)] mt-1 tabular-nums">
            {activeMonth.salary > 0
              ? `${((totals.monthlyCommitment / activeMonth.salary) * 100).toFixed(1)}% of monthly salary`
              : ''}
          </div>
        </div>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAddGoalSubmit}
          className="p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
        >
          <input
            type="text"
            required
            placeholder="Goal / Fund Name"
            value={goalName}
            onChange={(e) => setGoalName(e.target.value)}
            className="h-10 px-3 rounded-xl bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] outline-none"
          />
          <select
            value={goalKind}
            onChange={(e) => setGoalKind(e.target.value as 'savings' | 'investment')}
            className="h-10 px-3 rounded-xl bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] outline-none"
          >
            <option value="savings">Savings Reserve</option>
            <option value="investment">Investment SIP</option>
          </select>
          <input
            type="number"
            required
            min="1000"
            placeholder="Target Corpus (₹)"
            value={goalTarget}
            onChange={(e) => setGoalTarget(e.target.value)}
            className="h-10 px-3 rounded-xl bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] text-xs font-mono-tabular text-[var(--text-primary)] outline-none"
          />
          <input
            type="number"
            min="100"
            placeholder="Monthly SIP (₹)"
            value={goalMonthly}
            onChange={(e) => setGoalMonthly(e.target.value)}
            className="h-10 px-3 rounded-xl bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] text-xs font-mono-tabular text-[var(--text-primary)] outline-none"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 h-10 rounded-xl bg-[var(--accent-tertiary)] text-[var(--text-on-tertiary)] text-xs font-bold cursor-pointer"
            >
              Create
            </button>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="h-10 px-3 rounded-xl bg-[var(--bg-surface-high)] text-xs text-[var(--text-secondary)] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Goals Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {goals.map((goal) => {
          const pct =
            goal.targetAmount > 0
              ? Math.min(100, (goal.currentAmount / goal.targetAmount) * 100)
              : 0;
          const isInvestment = goal.kind === 'investment';

          return (
            <div
              key={goal.id}
              className="p-5 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] shadow-[var(--shadow-card)] flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      isInvestment
                        ? 'bg-[var(--accent-tertiary-container)] text-[var(--accent-tertiary)]'
                        : 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                    }`}
                  >
                    {isInvestment ? <TrendingUp className="w-5 h-5" /> : <Shield className="w-5 h-5" />}
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                      {goal.name}
                    </h3>
                    <span className="text-[11px] text-[var(--text-muted)]">{goal.institution}</span>
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-[var(--text-muted)] capitalize">
                  {goal.kind}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between">
                  <span className="font-display text-xl font-bold font-mono-tabular text-[var(--text-primary)]">
                    {formatINR(goal.currentAmount)}
                  </span>
                  <span className="text-xs font-mono-tabular text-[var(--text-muted)]">
                    of {formatINR(goal.targetAmount)}
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[var(--bg-surface-high)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: isInvestment ? 'var(--accent-tertiary)' : 'var(--accent-primary)',
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                  <span className="tabular-nums">{pct.toFixed(1)}% funded</span>
                  <span className="tabular-nums">
                    Monthly: {formatINR(goal.monthlyContribution)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onContributeGoal(goal.id, goal.monthlyContribution)}
                className="w-full h-9 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:bg-[var(--bg-surface-high)] text-xs font-semibold text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                + Record {formatINR(goal.monthlyContribution)} Contribution
              </button>
            </div>
          );
        })}
      </div>

      {/* SIP Compounding Calculator */}
      <div className="p-6 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] shadow-[var(--shadow-card)] space-y-5">
        <div className="flex items-center gap-2.5">
          <Calculator className="w-5 h-5 text-[var(--accent-tertiary)]" />
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              SIP Wealth Projection Calculator
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Estimate long-term corpus growth for your monthly Mutual Fund SIP contributions
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase text-[var(--text-muted)]">
                Monthly SIP (₹)
              </label>
              <input
                type="number"
                min="500"
                step="500"
                value={sipMonthly}
                onChange={(e) => setSipMonthly(Math.max(0, Number(e.target.value)))}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] text-sm font-mono-tabular font-bold text-[var(--text-primary)] outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase text-[var(--text-muted)]">
                Horizon (Years)
              </label>
              <input
                type="number"
                min="1"
                max="30"
                value={sipYears}
                onChange={(e) => setSipYears(Math.max(1, Math.min(30, Number(e.target.value))))}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] text-sm font-mono-tabular font-bold text-[var(--text-primary)] outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase text-[var(--text-muted)]">
                Expected CAGR (%)
              </label>
              <input
                type="number"
                min="1"
                max="30"
                step="0.5"
                value={sipReturn}
                onChange={(e) => setSipReturn(Math.max(1, Math.min(30, Number(e.target.value))))}
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] text-sm font-mono-tabular font-bold text-[var(--text-primary)] outline-none"
              />
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-3 gap-3 p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            <div>
              <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Invested</div>
              <div className="text-sm font-mono-tabular font-bold text-[var(--text-primary)] mt-1">
                {formatINR(sipProjection.invested)}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Est. Gains</div>
              <div className="text-sm font-mono-tabular font-bold text-[var(--accent-primary)] mt-1">
                +{formatINR(sipProjection.gains)}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">Projected Value</div>
              <div className="text-sm font-mono-tabular font-extrabold text-[var(--accent-tertiary)] mt-1">
                {formatINR(sipProjection.futureValue)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

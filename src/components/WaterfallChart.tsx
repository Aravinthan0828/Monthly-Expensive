import React from 'react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { formatCompactINR, formatINR } from '../utils/format';

interface WaterfallChartProps {
  salary: number;
  expenses: number;
}

export const WaterfallChart: React.FC<WaterfallChartProps> = ({ salary, expenses }) => {
  const surplus = salary - expenses;
  const isOver = surplus < 0;
  const maxVal = Math.max(salary, expenses, 1000) * 1.12;

  const chartBottomY = 156;
  const chartTopY = 22;
  const usableHeight = chartBottomY - chartTopY;

  const scaleHeight = (val: number) => Math.max(8, Math.round((Math.abs(val) / maxVal) * usableHeight));

  const salaryH = scaleHeight(salary);
  const salaryY = chartBottomY - salaryH;

  const expenseH = scaleHeight(expenses);
  const expenseY = chartBottomY - expenseH;

  const surplusH = scaleHeight(Math.max(surplus, 0));
  const surplusY = chartBottomY - surplusH;

  const commitmentPct = salary > 0 ? ((expenses / salary) * 100).toFixed(1) : '0.0';
  const retainedPct = salary > 0 ? ((surplus / salary) * 100).toFixed(1) : '0.0';

  const tickTop = Math.round(maxVal * 0.9);
  const tickMid = Math.round(maxVal * 0.55);
  const tickLow = Math.round(maxVal * 0.2);

  return (
    <div className="bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] p-6 rounded-2xl shadow-[var(--shadow-card)] flex flex-col justify-between gap-4 min-h-[380px]">
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
            Surplus Liquidity
          </span>
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)] tracking-tight mt-0.5">
            Waterfall Velocity
          </h2>
        </div>
        <span
          className={`text-xs font-bold tabular-nums whitespace-nowrap ${
            isOver ? 'text-[var(--accent-error)]' : 'text-[var(--accent-tertiary)]'
          }`}
        >
          {isOver ? `${retainedPct}% Deficit` : `+${retainedPct}% Retained`}
        </span>
      </div>

      {/* SVG Visualization */}
      <div className="relative w-full h-56 flex flex-col justify-end pt-4">
        <svg className="w-full h-full overflow-visible" viewBox="0 0 320 182" aria-label="Salary vs expenses waterfall chart">
          <defs>
            <linearGradient id="grad-salary" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#c1c1ff" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#4040a7" stopOpacity="0.55" />
            </linearGradient>
            <linearGradient id="grad-expense" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#ffb4ab" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#93000a" stopOpacity="0.45" />
            </linearGradient>
            <linearGradient id="grad-surplus" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#57feaf" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#005a37" stopOpacity="0.65" />
            </linearGradient>
          </defs>

          {/* Grid Guidelines */}
          <line stroke="var(--border-strong)" strokeDasharray="3 3" x1="28" x2="310" y1="24" y2="24" />
          <text fill="var(--text-muted)" fontSize="8.5" x="2" y="27">
            {formatCompactINR(tickTop).replace('₹', '')}
          </text>

          <line stroke="var(--border-strong)" strokeDasharray="3 3" x1="28" x2="310" y1="74" y2="74" />
          <text fill="var(--text-muted)" fontSize="8.5" x="2" y="77">
            {formatCompactINR(tickMid).replace('₹', '')}
          </text>

          <line stroke="var(--border-strong)" strokeDasharray="3 3" x1="28" x2="310" y1="124" y2="124" />
          <text fill="var(--text-muted)" fontSize="8.5" x="2" y="127">
            {formatCompactINR(tickLow).replace('₹', '')}
          </text>

          {/* Baseline */}
          <line stroke="var(--border-strong)" x1="28" x2="310" y1={chartBottomY} y2={chartBottomY} />

          {/* Salary Limit Threshold */}
          <line
            stroke="#c1c1ff"
            strokeDasharray="4 2"
            strokeWidth="1.25"
            x1="28"
            x2="310"
            y1={salaryY}
            y2={salaryY}
          />
          <rect fill="var(--bg-surface)" height="16" rx="4" width="110" x="196" y={Math.max(4, salaryY - 8)} />
          <text
            fill="var(--accent-primary)"
            fontSize="8"
            fontWeight="700"
            x="202"
            y={Math.max(15, salaryY + 3)}
          >
            CAP {formatINR(salary)} CEILING
          </text>

          {/* Bar 1: Salary */}
          <rect fill="url(#grad-salary)" height={salaryH} rx="5" width="46" x="52" y={salaryY} />
          <text
            fill="var(--text-primary)"
            fontSize="9.5"
            fontWeight="700"
            textAnchor="middle"
            x="75"
            y={Math.max(12, salaryY - 6)}
          >
            {formatCompactINR(salary)}
          </text>
          <text fill="var(--text-muted)" fontSize="9" textAnchor="middle" x="75" y="172">
            Salary
          </text>

          {/* Bar 2: Expenses */}
          <rect fill="url(#grad-expense)" height={expenseH} rx="5" width="46" x="137" y={expenseY} />
          <text
            fill="var(--accent-error)"
            fontSize="9.5"
            fontWeight="700"
            textAnchor="middle"
            x="160"
            y={Math.max(12, expenseY - 6)}
          >
            -{formatCompactINR(expenses)}
          </text>
          <text fill="var(--text-muted)" fontSize="9" textAnchor="middle" x="160" y="172">
            Expenses
          </text>

          {/* Bar 3: Buffer */}
          <rect
            fill={isOver ? 'url(#grad-expense)' : 'url(#grad-surplus)'}
            height={isOver ? scaleHeight(Math.abs(surplus)) : surplusH}
            rx="4"
            width="46"
            x="222"
            y={isOver ? chartBottomY - scaleHeight(Math.abs(surplus)) : surplusY}
          />
          <text
            fill={isOver ? 'var(--accent-error)' : 'var(--accent-tertiary)'}
            fontSize="9.5"
            fontWeight="700"
            textAnchor="middle"
            x="245"
            y={
              (isOver ? chartBottomY - scaleHeight(Math.abs(surplus)) : surplusY) - 6
            }
          >
            {isOver ? `-${formatINR(Math.abs(surplus))}` : `+${formatINR(surplus)}`}
          </text>
          <text
            fill={isOver ? 'var(--accent-error)' : 'var(--accent-tertiary)'}
            fontSize="9"
            fontWeight="600"
            textAnchor="middle"
            x="245"
            y="172"
          >
            {isOver ? 'Deficit' : 'Buffer'}
          </text>
        </svg>
      </div>

      <div className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {isOver ? (
            <AlertTriangle className="w-[18px] h-[18px] text-[var(--accent-error)] shrink-0" />
          ) : (
            <CheckCircle2 className="w-[18px] h-[18px] text-[var(--accent-tertiary)] shrink-0" />
          )}
          <span className="text-xs text-[var(--text-primary)] truncate">
            {isOver ? 'Over Monthly Ceiling' : 'Within Safe Variance'} (
            <span className={isOver ? 'text-[var(--accent-error)] font-semibold' : 'text-[var(--accent-tertiary)] font-semibold'}>
              {commitmentPct}% commitment
            </span>
            )
          </span>
        </div>
        <span className="text-xs font-mono-tabular text-[var(--text-muted)] shrink-0">
          {isOver ? `${formatINR(Math.abs(surplus))} Over` : `${formatINR(surplus)} Unencumbered`}
        </span>
      </div>
    </div>
  );
};

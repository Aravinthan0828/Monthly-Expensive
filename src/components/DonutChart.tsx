import React, { useState, useMemo } from 'react';
import { formatINR } from '../utils/format';

export interface DonutSlice {
  category: string;
  label: string;
  amount: number;
  color: string;
  note?: string;
}

interface DonutChartProps {
  slices: DonutSlice[];
  salary: number;
  totalAllocated: number;
  mode: 'actual' | 'budget';
  onChangeMode: (mode: 'actual' | 'budget') => void;
}

export const DonutChart: React.FC<DonutChartProps> = ({
  slices,
  salary,
  totalAllocated,
  mode,
  onChangeMode,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const nonZeroSlices = useMemo(
    () => slices.filter((s) => s.amount > 0).sort((a, b) => b.amount - a.amount),
    [slices]
  );

  const total = useMemo(
    () => nonZeroSlices.reduce((sum, s) => sum + s.amount, 0),
    [nonZeroSlices]
  );

  const radius = 38;
  const circumference = 2 * Math.PI * radius;

  const computedSegments = useMemo(() => {
    let offset = 0;
    return nonZeroSlices.map((slice) => {
      const ratio = total > 0 ? slice.amount / total : 0;
      const dashLength = ratio * circumference;
      const segment = {
        ...slice,
        pct: total > 0 ? (ratio * 100).toFixed(1) : '0.0',
        dashArray: `${dashLength.toFixed(2)} ${circumference.toFixed(2)}`,
        dashOffset: -offset,
      };
      offset += dashLength;
      return segment;
    });
  }, [nonZeroSlices, total, circumference]);

  const activeSlice = useMemo(() => {
    if (selectedCategory) {
      const found = computedSegments.find((s) => s.category === selectedCategory);
      if (found) return found;
    }
    return computedSegments[0] || null;
  }, [computedSegments, selectedCategory]);

  const allocationPct = salary > 0 ? ((total / salary) * 100).toFixed(1) : '0.0';

  return (
    <div className="bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] p-6 rounded-2xl shadow-[var(--shadow-card)] flex flex-col gap-5 relative">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
            Outflow Topology
          </span>
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)] tracking-tight mt-0.5">
            Monthly Allocation Architecture
          </h2>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => onChangeMode('actual')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'actual'
                  ? 'bg-[var(--accent-primary-container)] text-[var(--text-on-primary-container)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Actual Spend
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('budget')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'budget'
                  ? 'bg-[var(--accent-primary-container)] text-[var(--text-on-primary-container)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Budget Plan
            </button>
          </div>
          <div className="text-xs font-medium text-[var(--text-muted)] tabular-nums whitespace-nowrap">
            Total:{' '}
            <span className="font-mono-tabular font-bold text-[var(--accent-tertiary)]">
              {formatINR(total || totalAllocated)} ({allocationPct}%)
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        {/* Donut SVG */}
        <div className="md:col-span-5 flex flex-col items-center justify-center relative">
          <div className="relative w-52 h-52 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100" aria-label="Monthly allocation donut chart">
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="transparent"
                stroke="var(--bg-surface-high)"
                strokeWidth="12"
              />
              {computedSegments.map((seg) => {
                const isSelected = activeSlice?.category === seg.category;
                return (
                  <circle
                    key={seg.category}
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="transparent"
                    stroke={seg.color}
                    strokeWidth={isSelected ? '15.5' : '12.5'}
                    strokeDasharray={seg.dashArray}
                    strokeDashoffset={seg.dashOffset}
                    onMouseEnter={() => setSelectedCategory(seg.category)}
                    onClick={() => setSelectedCategory(seg.category)}
                    className="cursor-pointer transition-all duration-200"
                    style={{
                      opacity: selectedCategory && !isSelected ? 0.5 : 1,
                    }}
                  />
                );
              })}
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-6">
              <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider truncate max-w-[115px]">
                {activeSlice ? (selectedCategory ? activeSlice.label : 'Top Outlay') : 'No Data'}
              </span>
              <span className="font-display text-xl font-bold text-[var(--text-primary)] font-mono-tabular mt-0.5">
                {activeSlice ? formatINR(activeSlice.amount) : '₹0'}
              </span>
              <span className="text-[11px] font-semibold text-[var(--accent-primary)] truncate max-w-[115px]">
                {activeSlice ? `${activeSlice.label} (${activeSlice.pct}%)` : 'Log an entry'}
              </span>
            </div>
          </div>
          <span className="text-[11px] text-[var(--text-muted)] mt-2 text-center">
            Hover or click segments to isolate slice
          </span>
        </div>

        {/* Category Legend Grid */}
        <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-2">
          {slices.slice(0, 9).map((slice) => {
            const matched = computedSegments.find((s) => s.category === slice.category);
            const pct = matched ? matched.pct : '0.0';
            const isSelected = activeSlice?.category === slice.category;
            return (
              <button
                key={slice.category}
                type="button"
                onClick={() => setSelectedCategory(slice.category)}
                onMouseEnter={() => setSelectedCategory(slice.category)}
                className={`p-2.5 rounded-xl text-left transition-all cursor-pointer border ${
                  isSelected
                    ? 'bg-[var(--bg-surface)] border-[var(--accent-primary)]'
                    : 'bg-[var(--bg-surface)]/60 border-[var(--border-subtle)] hover:bg-[var(--bg-surface)]'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: slice.color }}
                  />
                  <span className="text-[11px] font-semibold text-[var(--text-primary)] truncate">
                    {slice.label}
                  </span>
                </div>
                <div className="text-xs font-mono-tabular font-bold text-[var(--text-primary)] mt-1">
                  {formatINR(slice.amount)}
                </div>
                <div className="text-[11px] text-[var(--text-muted)] tabular-nums">
                  {pct}%{slice.note ? ` · ${slice.note}` : ''}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

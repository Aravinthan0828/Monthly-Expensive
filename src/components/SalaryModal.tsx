import React, { useEffect, useState } from 'react';
import { X, Landmark, Plus } from 'lucide-react';
import { MonthCycle } from '../types/finance';
import { formatMonthCycleFromKey, getCurrentMonthInfo } from '../utils/format';

interface SalaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeMonth: MonthCycle;
  months: MonthCycle[];
  onSaveMonthSalary: (monthKey: string, salary: number, label?: string, shortLabel?: string) => void;
}

export const SalaryModal: React.FC<SalaryModalProps> = ({
  isOpen,
  onClose,
  activeMonth,
  months,
  onSaveMonthSalary,
}) => {
  const current = getCurrentMonthInfo();
  const [mode, setMode] = useState<'current' | 'new'>('current');
  const [salary, setSalary] = useState(String(activeMonth.salary));
  const [newMonthKey, setNewMonthKey] = useState(current.key);

  useEffect(() => {
    if (isOpen) {
      setMode('current');
      setSalary(String(activeMonth.salary));
      setNewMonthKey(current.key);
    }
  }, [isOpen, activeMonth.salary, current.key]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(salary);
    if (Number.isNaN(numeric) || numeric < 0) return;

    if (mode === 'current') {
      onSaveMonthSalary(activeMonth.key, numeric);
    } else {
      const cycle = formatMonthCycleFromKey(newMonthKey, numeric);
      onSaveMonthSalary(cycle.key, numeric, cycle.label, cycle.shortLabel);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div
        className="w-full max-w-md rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-6 shadow-2xl space-y-5"
        role="dialog"
        aria-modal="true"
        aria-labelledby="salary-modal-title"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Landmark className="w-5 h-5 text-[var(--accent-tertiary)]" />
            <h3 id="salary-modal-title" className="font-display text-lg font-bold text-[var(--text-primary)]">
              Monthly Salary Setup
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close salary modal"
            className="w-8 h-8 rounded-full bg-[var(--bg-surface-high)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex gap-1 p-1 rounded-xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => {
              setMode('current');
              setSalary(String(activeMonth.salary));
            }}
            className={`flex-1 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              mode === 'current'
                ? 'bg-[var(--accent-primary-container)] text-[var(--text-on-primary-container)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Update {activeMonth.shortLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('new');
              setSalary('');
            }}
            className={`flex-1 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors flex items-center justify-center gap-1 ${
              mode === 'new'
                ? 'bg-[var(--accent-primary-container)] text-[var(--text-on-primary-container)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Month Salary</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'new' && (
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Select Month (Starting From This Month)
              </label>
              <input
                type="month"
                min={current.key}
                required
                value={newMonthKey}
                onChange={(e) => setNewMonthKey(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] text-sm font-mono-tabular text-[var(--text-primary)] outline-none"
              />
              {months.some((m) => m.key === newMonthKey) && (
                <p className="text-[11px] text-[var(--accent-primary)]">
                  This month already exists — submitting will update its salary.
                </p>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Monthly Salary Amount (INR)
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-3.5 font-display font-bold text-[var(--text-muted)]">₹</span>
              <input
                type="number"
                min="0"
                step="any"
                required
                autoFocus
                value={salary}
                onChange={(e) => setSalary(e.target.value)}
                placeholder="Enter monthly salary e.g. 33900"
                className="w-full h-11 pl-8 pr-3 rounded-xl bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] focus:border-[var(--accent-tertiary)] text-sm font-mono-tabular font-bold text-[var(--text-primary)] outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl bg-[var(--bg-surface-high)] text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 px-5 rounded-xl bg-[var(--accent-tertiary)] text-[var(--text-on-tertiary)] text-xs font-bold cursor-pointer"
            >
              {mode === 'current' ? 'Save Salary' : 'Add Month & Salary'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

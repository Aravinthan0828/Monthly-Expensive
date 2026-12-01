import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  HandCoins,
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Trash2,
  Plus,
} from 'lucide-react';
import { BorrowLendEntry, MonthCycle } from '../types/finance';
import { formatDisplayDate, formatINR, getMonthDateBounds } from '../utils/format';

interface BorrowLendViewProps {
  activeMonth: MonthCycle;
  entries: BorrowLendEntry[];
  onAddEntry: (entry: Omit<BorrowLendEntry, 'id' | 'settled'>) => void;
  onToggleSettled: (id: string) => void;
  onDeleteEntry: (id: string) => void;
}

export const BorrowLendView: React.FC<BorrowLendViewProps> = ({
  activeMonth,
  entries,
  onAddEntry,
  onToggleSettled,
  onDeleteEntry,
}) => {
  const dateBounds = useMemo(() => getMonthDateBounds(activeMonth.key), [activeMonth.key]);

  const [direction, setDirection] = useState<'lent' | 'borrowed'>('lent');
  const [personName, setPersonName] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(dateBounds.defaultDate);
  const [note, setNote] = useState('');
  const [filter, setFilter] = useState<'all' | 'lent' | 'borrowed' | 'open' | 'settled'>('all');

  const summary = useMemo(() => {
    const openLent = entries
      .filter((e) => e.direction === 'lent' && !e.settled)
      .reduce((s, e) => s + e.amount, 0);
    const openBorrowed = entries
      .filter((e) => e.direction === 'borrowed' && !e.settled)
      .reduce((s, e) => s + e.amount, 0);
    const netPosition = openLent - openBorrowed;
    return { openLent, openBorrowed, netPosition };
  }, [entries]);

  const filteredEntries = useMemo(() => {
    return entries
      .filter((e) => {
        if (filter === 'lent') return e.direction === 'lent';
        if (filter === 'borrowed') return e.direction === 'borrowed';
        if (filter === 'open') return !e.settled;
        if (filter === 'settled') return e.settled;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [entries, filter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!personName.trim() || !numeric || numeric <= 0) return;

    onAddEntry({
      monthKey: date.slice(0, 7) || activeMonth.key,
      direction,
      personName: personName.trim(),
      amount: numeric,
      date,
      note: note.trim() || (direction === 'lent' ? 'Given to friend/contact' : 'Borrowed amount'),
    });

    setPersonName('');
    setAmount('');
    setNote('');
  };

  return (
    <div className="w-full px-4 sm:px-6 py-5 space-y-6 max-w-[1400px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold text-[var(--accent-tertiary)] uppercase tracking-wider">
            {activeMonth.label} · Personal IOUs
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight mt-0.5">
            Borrow &amp; Give (Lending Tracker)
          </h1>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] shadow-[var(--shadow-card)] flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Given to Someone (To Receive)
            </div>
            <div className="font-display text-2xl font-bold font-mono-tabular text-[var(--accent-tertiary)] mt-1">
              {formatINR(summary.openLent)}
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-1">
              Pending returns from others
            </div>
          </div>
          <ArrowUpRight className="w-6 h-6 text-[var(--accent-tertiary)]" />
        </div>

        <div className="p-5 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] shadow-[var(--shadow-card)] flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Borrowed (To Repay)
            </div>
            <div className="font-display text-2xl font-bold font-mono-tabular text-[var(--accent-error)] mt-1">
              {formatINR(summary.openBorrowed)}
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-1">
              Open borrowed dues
            </div>
          </div>
          <ArrowDownLeft className="w-6 h-6 text-[var(--accent-error)]" />
        </div>

        <div className="p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-[var(--shadow-card)] flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Net IOU Position
            </div>
            <div
              className={`font-display text-2xl font-bold font-mono-tabular mt-1 ${
                summary.netPosition >= 0 ? 'text-[var(--accent-tertiary)]' : 'text-[var(--accent-error)]'
              }`}
            >
              {summary.netPosition >= 0 ? `+${formatINR(summary.netPosition)}` : formatINR(summary.netPosition)}
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-1">
              {summary.netPosition >= 0 ? 'Net receivable' : 'Net payable'}
            </div>
          </div>
          <HandCoins className="w-6 h-6 text-[var(--accent-primary)]" />
        </div>
      </div>

      {/* Add Borrow / Give Form */}
      <form
        onSubmit={handleSubmit}
        className="p-5 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] shadow-[var(--shadow-card)] space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            Record Borrow or Given Money
          </h2>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setDirection('lent')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                direction === 'lent'
                  ? 'bg-[var(--accent-tertiary)] text-[var(--text-on-tertiary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Give Someone (Lent)
            </button>
            <button
              type="button"
              onClick={() => setDirection('borrowed')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                direction === 'borrowed'
                  ? 'bg-[var(--accent-error)] text-white dark:text-[#690005]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Borrow (Taken)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="text"
            required
            value={personName}
            onChange={(e) => setPersonName(e.target.value)}
            placeholder="Person Name (e.g. Karthik)"
            className="h-11 px-3 rounded-xl bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] text-xs text-[var(--text-primary)] outline-none"
          />
          <div className="relative flex items-center">
            <span className="absolute left-3 text-xs font-bold text-[var(--text-muted)]">₹</span>
            <input
              type="number"
              required
              min="1"
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Amount (INR)"
              className="w-full h-11 pl-7 pr-3 rounded-xl bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] text-xs font-mono-tabular text-[var(--text-primary)] outline-none"
            />
          </div>
          <input
            type="date"
            required
            min={dateBounds.min}
            max={dateBounds.max}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="h-11 px-3 rounded-xl bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] text-xs font-mono-tabular text-[var(--text-primary)] outline-none"
          />
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Reason / Note (optional)"
            className="h-11 px-3 rounded-xl bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] text-xs text-[var(--text-primary)] outline-none"
          />
          <button
            type="submit"
            className="h-11 px-4 rounded-xl bg-[var(--accent-primary-container)] text-[var(--text-on-primary-container)] text-xs font-bold flex items-center justify-center gap-1.5 hover:opacity-90 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{direction === 'lent' ? 'Add Given' : 'Add Borrowed'}</span>
          </button>
        </div>
      </form>

      {/* Filter & List */}
      <div className="p-5 rounded-2xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] shadow-[var(--shadow-card)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
            Records ({filteredEntries.length})
          </h3>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'lent', label: 'Given' },
                { id: 'borrowed', label: 'Borrowed' },
                { id: 'open', label: 'Pending' },
                { id: 'settled', label: 'Settled' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  filter === t.id
                    ? 'bg-[var(--accent-primary-container)] text-[var(--text-on-primary-container)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {filteredEntries.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-[var(--border-strong)] rounded-xl text-xs text-[var(--text-muted)]">
            No borrow or give entries recorded yet. Use the form above to track money given or borrowed.
          </div>
        ) : (
          <div className="space-y-2.5">
            <AnimatePresence initial={false}>
              {filteredEntries.map((entry) => {
                const isLent = entry.direction === 'lent';
                return (
                  <motion.div
                    key={entry.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.2 }}
                    className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      entry.settled
                        ? 'bg-[var(--bg-surface)]/40 border-[var(--border-subtle)] opacity-75'
                        : 'bg-[var(--bg-surface)] border-[var(--border-subtle)]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => onToggleSettled(entry.id)}
                        title={entry.settled ? 'Mark unsettled' : 'Mark settled / returned'}
                        className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                          entry.settled
                            ? 'bg-[var(--accent-tertiary)] border-[var(--accent-tertiary)] text-[var(--text-on-tertiary)]'
                            : 'border-[var(--border-strong)] hover:border-[var(--accent-tertiary)]'
                        }`}
                      >
                        {entry.settled && <Check className="w-4 h-4" />}
                      </button>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-sm font-bold truncate ${
                              entry.settled ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {entry.personName}
                          </span>
                          <span
                            className={`text-[11px] font-semibold ${
                              isLent ? 'text-[var(--accent-tertiary)]' : 'text-[var(--accent-error)]'
                            }`}
                          >
                            {isLent ? 'Given' : 'Borrowed'}
                          </span>
                        </div>
                        <div className="text-xs text-[var(--text-muted)] truncate">
                          {formatDisplayDate(entry.date)} · {entry.note}
                          {entry.settled && entry.settledDate ? ` · Settled ${formatDisplayDate(entry.settledDate)}` : ''}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <span
                        className={`text-sm font-mono-tabular font-bold ${
                          entry.settled
                            ? 'text-[var(--text-muted)]'
                            : isLent
                            ? 'text-[var(--accent-tertiary)]'
                            : 'text-[var(--accent-error)]'
                        }`}
                      >
                        {isLent ? '+' : '-'}
                        {formatINR(entry.amount, 2)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry.id)}
                        aria-label={`Delete ${entry.personName}`}
                        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-error)] hover:bg-[var(--accent-error-container)] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
};

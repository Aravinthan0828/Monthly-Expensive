import React, { useState, useEffect, useMemo } from 'react';
import { X, PlusCircle, Save } from 'lucide-react';
import { CategoryBudget, CategoryKey, Transaction } from '../types/finance';
import { formatINR, getMonthDateBounds } from '../utils/format';

interface ExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeMonthKey: string;
  budgets: CategoryBudget[];
  transactions: Transaction[];
  editingTransaction: Transaction | null;
  defaultDate?: string;
  defaultCategory?: CategoryKey;
  onSubmit: (data: Omit<Transaction, 'id'>, existingId?: string) => void;
}

const CATEGORIES: { value: CategoryKey; label: string }[] = [
  { value: 'Food & Fridge', label: 'Food & Fridge' },
  { value: 'Travel', label: 'Travel / Transit' },
  { value: 'Home', label: 'Home Allocation' },
  { value: 'House Rent', label: 'House Rent' },
  { value: 'HDFC Loan', label: 'HDFC Loan EMI' },
  { value: 'Canara Loan', label: 'Canara Bank Loan' },
  { value: 'SBI Loan', label: 'SBI Loan EMI' },
  { value: 'Mutual Fund', label: 'Mutual Fund SIP' },
  { value: 'Sabarimala', label: 'Sabarimala Savings' },
  { value: 'Miscellaneous', label: 'Miscellaneous' },
];

const PAYMENT_METHODS = [
  'UPI (GPay / PhonePe)',
  'Bank Auto-Debit',
  'Net Banking / NEFT',
  'Credit Card',
  'Cash Reserve',
];

export const ExpenseModal: React.FC<ExpenseModalProps> = ({
  isOpen,
  onClose,
  activeMonthKey,
  budgets,
  transactions,
  editingTransaction,
  defaultDate,
  defaultCategory,
  onSubmit,
}) => {
  const dateBounds = useMemo(() => getMonthDateBounds(activeMonthKey), [activeMonthKey]);

  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<CategoryKey>('Food & Fridge');
  const [date, setDate] = useState(defaultDate || dateBounds.defaultDate);
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [type, setType] = useState<'debit' | 'credit'>('debit');

  useEffect(() => {
    if (editingTransaction) {
      setAmount(String(editingTransaction.amount));
      setCategory(editingTransaction.category);
      setDate(editingTransaction.date);
      setPaymentMethod(editingTransaction.paymentMethod);
      setTitle(editingTransaction.title);
      setSubtitle(editingTransaction.subtitle);
      setType(editingTransaction.type);
    } else {
      setAmount('');
      setCategory(defaultCategory || 'Food & Fridge');
      setDate(defaultDate || dateBounds.defaultDate);
      setPaymentMethod(PAYMENT_METHODS[0]);
      setTitle('');
      setSubtitle('');
      setType('debit');
    }
  }, [editingTransaction, activeMonthKey, defaultDate, defaultCategory, dateBounds.defaultDate, isOpen]);

  const categoryPreview = useMemo(() => {
    const cap = budgets.find((b) => b.category === category)?.allocated || 0;
    const existingSpent = transactions
      .filter(
        (t) =>
          t.monthKey === activeMonthKey &&
          t.category === category &&
          t.type === 'debit' &&
          t.id !== editingTransaction?.id
      )
      .reduce((s, t) => s + t.amount, 0);
    const currentRemaining = cap - existingSpent;
    const entryVal = Number(amount) || 0;
    const afterRemaining = type === 'debit' ? currentRemaining - entryVal : currentRemaining + entryVal;
    return { cap, existingSpent, currentRemaining, entryVal, afterRemaining };
  }, [budgets, transactions, activeMonthKey, category, amount, type, editingTransaction]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) return;

    const derivedMonthKey = date.slice(0, 7) || activeMonthKey;
    onSubmit(
      {
        monthKey: derivedMonthKey,
        title: title.trim() || `${category} Expense`,
        subtitle: subtitle.trim() || paymentMethod,
        category,
        amount: numericAmount,
        date,
        paymentMethod,
        type,
      },
      editingTransaction?.id
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div
        className="w-full max-w-2xl rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-6 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="expense-modal-title"
      >
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <PlusCircle className="w-5 h-5 text-[var(--accent-primary)]" />
            <h3 id="expense-modal-title" className="font-display text-lg font-bold text-[var(--text-primary)]">
              {editingTransaction ? 'Edit Ledger Transaction' : 'Log Today’s Expense'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full bg-[var(--bg-surface-high)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Amount Spent (INR)
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-3.5 font-display font-bold text-[var(--text-muted)]">₹</span>
                <input
                  type="number"
                  min="1"
                  step="any"
                  required
                  autoFocus
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="e.g. 50"
                  className="w-full h-11 bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] text-[var(--text-primary)] pl-8 pr-3 rounded-xl outline-none text-sm font-mono-tabular"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Category Bucket
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CategoryKey)}
                className="w-full h-11 bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] text-[var(--text-primary)] px-3 rounded-xl outline-none text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Posting Date (This Month)
              </label>
              <input
                type="date"
                required
                min={dateBounds.min}
                max={dateBounds.max}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-11 bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] text-[var(--text-primary)] px-3 rounded-xl outline-none text-sm font-mono-tabular"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Payment Channel
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full h-11 bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] text-[var(--text-primary)] px-3 rounded-xl outline-none text-sm"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Item / Merchant
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Lunch / Milk / Metro"
                className="w-full h-11 bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] text-[var(--text-primary)] px-3 rounded-xl outline-none text-sm"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Type & Notes
              </label>
              <div className="flex gap-2">
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as 'debit' | 'credit')}
                  className="h-11 bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] text-[var(--text-primary)] px-2.5 rounded-xl outline-none text-xs font-semibold shrink-0"
                >
                  <option value="debit">Spent (-)</option>
                  <option value="credit">Refund (+)</option>
                </select>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Optional note"
                  className="w-full h-11 bg-[var(--bg-surface-lowest)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] text-[var(--text-primary)] px-3 rounded-xl outline-none text-sm"
                />
              </div>
            </div>
          </div>

          {/* Live Category Remaining Allowance Preview */}
          {categoryPreview.cap > 0 && (
            <div className="p-3 rounded-xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[var(--text-secondary)]">
                <strong>{category}</strong> Budget:{' '}
                <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                  {formatINR(categoryPreview.cap)}
                </span>
              </span>
              <span className="font-mono-tabular">
                Remaining:{' '}
                <span className="text-[var(--text-muted)]">{formatINR(categoryPreview.currentRemaining)}</span>
                {categoryPreview.entryVal > 0 && (
                  <>
                    {' '}
                    &rarr;{' '}
                    <strong
                      className={
                        categoryPreview.afterRemaining < 0
                          ? 'text-[var(--accent-error)]'
                          : 'text-[var(--accent-tertiary)]'
                      }
                    >
                      {formatINR(categoryPreview.afterRemaining)}
                    </strong>
                  </>
                )}
              </span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl bg-[var(--bg-surface-high)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 px-5 rounded-xl bg-[var(--accent-tertiary)] text-[var(--text-on-tertiary)] text-xs font-bold flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{editingTransaction ? 'Save Changes' : 'Update Today’s Spend'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

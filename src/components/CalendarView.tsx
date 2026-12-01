import React, { useMemo, useState, useEffect } from 'react';
import { PlusCircle, CalendarDays, CreditCard } from 'lucide-react';
import { LoanEMI, MonthCycle, Transaction } from '../types/finance';
import { formatCompactINR, formatDisplayDate, formatINR, getCurrentMonthInfo } from '../utils/format';

interface CalendarViewProps {
  activeMonth: MonthCycle;
  transactions: Transaction[];
  loans: LoanEMI[];
  onAddExpenseOnDate: (isoDate: string) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const CalendarView: React.FC<CalendarViewProps> = ({
  activeMonth,
  transactions,
  loans,
  onAddExpenseOnDate,
}) => {
  const currentInfo = getCurrentMonthInfo();
  const [yearStr, monthStr] = activeMonth.key.split('-');
  const year = Number(yearStr);
  const monthIndex = Number(monthStr) - 1;

  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const firstWeekday = new Date(year, monthIndex, 1).getDay();

  const initialDay = activeMonth.key === currentInfo.key ? new Date().getDate() : 1;
  const [selectedDay, setSelectedDay] = useState<number>(initialDay);

  useEffect(() => {
    setSelectedDay(activeMonth.key === currentInfo.key ? new Date().getDate() : 1);
  }, [activeMonth.key, currentInfo.key]);

  const monthTransactions = useMemo(
    () => transactions.filter((t) => t.monthKey === activeMonth.key),
    [transactions, activeMonth.key]
  );

  const txByDay = useMemo(() => {
    const map = new Map<number, Transaction[]>();
    for (const tx of monthTransactions) {
      const day = Number(tx.date.split('-')[2]);
      if (!Number.isNaN(day)) {
        const list = map.get(day) || [];
        list.push(tx);
        map.set(day, list);
      }
    }
    return map;
  }, [monthTransactions]);

  const loansByDay = useMemo(() => {
    const map = new Map<number, LoanEMI[]>();
    for (const loan of loans) {
      const day = Math.min(daysInMonth, loan.dueDay);
      const list = map.get(day) || [];
      list.push(loan);
      map.set(day, list);
    }
    return map;
  }, [loans, daysInMonth]);

  const selectedDateIso = `${activeMonth.key}-${String(Math.min(selectedDay, daysInMonth)).padStart(2, '0')}`;
  const selectedDayTransactions = txByDay.get(selectedDay) || [];
  const selectedDayLoans = loansByDay.get(selectedDay) || [];

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div className="w-full px-4 sm:px-6 py-5 space-y-6 max-w-[1400px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold text-[var(--accent-tertiary)] uppercase tracking-wider">
            {activeMonth.label} · Cashflow Schedule
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight mt-0.5">
            Calendar View
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onAddExpenseOnDate(selectedDateIso)}
          className="h-10 px-4 rounded-xl bg-[var(--accent-primary-container)] text-[var(--text-on-primary-container)] text-xs font-semibold flex items-center gap-1.5 hover:opacity-90 cursor-pointer self-start md:self-auto"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Log Expense on {formatDisplayDate(selectedDateIso)}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] p-5 rounded-2xl shadow-[var(--shadow-card)]">
          <div className="grid grid-cols-7 gap-2 mb-2">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="text-center text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] py-1"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {cells.map((day, idx) => {
              if (day === null) {
                return <div key={`empty-${idx}`} className="h-20 sm:h-24 rounded-xl bg-transparent" />;
              }
              const dayTx = txByDay.get(day) || [];
              const dayLoans = loansByDay.get(day) || [];
              const totalSpend = dayTx
                .filter((t) => t.type === 'debit')
                .reduce((s, t) => s + t.amount, 0);
              const isSelected = selectedDay === day;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`h-20 sm:h-24 p-2 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--bg-surface)] border-[var(--accent-primary)] shadow-[var(--shadow-glow-primary)]'
                      : 'bg-[var(--bg-surface)]/50 border-[var(--border-subtle)] hover:bg-[var(--bg-surface)]'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs font-bold tabular-nums ${
                        isSelected ? 'text-[var(--accent-primary)]' : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {day}
                    </span>
                    {dayLoans.length > 0 && (
                      <CreditCard className="w-3 h-3 text-[var(--accent-error)]" aria-label="EMI due" />
                    )}
                  </div>

                  <div className="space-y-0.5 w-full">
                    {totalSpend > 0 && (
                      <div className="text-[10px] sm:text-[11px] font-mono-tabular font-bold text-[var(--text-primary)] truncate">
                        -{formatCompactINR(totalSpend)}
                      </div>
                    )}
                    {dayTx.length > 0 && (
                      <div className="text-[10px] text-[var(--text-muted)] truncate">
                        {dayTx.length} {dayTx.length === 1 ? 'entry' : 'entries'}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] p-5 rounded-2xl shadow-[var(--shadow-card)] space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-[var(--accent-primary)]" />
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                {formatDisplayDate(selectedDateIso)}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onAddExpenseOnDate(selectedDateIso)}
              className="text-xs font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
            >
              + Add
            </button>
          </div>

          {selectedDayLoans.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-error)]">
                Scheduled EMI Mandates
              </div>
              {selectedDayLoans.map((loan) => (
                <div
                  key={loan.id}
                  className="p-3 rounded-xl bg-[var(--accent-error-container)] border border-[var(--accent-error)]/30 flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs font-bold text-[var(--text-primary)]">{loan.name}</div>
                    <div className="text-[11px] text-[var(--text-muted)]">{loan.channel}</div>
                  </div>
                  <span className="text-xs font-mono-tabular font-bold text-[var(--accent-error)]">
                    {formatINR(loan.monthlyEmi)}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Logged Transactions ({selectedDayTransactions.length})
            </div>
            {selectedDayTransactions.length === 0 ? (
              <div className="p-5 rounded-xl border border-dashed border-[var(--border-strong)] text-center text-xs text-[var(--text-muted)]">
                No transactions posted on this date.
              </div>
            ) : (
              selectedDayTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {tx.title}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] truncate">
                      {tx.category} · {tx.paymentMethod}
                    </div>
                  </div>
                  <span className="text-xs font-mono-tabular font-bold text-[var(--text-primary)] shrink-0">
                    -{formatINR(tx.amount, 2)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

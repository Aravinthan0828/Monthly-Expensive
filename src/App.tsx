/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  BorrowLendEntry,
  CategoryBudget,
  CategoryKey,
  FinanceState,
  GoogleSheetsConfig,
  LoanEMI,
  NavSection,
  NotificationSettings,
  SavingsInvestmentGoal,
  Transaction,
} from './types/finance';
import {
  createInitialFinanceState,
  DEFAULT_CATEGORY_BUDGETS,
  DEFAULT_STATIC_COMMITMENTS,
} from './data/initialData';
import { exportTransactionsToCSV, formatINR, formatMonthCycleFromKey, getCurrentMonthInfo } from './utils/format';
import { pingAppsScript, pullStateFromSheet, pushStateToSheet } from './utils/sheetsSync';
import {
  getNotificationPermission,
  requestBrowserNotificationPermission,
  sendBrowserNotification,
} from './utils/notifications';
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { ExpenseModal } from './components/ExpenseModal';
import { SalaryModal } from './components/SalaryModal';
import { AppsScriptModal } from './components/AppsScriptModal';
import { MobileAppModal } from './components/MobileAppModal';
import { DashboardView } from './components/DashboardView';
import { LedgerView } from './components/LedgerView';
import { BudgetView } from './components/BudgetView';
import { BorrowLendView } from './components/BorrowLendView';
import { LoansView } from './components/LoansView';
import { SavingsView } from './components/SavingsView';
import { AnalyticsView } from './components/AnalyticsView';
import { CalendarView } from './components/CalendarView';

const STORAGE_KEY = 'rupeeflow_finance_state_v3';
const SHEETS_KEY = 'rupeeflow_sheets_config_v1';
const NOTIF_KEY = 'rupeeflow_notif_settings_v1';
const THEME_KEY = 'rupeeflow_theme_v1';

function loadInitialState(): FinanceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FinanceState;
      if (parsed && Array.isArray(parsed.months) && parsed.months.length > 0) {
        return {
          ...parsed,
          staticCommitments:
            parsed.staticCommitments && parsed.staticCommitments.length > 0
              ? parsed.staticCommitments
              : DEFAULT_STATIC_COMMITMENTS.map((s) => ({ ...s, completedMonths: [] })),
          borrowLend: parsed.borrowLend || [],
        };
      }
    }
  } catch {
    // Fallback to clean current-month baseline
  }
  return createInitialFinanceState();
}

function loadSheetsConfig(): GoogleSheetsConfig {
  try {
    const raw = localStorage.getItem(SHEETS_KEY);
    if (raw) return JSON.parse(raw) as GoogleSheetsConfig;
  } catch {
    // ignore
  }
  return {
    scriptUrl: '',
    spreadsheetName: '',
    autoSync: true,
    lastSyncedAt: null,
  };
}

function loadNotifSettings(): NotificationSettings {
  try {
    const raw = localStorage.getItem(NOTIF_KEY);
    if (raw) return JSON.parse(raw) as NotificationSettings;
  } catch {
    // ignore
  }
  return {
    enabled: false,
    budgetAlerts: true,
    emiAlerts: true,
  };
}

export default function App() {
  const [state, setState] = useState<FinanceState>(loadInitialState);
  const [sheetsConfig, setSheetsConfig] = useState<GoogleSheetsConfig>(loadSheetsConfig);
  const [notifSettings, setNotifSettings] = useState<NotificationSettings>(loadNotifSettings);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(
    getNotificationPermission
  );

  const pwaInstall = usePWAInstall();
  const isOnline = useOnlineStatus();

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore
    }
    return 'dark';
  });

  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [defaultModalDate, setDefaultModalDate] = useState<string | undefined>(undefined);
  const [defaultModalCategory, setDefaultModalCategory] = useState<CategoryKey | undefined>(undefined);

  const [salaryModalOpen, setSalaryModalOpen] = useState(false);
  const [sheetsModalOpen, setSheetsModalOpen] = useState(false);
  const [mobileAppModalOpen, setMobileAppModalOpen] = useState(false);

  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'error'>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasHydratedRef = useRef(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  useEffect(() => {
    try {
      localStorage.setItem(SHEETS_KEY, JSON.stringify(sheetsConfig));
    } catch {
      // ignore
    }
  }, [sheetsConfig]);

  useEffect(() => {
    try {
      localStorage.setItem(NOTIF_KEY, JSON.stringify(notifSettings));
    } catch {
      // ignore
    }
  }, [notifSettings]);

  // Auto-sync debounced push whenever state updates and Google Sheet is linked
  useEffect(() => {
    if (!hasHydratedRef.current) {
      hasHydratedRef.current = true;
      return;
    }
    if (!sheetsConfig.scriptUrl || !sheetsConfig.autoSync) return;

    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(async () => {
      try {
        setSyncStatus('syncing');
        setSyncError(null);
        const res = await pushStateToSheet(sheetsConfig.scriptUrl, state);
        if (res.ok) {
          setSheetsConfig((prev) => ({
            ...prev,
            spreadsheetName: res.spreadsheetName || prev.spreadsheetName,
            lastSyncedAt: res.syncedAt || new Date().toISOString(),
          }));
          setSyncStatus('idle');
        } else {
          setSyncStatus('error');
          setSyncError(res.error || 'Failed to sync with Google Sheet');
        }
      } catch (err) {
        setSyncStatus('error');
        setSyncError(err instanceof Error ? err.message : 'Network error syncing Google Sheet');
      }
    }, 800);

    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, [state, sheetsConfig.scriptUrl, sheetsConfig.autoSync]);

  const activeMonth = useMemo(
    () => state.months.find((m) => m.key === state.activeMonthKey) || state.months[0],
    [state.months, state.activeMonthKey]
  );

  const activeBudgets: CategoryBudget[] = useMemo(
    () => state.budgetsByMonth[activeMonth.key] || DEFAULT_CATEGORY_BUDGETS,
    [state.budgetsByMonth, activeMonth.key]
  );

  const updateState = (updater: (prev: FinanceState) => FinanceState) => {
    setState((prev) => ({
      ...updater(prev),
      lastSavedAt: new Date().toISOString(),
    }));
  };

  const handleSelectMonth = (monthKey: string) => {
    updateState((prev) => ({ ...prev, activeMonthKey: monthKey }));
  };

  const handleSaveMonthSalary = (
    monthKey: string,
    salary: number,
    label?: string,
    shortLabel?: string
  ) => {
    updateState((prev) => {
      const exists = prev.months.some((m) => m.key === monthKey);
      const nextMonths = exists
        ? prev.months.map((m) => (m.key === monthKey ? { ...m, salary } : m))
        : [...prev.months, formatMonthCycleFromKey(monthKey, salary)].sort((a, b) =>
            a.key.localeCompare(b.key)
          );

      const nextBudgets = prev.budgetsByMonth[monthKey]
        ? prev.budgetsByMonth
        : {
            ...prev.budgetsByMonth,
            [monthKey]: DEFAULT_CATEGORY_BUDGETS.map((b) => ({ ...b })),
          };

      return {
        ...prev,
        activeMonthKey: monthKey,
        months: nextMonths.map((m) =>
          m.key === monthKey && label && shortLabel ? { ...m, label, shortLabel, salary } : m
        ),
        budgetsByMonth: nextBudgets,
      };
    });
    showToast(`Saved monthly salary (${formatINR(salary)})`);
  };

  // Toggle static commitment tick -> logs/removes corresponding static transaction & detects "This month is Success!"
  const handleToggleStaticCommitment = (commitmentId: string) => {
    const item = state.staticCommitments.find((s) => s.id === commitmentId);
    if (!item) return;

    const currentInfo = getCurrentMonthInfo();
    const postDate =
      activeMonth.key === currentInfo.key ? currentInfo.todayIso : `${activeMonth.key}-01`;
    const isCurrentlyDone = item.completedMonths.includes(activeMonth.key);

    updateState((prev) => {
      const updatedCommitments = prev.staticCommitments.map((s) => {
        if (s.id !== commitmentId) return s;
        const completedMonths = isCurrentlyDone
          ? s.completedMonths.filter((m) => m !== prev.activeMonthKey)
          : [...s.completedMonths, prev.activeMonthKey];
        return { ...s, completedMonths };
      });

      const updatedTransactions = isCurrentlyDone
        ? prev.transactions.filter(
            (t) =>
              !(
                t.monthKey === prev.activeMonthKey &&
                t.staticCommitmentId === commitmentId
              )
          )
        : [
            {
              id: `tx-static-${commitmentId}-${prev.activeMonthKey}`,
              monthKey: prev.activeMonthKey,
              title: item.title,
              subtitle: 'Fixed Monthly Static Obligation',
              category: item.category,
              amount: item.amount,
              date: postDate,
              paymentMethod: 'Bank Auto-Debit',
              type: 'debit' as const,
              staticCommitmentId: commitmentId,
            },
            ...prev.transactions,
          ];

      return {
        ...prev,
        staticCommitments: updatedCommitments,
        transactions: updatedTransactions,
      };
    });

    if (!isCurrentlyDone) {
      const remainingToTick = state.staticCommitments.filter(
        (s) => s.id !== commitmentId && !s.completedMonths.includes(activeMonth.key)
      ).length;

      if (remainingToTick === 0) {
        showToast(`This month is Success! All static commitments completed.`);
        if (notifSettings.enabled && notifPermission === 'granted') {
          sendBrowserNotification(
            `RupeeFlow: ${activeMonth.label} Success!`,
            `All fixed monthly commitments have been ticked & cleared.`
          );
        }
      } else {
        showToast(`Ticked ${item.title} (${formatINR(item.amount)})`);
      }
    } else {
      showToast(`Unchecked ${item.title}`);
    }
  };

  const handleAddStaticCommitment = (title: string, amount: number, category: CategoryKey) => {
    updateState((prev) => ({
      ...prev,
      staticCommitments: [
        ...prev.staticCommitments,
        {
          id: `sc-${Date.now()}`,
          title,
          amount,
          category,
          completedMonths: [],
        },
      ],
    }));
    showToast(`Added ${title} (${formatINR(amount)}) to static checklist`);
  };

  // Borrow & Give handlers
  const handleAddBorrowLend = (entry: Omit<BorrowLendEntry, 'id' | 'settled'>) => {
    const newEntry: BorrowLendEntry = {
      ...entry,
      id: `bl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      settled: false,
    };
    updateState((prev) => ({
      ...prev,
      borrowLend: [newEntry, ...prev.borrowLend],
    }));
    showToast(
      entry.direction === 'lent'
        ? `Recorded ${formatINR(entry.amount)} given to ${entry.personName}`
        : `Recorded ${formatINR(entry.amount)} borrowed from ${entry.personName}`
    );
  };

  const handleToggleBorrowSettled = (id: string) => {
    const currentInfo = getCurrentMonthInfo();
    updateState((prev) => ({
      ...prev,
      borrowLend: prev.borrowLend.map((b) =>
        b.id === id
          ? {
              ...b,
              settled: !b.settled,
              settledDate: !b.settled ? currentInfo.todayIso : undefined,
            }
          : b
      ),
    }));
  };

  const handleDeleteBorrowLend = (id: string) => {
    updateState((prev) => ({
      ...prev,
      borrowLend: prev.borrowLend.filter((b) => b.id !== id),
    }));
    showToast('Removed Borrow/Give record');
  };

  const handleSaveTransaction = (data: Omit<Transaction, 'id'>, existingId?: string) => {
    updateState((prev) => {
      const nextMonths = prev.months.some((m) => m.key === data.monthKey)
        ? prev.months
        : [...prev.months, formatMonthCycleFromKey(data.monthKey, 0)];

      const nextBudgets = prev.budgetsByMonth[data.monthKey]
        ? prev.budgetsByMonth
        : {
            ...prev.budgetsByMonth,
            [data.monthKey]: DEFAULT_CATEGORY_BUDGETS.map((b) => ({ ...b })),
          };

      if (existingId) {
        return {
          ...prev,
          months: nextMonths,
          budgetsByMonth: nextBudgets,
          transactions: prev.transactions.map((t) =>
            t.id === existingId ? { ...data, id: existingId } : t
          ),
        };
      }
      const newTx: Transaction = {
        ...data,
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      };
      return {
        ...prev,
        activeMonthKey: data.monthKey,
        months: nextMonths,
        budgetsByMonth: nextBudgets,
        transactions: [newTx, ...prev.transactions],
      };
    });

    if (data.type === 'debit') {
      const cap = activeBudgets.find((b) => b.category === data.category)?.allocated || 0;
      const prevSpent = state.transactions
        .filter(
          (t) =>
            t.monthKey === data.monthKey &&
            t.category === data.category &&
            t.type === 'debit' &&
            t.id !== existingId
        )
        .reduce((s, t) => s + t.amount, 0);
      const newSpent = prevSpent + data.amount;
      const remaining = cap - newSpent;

      if (cap > 0) {
        showToast(`${data.category}: ${formatINR(remaining)} remaining of ${formatINR(cap)}`);
        if (notifSettings.enabled && notifSettings.budgetAlerts && notifPermission === 'granted') {
          if (remaining < 0) {
            sendBrowserNotification(
              `RupeeFlow Alert: ${data.category} Over Budget`,
              `Spent ${formatINR(newSpent)} vs cap ${formatINR(cap)}.`
            );
          } else if (remaining <= cap * 0.2) {
            sendBrowserNotification(
              `RupeeFlow: Low ${data.category} Balance`,
              `Only ${formatINR(remaining)} remaining out of ${formatINR(cap)}.`
            );
          }
        }
      } else {
        showToast(existingId ? 'Transaction updated' : `Logged ${formatINR(data.amount)} today`);
      }
    } else {
      showToast(existingId ? 'Transaction updated' : 'Credit entry saved');
    }
  };

  const handleDeleteTransaction = (id: string) => {
    const target = state.transactions.find((t) => t.id === id);
    updateState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== id),
      staticCommitments: target?.staticCommitmentId
        ? prev.staticCommitments.map((s) =>
            s.id === target.staticCommitmentId
              ? {
                  ...s,
                  completedMonths: s.completedMonths.filter((m) => m !== target.monthKey),
                }
              : s
          )
        : prev.staticCommitments,
    }));
    showToast('Transaction removed');
  };

  const handleUpdateBudget = (category: CategoryKey, allocated: number) => {
    updateState((prev) => {
      const current = prev.budgetsByMonth[prev.activeMonthKey] || DEFAULT_CATEGORY_BUDGETS;
      return {
        ...prev,
        budgetsByMonth: {
          ...prev.budgetsByMonth,
          [prev.activeMonthKey]: current.map((b) =>
            b.category === category ? { ...b, allocated } : b
          ),
        },
      };
    });
  };

  const handleResetMonthBudgets = () => {
    updateState((prev) => ({
      ...prev,
      budgetsByMonth: {
        ...prev.budgetsByMonth,
        [prev.activeMonthKey]: DEFAULT_CATEGORY_BUDGETS.map((b) => ({ ...b })),
      },
    }));
    showToast(`Cleared budget caps for ${activeMonth.shortLabel}`);
  };

  const handleToggleLoanCleared = (loanId: string) => {
    updateState((prev) => ({
      ...prev,
      loans: prev.loans.map((loan) => {
        if (loan.id !== loanId) return loan;
        const alreadyCleared = loan.clearedMonths.includes(prev.activeMonthKey);
        const clearedMonths = alreadyCleared
          ? loan.clearedMonths.filter((m) => m !== prev.activeMonthKey)
          : [...loan.clearedMonths, prev.activeMonthKey];
        const delta = alreadyCleared ? 1 : -1;
        return {
          ...loan,
          clearedMonths,
          paidMonths: Math.max(0, Math.min(loan.tenureMonths, loan.paidMonths - delta)),
          principalRemaining: Math.max(0, loan.principalRemaining + delta * loan.monthlyEmi),
        };
      }),
    }));
  };

  const handleAddLoan = (loan: Omit<LoanEMI, 'id' | 'clearedMonths'>) => {
    const newLoan: LoanEMI = {
      ...loan,
      id: `loan-${Date.now()}`,
      clearedMonths: [],
    };
    updateState((prev) => ({
      ...prev,
      loans: [...prev.loans, newLoan],
    }));
    showToast(`Added ${loan.name} to EMI register`);
  };

  const handleDeleteLoan = (loanId: string) => {
    updateState((prev) => ({
      ...prev,
      loans: prev.loans.filter((l) => l.id !== loanId),
    }));
    showToast('Removed loan entry');
  };

  const handleContributeGoal = (goalId: string, amount: number) => {
    const goal = state.goals.find((g) => g.id === goalId);
    if (!goal) return;
    const currentInfo = getCurrentMonthInfo();
    const dateIso = activeMonth.key === currentInfo.key ? currentInfo.todayIso : `${activeMonth.key}-01`;

    updateState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId ? { ...g, currentAmount: g.currentAmount + amount } : g
      ),
      transactions: [
        {
          id: `tx-goal-${Date.now()}`,
          monthKey: prev.activeMonthKey,
          title: goal.name,
          subtitle: `${goal.institution} Contribution`,
          category: goal.category,
          amount,
          date: dateIso,
          paymentMethod: 'Bank Auto-Debit',
          type: 'debit',
        },
        ...prev.transactions,
      ],
    }));
    showToast(`Added contribution to ${goal.name}`);
  };

  const handleAddGoal = (goal: Omit<SavingsInvestmentGoal, 'id'>) => {
    updateState((prev) => ({
      ...prev,
      goals: [...prev.goals, { ...goal, id: `goal-${Date.now()}` }],
    }));
    showToast(`Created ${goal.name}`);
  };

  const handleTestSheetConnection = async (url: string) => {
    try {
      setSyncStatus('syncing');
      setSyncError(null);
      const res = await pingAppsScript(url);
      if (res.ok) {
        setSheetsConfig((prev) => ({
          ...prev,
          scriptUrl: url,
          spreadsheetName: res.spreadsheetName || prev.spreadsheetName,
        }));
        setSyncStatus('idle');
        showToast(`Connected to ${res.spreadsheetName || 'Google Sheet'}`);
      } else {
        setSyncStatus('error');
        setSyncError(res.error || 'Could not verify Apps Script endpoint');
      }
    } catch (err) {
      setSyncStatus('error');
      setSyncError(
        err instanceof Error
          ? `${err.message}. Check that Apps Script is deployed with access "Anyone".`
          : 'Connection failed'
      );
    }
  };

  const handlePushToSheet = async () => {
    if (!sheetsConfig.scriptUrl) {
      setSheetsModalOpen(true);
      return;
    }
    try {
      setSyncStatus('syncing');
      setSyncError(null);
      const res = await pushStateToSheet(sheetsConfig.scriptUrl, state);
      if (res.ok) {
        setSheetsConfig((prev) => ({
          ...prev,
          spreadsheetName: res.spreadsheetName || prev.spreadsheetName,
          lastSyncedAt: res.syncedAt || new Date().toISOString(),
        }));
        setSyncStatus('idle');
        showToast('Synced all data to Google Sheet');
      } else {
        setSyncStatus('error');
        setSyncError(res.error || 'Sync failed');
      }
    } catch (err) {
      setSyncStatus('error');
      setSyncError(err instanceof Error ? err.message : 'Sync failed');
    }
  };

  const handlePullFromSheet = async () => {
    if (!sheetsConfig.scriptUrl) return;
    try {
      setSyncStatus('syncing');
      setSyncError(null);
      const res = await pullStateFromSheet(sheetsConfig.scriptUrl);
      if (res.ok && res.state && res.hasData) {
        setState({
          ...res.state,
          staticCommitments:
            res.state.staticCommitments && res.state.staticCommitments.length > 0
              ? res.state.staticCommitments
              : DEFAULT_STATIC_COMMITMENTS.map((s) => ({ ...s, completedMonths: [] })),
          borrowLend: res.state.borrowLend || [],
          activeMonthKey: res.state.activeMonthKey || res.state.months[0]?.key || getCurrentMonthInfo().key,
        });
        setSheetsConfig((prev) => ({
          ...prev,
          spreadsheetName: res.spreadsheetName || prev.spreadsheetName,
          lastSyncedAt: new Date().toISOString(),
        }));
        setSyncStatus('idle');
        showToast('Loaded data from Google Sheet');
      } else if (res.ok && !res.hasData) {
        setSyncStatus('idle');
        showToast('Google Sheet is empty — click Push All to Sheet to initialize tabs');
      } else {
        setSyncStatus('error');
        setSyncError(res.error || 'Failed to read Google Sheet');
      }
    } catch (err) {
      setSyncStatus('error');
      setSyncError(err instanceof Error ? err.message : 'Failed to load from sheet');
    }
  };

  const handleDisconnectSheet = () => {
    setSheetsConfig({
      scriptUrl: '',
      spreadsheetName: '',
      autoSync: true,
      lastSyncedAt: null,
    });
    setSyncError(null);
    showToast('Disconnected Google Sheet');
  };

  const handleEnableNotifications = async () => {
    const perm = await requestBrowserNotificationPermission();
    setNotifPermission(perm);
    if (perm === 'granted') {
      setNotifSettings((prev) => ({ ...prev, enabled: true }));
      sendBrowserNotification(
        'RupeeFlow Notifications Active',
        `Tracking ${activeMonth.label} spending, static commitments, and EMI alerts.`
      );
      showToast('Browser notifications enabled');
    } else if (perm === 'denied') {
      showToast('Notification permission denied in browser settings');
    } else {
      showToast('Browser notifications unavailable in this frame');
    }
  };

  const handleToggleNotifSetting = (key: 'budgetAlerts' | 'emiAlerts') => {
    setNotifSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSendTestNotification = () => {
    const sent = sendBrowserNotification(
      'RupeeFlow Daily Reminder',
      `Log today’s expenses for ${activeMonth.label} to keep your category balances accurate.`
    );
    showToast(sent ? 'Test notification sent' : 'Allow browser notifications first');
  };

  const handleExportCSV = () => {
    const monthTxs = state.transactions.filter((t) => t.monthKey === activeMonth.key);
    exportTransactionsToCSV(monthTxs, `RupeeFlow_${activeMonth.key}.csv`);
    showToast(`Exported RupeeFlow_${activeMonth.key}.csv`);
  };

  const handleResetAllData = () => {
    const fresh = createInitialFinanceState(activeMonth.salary);
    setState(fresh);
    showToast('Cleared entries for current month');
  };

  const openAddModal = (date?: string, category?: CategoryKey) => {
    setEditingTx(null);
    setDefaultModalDate(date);
    setDefaultModalCategory(category);
    setExpenseModalOpen(true);
  };

  const openEditModal = (tx: Transaction) => {
    setEditingTx(tx);
    setDefaultModalDate(undefined);
    setDefaultModalCategory(undefined);
    setExpenseModalOpen(true);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        <Sidebar
          activeSection={activeSection}
          onSelectSection={setActiveSection}
          salary={activeMonth.salary}
          sheetsConfig={sheetsConfig}
          lastSavedAt={state.lastSavedAt}
          onOpenSheetsModal={() => setSheetsModalOpen(true)}
          onOpenMobileAppModal={() => setMobileAppModalOpen(true)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="lg:pl-64 flex flex-col min-h-screen">
          <Header
            months={state.months}
            activeMonth={activeMonth}
            onSelectMonth={handleSelectMonth}
            onOpenSalaryModal={() => setSalaryModalOpen(true)}
            onOpenAddExpense={() => openAddModal()}
            onOpenSheetsModal={() => setSheetsModalOpen(true)}
            onOpenMobileAppModal={() => setMobileAppModalOpen(true)}
            isPWAInstalled={pwaInstall.isInstalled}
            sheetsConfig={sheetsConfig}
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            upcomingLoans={state.loans}
            onGoToLoans={() => setActiveSection('loans')}
            onExportCSV={handleExportCSV}
            onResetAllData={handleResetAllData}
            notificationSettings={notifSettings}
            notificationPermission={notifPermission}
            onEnableNotifications={handleEnableNotifications}
            onToggleNotificationSetting={handleToggleNotifSetting}
            onSendTestNotification={handleSendTestNotification}
          />

          <main className="flex-1 pt-16 pb-10">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSection}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              >
                {activeSection === 'dashboard' && (
                  <DashboardView
                    activeMonth={activeMonth}
                    budgets={activeBudgets}
                    staticCommitments={state.staticCommitments}
                    borrowLend={state.borrowLend}
                    transactions={state.transactions}
                    loans={state.loans}
                    sheetsConfig={sheetsConfig}
                    syncStatus={syncStatus}
                    onOpenAddExpense={(cat) => openAddModal(undefined, cat)}
                    onOpenSalaryModal={() => setSalaryModalOpen(true)}
                    onOpenSheetsModal={() => setSheetsModalOpen(true)}
                    onPushToSheet={handlePushToSheet}
                    onUpdateBudget={handleUpdateBudget}
                    onToggleStaticCommitment={handleToggleStaticCommitment}
                    onAddStaticCommitment={handleAddStaticCommitment}
                    onEditTransaction={openEditModal}
                    onDeleteTransaction={handleDeleteTransaction}
                    onNavigate={setActiveSection}
                    onExportCSV={handleExportCSV}
                  />
                )}

                {activeSection === 'ledger' && (
                  <LedgerView
                    activeMonth={activeMonth}
                    transactions={state.transactions}
                    onOpenAddExpense={() => openAddModal()}
                    onEditTransaction={openEditModal}
                    onDeleteTransaction={handleDeleteTransaction}
                    onExportCSV={handleExportCSV}
                  />
                )}

                {activeSection === 'budget' && (
                  <BudgetView
                    activeMonth={activeMonth}
                    budgets={activeBudgets}
                    transactions={state.transactions}
                    onUpdateBudget={handleUpdateBudget}
                    onUpdateSalary={(salary) => handleSaveMonthSalary(activeMonth.key, salary)}
                    onResetMonthBudgets={handleResetMonthBudgets}
                  />
                )}

                {activeSection === 'borrow' && (
                  <BorrowLendView
                    activeMonth={activeMonth}
                    entries={state.borrowLend}
                    onAddEntry={handleAddBorrowLend}
                    onToggleSettled={handleToggleBorrowSettled}
                    onDeleteEntry={handleDeleteBorrowLend}
                  />
                )}

                {activeSection === 'loans' && (
                  <LoansView
                    activeMonth={activeMonth}
                    loans={state.loans}
                    onToggleLoanCleared={handleToggleLoanCleared}
                    onAddLoan={handleAddLoan}
                    onDeleteLoan={handleDeleteLoan}
                  />
                )}

                {activeSection === 'savings' && (
                  <SavingsView
                    activeMonth={activeMonth}
                    goals={state.goals}
                    onContributeGoal={handleContributeGoal}
                    onAddGoal={handleAddGoal}
                  />
                )}

                {activeSection === 'analytics' && (
                  <AnalyticsView
                    months={state.months}
                    activeMonth={activeMonth}
                    budgets={activeBudgets}
                    transactions={state.transactions}
                    onExportCSV={handleExportCSV}
                  />
                )}

                {activeSection === 'calendar' && (
                  <CalendarView
                    activeMonth={activeMonth}
                    transactions={state.transactions}
                    loans={state.loans}
                    onAddExpenseOnDate={(isoDate) => openAddModal(isoDate)}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        <ExpenseModal
          isOpen={expenseModalOpen}
          onClose={() => setExpenseModalOpen(false)}
          activeMonthKey={activeMonth.key}
          budgets={activeBudgets}
          transactions={state.transactions}
          editingTransaction={editingTx}
          defaultDate={defaultModalDate}
          defaultCategory={defaultModalCategory}
          onSubmit={handleSaveTransaction}
        />

        <SalaryModal
          isOpen={salaryModalOpen}
          onClose={() => setSalaryModalOpen(false)}
          activeMonth={activeMonth}
          months={state.months}
          onSaveMonthSalary={handleSaveMonthSalary}
        />

        <AppsScriptModal
          isOpen={sheetsModalOpen}
          onClose={() => setSheetsModalOpen(false)}
          config={sheetsConfig}
          syncStatus={syncStatus}
          syncError={syncError}
          onSaveConfig={setSheetsConfig}
          onTestConnection={handleTestSheetConnection}
          onPushToSheet={handlePushToSheet}
          onPullFromSheet={handlePullFromSheet}
          onDisconnect={handleDisconnectSheet}
        />

        <MobileAppModal
          isOpen={mobileAppModalOpen}
          onClose={() => setMobileAppModalOpen(false)}
          isInstallable={pwaInstall.isInstallable}
          isInstalled={pwaInstall.isInstalled}
          isIOS={pwaInstall.isIOS}
          onInstallPWA={pwaInstall.install}
        />

        {!isOnline && (
          <div className="fixed bottom-5 left-5 z-50 px-3.5 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--accent-error)]/40 text-xs font-semibold text-[var(--accent-error)] shadow-xl">
            Offline Mode — Changes saved locally
          </div>
        )}

        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              role="status"
              aria-live="polite"
              className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--accent-tertiary)]/50 text-xs font-semibold text-[var(--text-primary)] shadow-xl"
            >
              {toastMessage}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

import React, { useState, useRef, useEffect } from 'react';
import {
  Calendar,
  ChevronDown,
  Plus,
  Bell,
  BellRing,
  Sun,
  Moon,
  User,
  Menu,
  Check,
  RotateCcw,
  Download,
  TableProperties,
  Smartphone,
} from 'lucide-react';
import { GoogleSheetsConfig, LoanEMI, MonthCycle, NotificationSettings } from '../types/finance';
import { formatINR } from '../utils/format';

interface HeaderProps {
  months: MonthCycle[];
  activeMonth: MonthCycle;
  onSelectMonth: (monthKey: string) => void;
  onOpenSalaryModal: () => void;
  onOpenAddExpense: () => void;
  onOpenSheetsModal: () => void;
  onOpenMobileAppModal: () => void;
  isPWAInstalled: boolean;
  sheetsConfig: GoogleSheetsConfig;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenMobileMenu: () => void;
  upcomingLoans: LoanEMI[];
  onGoToLoans: () => void;
  onExportCSV: () => void;
  onResetAllData: () => void;
  notificationSettings: NotificationSettings;
  notificationPermission: NotificationPermission | 'unsupported';
  onEnableNotifications: () => void;
  onToggleNotificationSetting: (key: 'budgetAlerts' | 'emiAlerts') => void;
  onSendTestNotification: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  months,
  activeMonth,
  onSelectMonth,
  onOpenSalaryModal,
  onOpenAddExpense,
  onOpenSheetsModal,
  onOpenMobileAppModal,
  isPWAInstalled,
  sheetsConfig,
  theme,
  onToggleTheme,
  onOpenMobileMenu,
  upcomingLoans,
  onGoToLoans,
  onExportCSV,
  onResetAllData,
  notificationSettings,
  notificationPermission,
  onEnableNotifications,
  onToggleNotificationSetting,
  onSendTestNotification,
}) => {
  const [monthOpen, setMonthOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const monthRef = useRef<HTMLDivElement>(null);
  const alertsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (monthRef.current && !monthRef.current.contains(target)) setMonthOpen(false);
      if (alertsRef.current && !alertsRef.current.contains(target)) setAlertsOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const unclearedLoans = upcomingLoans.filter(
    (loan) => !loan.clearedMonths.includes(activeMonth.key)
  );

  const isNotificationsActive =
    notificationSettings.enabled && notificationPermission === 'granted';

  return (
    <header className="fixed top-0 left-0 lg:left-64 right-0 z-30 h-16 bg-[var(--bg-canvas)]/85 backdrop-blur-xl border-b border-[var(--border-subtle)] px-4 sm:px-6 flex items-center justify-between gap-4">
      {/* Left Cluster */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden w-10 h-10 rounded-xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Month Selector */}
        <div className="relative" ref={monthRef}>
          <button
            type="button"
            onClick={() => setMonthOpen((prev) => !prev)}
            className="flex items-center gap-2 bg-[var(--bg-surface-low)] hover:bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3.5 py-2 rounded-xl text-xs font-semibold text-[var(--text-primary)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Calendar className="w-4 h-4 text-[var(--text-muted)]" />
            <span>{activeMonth.label}</span>
            <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)]" />
          </button>

          {monthOpen && (
            <div className="absolute left-0 mt-2 w-56 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-xl py-1.5 z-50">
              <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Billing Cycles
              </div>
              {months.map((m) => {
                const isSelected = m.key === activeMonth.key;
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => {
                      onSelectMonth(m.key);
                      setMonthOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-semibold'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-high)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span>{m.label}</span>
                    <span className="flex items-center gap-1.5 font-mono-tabular">
                      <span>{formatINR(m.salary)}</span>
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                    </span>
                  </button>
                );
              })}
              <div className="border-t border-[var(--border-subtle)] mt-1 pt-1 px-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setMonthOpen(false);
                    onOpenSalaryModal();
                  }}
                  className="w-full px-2.5 py-2 rounded-lg text-left text-xs font-semibold text-[var(--accent-tertiary)] hover:bg-[var(--accent-tertiary-container)] flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add / Update Month Salary</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Monthly Salary Quick Button */}
        <button
          type="button"
          onClick={onOpenSalaryModal}
          title="Click to update or add monthly salary"
          className="hidden md:flex items-center gap-2 bg-[var(--bg-surface-low)] hover:bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3.5 py-1.5 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
        >
          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Monthly Salary:
          </span>
          <span className="text-xs font-semibold text-[var(--accent-tertiary)] font-mono-tabular">
            {formatINR(activeMonth.salary)}
          </span>
        </button>
      </div>

      {/* Right Cluster */}
      <div className="flex items-center gap-2 shrink-0">
        {!isPWAInstalled && (
          <button
            type="button"
            onClick={onOpenMobileAppModal}
            title="Install Mobile App or get Android APK"
            className="hidden xl:flex h-10 px-3 rounded-xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-semibold items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Smartphone className="w-4 h-4 text-[var(--accent-primary)]" />
            <span>Mobile App / APK</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenSheetsModal}
          title="Connect Google Sheet via Apps Script (Code.gs)"
          className={`hidden sm:flex h-10 px-3 rounded-xl border text-xs font-semibold items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            sheetsConfig.scriptUrl
              ? 'bg-[var(--accent-tertiary-container)] border-[var(--accent-tertiary)]/30 text-[var(--accent-tertiary)]'
              : 'bg-[var(--bg-surface-low)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <TableProperties className="w-4 h-4" />
          <span>{sheetsConfig.scriptUrl ? 'Sheet Linked' : 'Google Sheet'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenAddExpense}
          className="h-10 px-4 rounded-xl bg-[var(--accent-primary-container)] text-[var(--text-on-primary-container)] text-xs font-semibold flex items-center gap-1.5 hover:opacity-90 transition-all shadow-[var(--shadow-glow-primary)] cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Expense</span>
        </button>

        {/* Notifications */}
        <div className="relative" ref={alertsRef}>
          <button
            type="button"
            onClick={() => setAlertsOpen((prev) => !prev)}
            aria-label="Notifications and Alerts"
            className="w-10 h-10 rounded-xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-high)] transition-colors relative cursor-pointer"
          >
            {isNotificationsActive ? (
              <BellRing className="w-[18px] h-[18px] text-[var(--accent-tertiary)]" />
            ) : (
              <Bell className="w-[18px] h-[18px]" />
            )}
            {unclearedLoans.length > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--accent-error)] text-white dark:text-[#690005] text-[10px] font-bold flex items-center justify-center tabular-nums">
                {unclearedLoans.length}
              </span>
            )}
          </button>

          {alertsOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-xl p-4 z-50 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--text-primary)]">
                  Notifications &amp; Alerts
                </span>
                <span
                  className={`text-[11px] font-semibold ${
                    isNotificationsActive ? 'text-[var(--accent-tertiary)]' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {notificationPermission === 'unsupported'
                    ? 'Unsupported'
                    : isNotificationsActive
                    ? 'Enabled'
                    : notificationPermission === 'denied'
                    ? 'Blocked in browser'
                    : 'Off'}
                </span>
              </div>

              {!isNotificationsActive ? (
                <button
                  type="button"
                  onClick={onEnableNotifications}
                  className="w-full py-2 px-3 rounded-lg bg-[var(--accent-tertiary)] text-[var(--text-on-tertiary)] text-xs font-bold cursor-pointer hover:opacity-90"
                >
                  Enable Browser Notifications
                </button>
              ) : (
                <div className="space-y-2 p-2.5 rounded-lg bg-[var(--bg-surface-low)] border border-[var(--border-subtle)]">
                  <label className="flex items-center justify-between text-xs text-[var(--text-secondary)] cursor-pointer">
                    <span>Low category budget alerts</span>
                    <input
                      type="checkbox"
                      checked={notificationSettings.budgetAlerts}
                      onChange={() => onToggleNotificationSetting('budgetAlerts')}
                      className="accent-[var(--accent-tertiary)]"
                    />
                  </label>
                  <label className="flex items-center justify-between text-xs text-[var(--text-secondary)] cursor-pointer">
                    <span>EMI due reminders</span>
                    <input
                      type="checkbox"
                      checked={notificationSettings.emiAlerts}
                      onChange={() => onToggleNotificationSetting('emiAlerts')}
                      className="accent-[var(--accent-tertiary)]"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={onSendTestNotification}
                    className="w-full mt-1 py-1.5 rounded-lg bg-[var(--bg-surface-high)] text-[11px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-bright)] cursor-pointer"
                  >
                    Send Test Notification
                  </button>
                </div>
              )}

              <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  <span>Pending EMIs ({activeMonth.shortLabel})</span>
                  <span>{unclearedLoans.length}</span>
                </div>
                {unclearedLoans.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">
                    No pending EMIs logged for {activeMonth.shortLabel}.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {unclearedLoans.map((loan) => (
                      <div
                        key={loan.id}
                        className="p-2 rounded-lg bg-[var(--bg-surface-low)] flex items-center justify-between text-xs"
                      >
                        <span className="truncate font-medium text-[var(--text-primary)]">
                          {loan.name}
                        </span>
                        <span className="font-mono-tabular font-bold text-[var(--text-primary)]">
                          {formatINR(loan.monthlyEmi)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setAlertsOpen(false);
                    onGoToLoans();
                  }}
                  className="w-full py-2 rounded-lg bg-[var(--bg-surface-high)] hover:bg-[var(--bg-surface-bright)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                >
                  Manage Loans &amp; EMIs
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Theme Switch */}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="w-10 h-10 rounded-xl bg-[var(--bg-surface-low)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-high)] transition-colors cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
        </button>

        {/* Account & Backup Menu */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileOpen((prev) => !prev)}
            aria-label="Account and Ledger Controls"
            className="w-10 h-10 rounded-xl bg-[var(--accent-primary)] text-white dark:text-[#201d89] flex items-center justify-center hover:opacity-90 transition-opacity cursor-pointer"
          >
            <User className="w-[18px] h-[18px]" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-60 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-xl p-2 z-50 space-y-1">
              <div className="px-2.5 py-2 border-b border-[var(--border-subtle)]">
                <div className="text-xs font-bold text-[var(--text-primary)]">RupeeFlow Treasury</div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  Cycle {activeMonth.label} · {activeMonth.sheetId}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onOpenMobileAppModal();
                }}
                className="w-full px-2.5 py-2 rounded-lg text-left text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-high)] flex items-center gap-2 cursor-pointer"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Install Mobile App / APK</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onOpenSheetsModal();
                }}
                className="w-full px-2.5 py-2 rounded-lg text-left text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-high)] flex items-center gap-2 cursor-pointer"
              >
                <TableProperties className="w-3.5 h-3.5" />
                <span>Google Sheet Sync (Code.gs)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onExportCSV();
                  setProfileOpen(false);
                }}
                className="w-full px-2.5 py-2 rounded-lg text-left text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-high)] flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export {activeMonth.shortLabel} CSV</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetAllData();
                  setProfileOpen(false);
                }}
                className="w-full px-2.5 py-2 rounded-lg text-left text-xs text-[var(--accent-error)] hover:bg-[var(--accent-error-container)] flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear All Entries</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

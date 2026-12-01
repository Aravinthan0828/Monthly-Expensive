import React from 'react';
import {
  LayoutGrid,
  ReceiptText,
  PieChart,
  HandCoins,
  CreditCard,
  TrendingUp,
  BarChart3,
  CalendarDays,
  Wallet,
  ShieldCheck,
  TableProperties,
  Smartphone,
  X,
} from 'lucide-react';
import { GoogleSheetsConfig, NavSection } from '../types/finance';
import { formatINR } from '../utils/format';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  salary: number;
  sheetsConfig: GoogleSheetsConfig;
  lastSavedAt: string;
  onOpenSheetsModal: () => void;
  onOpenMobileAppModal: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
  { id: 'ledger', label: 'Daily Expenses & Ledger', icon: ReceiptText },
  { id: 'budget', label: 'Monthly Budget & Planning', icon: PieChart },
  { id: 'borrow', label: 'Borrow & Give', icon: HandCoins },
  { id: 'loans', label: 'Loans & EMIs Tracking', icon: CreditCard },
  { id: 'savings', label: 'Savings & Investments', icon: TrendingUp },
  { id: 'analytics', label: 'Analytics & Reports', icon: BarChart3 },
  { id: 'calendar', label: 'Calendar View', icon: CalendarDays },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  salary,
  sheetsConfig,
  lastSavedAt,
  onOpenSheetsModal,
  onOpenMobileAppModal,
  mobileOpen,
  onCloseMobile,
}) => {
  const savedTime = React.useMemo(() => {
    const timestamp = sheetsConfig.lastSyncedAt || lastSavedAt;
    try {
      const d = new Date(timestamp);
      return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return 'Saved';
    }
  }, [sheetsConfig.lastSyncedAt, lastSavedAt]);

  const content = (
    <aside className="h-full w-64 bg-[var(--bg-surface-low)] border-r border-[var(--border-subtle)] flex flex-col justify-between py-4 shadow-[var(--shadow-sidebar)] select-none overflow-y-auto">
      <div className="flex flex-col">
        {/* Brand Header */}
        <div className="h-14 flex items-center justify-between px-4">
          <button
            type="button"
            onClick={() => {
              onSelectSection('dashboard');
              onCloseMobile();
            }}
            className="flex items-center gap-2.5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] rounded-xl"
          >
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-primary-container)] flex items-center justify-center text-[var(--accent-primary)] shadow-[var(--shadow-glow-primary)] shrink-0">
              <Wallet className="w-5 h-5 text-white dark:text-[#c1c1ff]" />
            </div>
            <div className="flex flex-col">
              <span className="font-display text-[17px] font-bold text-[var(--text-primary)] tracking-tight leading-none whitespace-nowrap">
                RupeeFlow
              </span>
              <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider mt-1 whitespace-nowrap">
                FinPulse Core
              </span>
            </div>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="lg:hidden w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-high)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Active Wallet Summary */}
        <div className="px-4 py-2.5">
          <div className="p-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between">
            <div className="flex flex-col min-w-0">
              <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                Monthly Salary
              </span>
              <span className="text-xs font-semibold text-[var(--accent-tertiary)] tabular-nums truncate mt-0.5">
                {formatINR(salary)} Baseline
              </span>
            </div>
            <ShieldCheck className="w-[18px] h-[18px] text-[var(--accent-tertiary)] shrink-0" />
          </div>
        </div>

        {/* Primary Navigation */}
        <nav aria-label="Primary Navigation" className="flex flex-col gap-1 px-2.5 mt-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  onSelectSection(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-left text-[13.5px] transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] ${
                  isActive
                    ? 'bg-[var(--accent-primary-container)] text-[var(--text-on-primary-container)] font-semibold shadow-[var(--shadow-glow-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-high)] hover:text-[var(--text-primary)] font-medium'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer Actions: Mobile App/APK + Google Sheet */}
      <div className="px-4 pt-3 space-y-2">
        <button
          type="button"
          onClick={() => {
            onOpenMobileAppModal();
            onCloseMobile();
          }}
          className="w-full p-2.5 rounded-xl bg-[var(--accent-primary-soft)] hover:opacity-90 border border-[var(--accent-primary)]/20 flex items-center gap-2.5 text-left transition-opacity cursor-pointer"
        >
          <div className="w-8 h-8 rounded-lg bg-[var(--accent-primary-container)] flex items-center justify-center text-[var(--text-on-primary-container)] shrink-0">
            <Smartphone className="w-4 h-4" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[11px] font-semibold text-[var(--text-primary)] truncate">
              Mobile App / APK
            </span>
            <span className="text-[11px] text-[var(--text-muted)] truncate">
              Install on Android &amp; iOS
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenSheetsModal();
            onCloseMobile();
          }}
          className="w-full p-2.5 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-high)] border border-[var(--border-subtle)] flex items-center gap-2.5 text-left transition-colors cursor-pointer"
        >
          <div className="w-8 h-8 rounded-lg bg-[var(--accent-tertiary-container)] flex items-center justify-center text-[var(--accent-tertiary)] shrink-0">
            <TableProperties className="w-4 h-4" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[11px] font-semibold text-[var(--text-primary)] truncate">
              {sheetsConfig.scriptUrl ? 'Google Sheet Linked' : 'Connect Google Sheet'}
            </span>
            <span className="text-[11px] text-[var(--text-muted)] truncate tabular-nums">
              {sheetsConfig.scriptUrl
                ? `${sheetsConfig.spreadsheetName || 'Synced'} · ${savedTime}`
                : `Local saved · ${savedTime}`}
            </span>
          </div>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block fixed left-0 top-0 bottom-0 z-40 w-64">{content}</div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
};

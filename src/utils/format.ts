import { CategoryGroup, CategoryKey, MonthCycle, Transaction } from '../types/finance';

export function formatINR(amount: number, decimals = 0): string {
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${amount < 0 ? '-' : ''}₹${formatted}`;
}

export function formatCompactINR(amount: number): string {
  const abs = Math.abs(amount);
  if (abs >= 100000) {
    return `₹${(amount / 100000).toFixed(2)}L`;
  }
  if (abs >= 1000) {
    const val = (amount / 1000).toFixed(1).replace(/\.0$/, '');
    return `₹${val}k`;
  }
  return formatINR(amount, 0);
}

export function formatDisplayDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const date = new Date(year, month, day);
  if (Number.isNaN(date.getTime())) return isoDate;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${String(day).padStart(2, '0')} ${months[date.getMonth()]}, ${year}`;
}

export function getCurrentMonthInfo(): {
  key: string;
  label: string;
  shortLabel: string;
  todayIso: string;
  monthStartIso: string;
  monthEndIso: string;
} {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-indexed
  const day = now.getDate();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const shortNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const mm = String(month + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  const lastDay = new Date(year, month + 1, 0).getDate();

  return {
    key: `${year}-${mm}`,
    label: `${monthNames[month]} ${year}`,
    shortLabel: `${shortNames[month]} ${year}`,
    todayIso: `${year}-${mm}-${dd}`,
    monthStartIso: `${year}-${mm}-01`,
    monthEndIso: `${year}-${mm}-${String(lastDay).padStart(2, '0')}`,
  };
}

export function formatMonthCycleFromKey(monthKey: string, salary = 0): MonthCycle {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr);
  const monthIdx = Math.max(0, Math.min(11, Number(mStr) - 1));
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const shortNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return {
    key: monthKey,
    label: `${monthNames[monthIdx]} ${year}`,
    shortLabel: `${shortNames[monthIdx]} ${year}`,
    salary,
    sheetId: `#RF-${monthKey.replace('-', '')}`,
  };
}

export function getMonthDateBounds(monthKey: string): { min: string; max: string; defaultDate: string } {
  const current = getCurrentMonthInfo();
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const lastDay = new Date(year, month, 0).getDate();
  const min = `${monthKey}-01`;
  const max = `${monthKey}-${String(lastDay).padStart(2, '0')}`;
  const defaultDate = monthKey === current.key ? current.todayIso : min;
  return { min, max, defaultDate };
}

export function getCategoryGroup(category: CategoryKey): CategoryGroup {
  switch (category) {
    case 'HDFC Loan':
    case 'Canara Loan':
    case 'SBI Loan':
      return 'emis';
    case 'Mutual Fund':
      return 'investments';
    case 'Sabarimala':
      return 'savings';
    default:
      return 'essentials';
  }
}

export function exportTransactionsToCSV(transactions: Transaction[], filename: string): void {
  const headers = ['Date', 'Title', 'Channel / Notes', 'Category', 'Type', 'Amount (INR)', 'Payment Method'];
  const rows = transactions.map((t) => [
    t.date,
    `"${t.title.replace(/"/g, '""')}"`,
    `"${t.subtitle.replace(/"/g, '""')}"`,
    `"${t.category}"`,
    t.type,
    t.amount.toFixed(2),
    `"${t.paymentMethod.replace(/"/g, '""')}"`,
  ]);
  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

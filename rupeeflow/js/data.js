const DEFAULT_CATEGORY_BUDGETS = [
  { category: 'Food & Fridge', label: 'Food & Fridge', allocated: 0, color: '#5c5e99', group: 'essentials' },
  { category: 'Travel', label: 'Travel', allocated: 0, color: '#b0b0e6', group: 'essentials' },
  { category: 'Home', label: 'Home', allocated: 0, color: '#c1c1ff', group: 'essentials' },
  { category: 'House Rent', label: 'House Rent', allocated: 0, color: '#c2c2f9', group: 'essentials' },
  { category: 'HDFC Loan', label: 'HDFC Loan', allocated: 0, color: '#4040a7', group: 'emis' },
  { category: 'Canara Loan', label: 'Canara Loan', allocated: 0, color: '#ffb4ab', group: 'emis' },
  { category: 'SBI Loan', label: 'SBI Loan', allocated: 0, color: '#e1dfff', group: 'emis' },
  { category: 'Mutual Fund', label: 'Mutual Fund', allocated: 0, color: '#2ee195', group: 'investments' },
  { category: 'Sabarimala', label: 'Sabarimala', allocated: 0, color: '#57feaf', group: 'savings' },
  { category: 'Miscellaneous', label: 'Miscellaneous', allocated: 0, color: '#918f9e', group: 'essentials' },
];

const DEFAULT_STATIC_COMMITMENTS = [
  { id: 'sc-sabarimala', title: 'Sabarimala', category: 'Sabarimala', amount: 1000, completedMonths: [] },
  { id: 'sc-house-rent', title: 'House rent', category: 'House Rent', amount: 3000, completedMonths: [] },
  { id: 'sc-sbi', title: 'SBI', category: 'SBI Loan', amount: 1000, completedMonths: [] },
  { id: 'sc-hdfc', title: 'HDFC', category: 'HDFC Loan', amount: 4000, completedMonths: [] },
  { id: 'sc-home', title: 'Home', category: 'Home', amount: 14000, completedMonths: [] },
  { id: 'sc-mutual-fund', title: 'Mutual fund', category: 'Mutual Fund', amount: 2500, completedMonths: [] },
  { id: 'sc-canara', title: 'Canara Bank loan', category: 'Canara Loan', amount: 3300, completedMonths: [] },
];

// "2026-12-01 14:37:05" in the device's local time (written to the sheet as date + time).
function nowStamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function formatINR(amount, decimals = 0) {
  const num = Number(amount) || 0;
  const abs = Math.abs(num);
  const formatted = abs.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${num < 0 ? '-' : ''}₹${formatted}`;
}

function formatCompactINR(amount) {
  const num = Number(amount) || 0;
  const abs = Math.abs(num);
  if (abs >= 100000) return `₹${(num / 100000).toFixed(2)}L`;
  if (abs >= 1000) return `₹${(num / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return formatINR(num, 0);
}

function formatDisplayDate(isoDate) {
  if (!isoDate) return '';
  const parts = String(isoDate).split('-');
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const date = new Date(year, month, day);
  if (Number.isNaN(date.getTime())) return isoDate;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${String(day).padStart(2, '0')} ${months[date.getMonth()]}, ${year}`;
}

function getCurrentMonthInfo() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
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

function formatMonthCycleFromKey(monthKey, salary = 0) {
  const [yStr, mStr] = String(monthKey).split('-');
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
    salary: Number(salary) || 0,
    sheetId: `#RF-${monthKey.replace('-', '')}`,
  };
}

function getMonthDateBounds(monthKey) {
  const current = getCurrentMonthInfo();
  const [yStr, mStr] = String(monthKey).split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const lastDay = new Date(year, month, 0).getDate();
  const min = `${monthKey}-01`;
  const max = `${monthKey}-${String(lastDay).padStart(2, '0')}`;
  const defaultDate = monthKey === current.key ? current.todayIso : min;
  return { min, max, defaultDate };
}

function getCategoryGroup(category) {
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

function getCategoryIconClass(category) {
  switch (category) {
    case 'Home': return 'bi-house-door';
    case 'HDFC Loan':
    case 'SBI Loan': return 'bi-bank';
    case 'Canara Loan': return 'bi-credit-card';
    case 'House Rent': return 'bi-key';
    case 'Mutual Fund': return 'bi-graph-up-arrow';
    case 'Food & Fridge': return 'bi-cup-hot';
    case 'Sabarimala': return 'bi-stars';
    case 'Travel': return 'bi-train-front';
    default: return 'bi-receipt';
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createInitialFinanceState(initialSalary = 33900) {
  const current = getCurrentMonthInfo();
  return {
    activeMonthKey: current.key,
    months: [
      {
        key: current.key,
        label: current.label,
        shortLabel: current.shortLabel,
        salary: initialSalary,
        sheetId: `#RF-${current.key.replace('-', '')}`,
      },
    ],
    budgetsByMonth: {
      [current.key]: DEFAULT_CATEGORY_BUDGETS.map((b) => ({ ...b })),
    },
    staticCommitments: DEFAULT_STATIC_COMMITMENTS.map((s) => ({ ...s, completedMonths: [] })),
    borrowLend: [],
    transactions: [],
    loans: [],
    goals: [],
    lastSavedAt: new Date().toISOString(),
  };
}

function exportTransactionsToCSV(transactions, filename) {
  const headers = ['Date', 'Title', 'Channel / Notes', 'Category', 'Type', 'Amount (INR)', 'Payment Method'];
  const rows = transactions.map((t) => [
    t.date,
    `"${String(t.title).replace(/"/g, '""')}"`,
    `"${String(t.subtitle).replace(/"/g, '""')}"`,
    `"${t.category}"`,
    t.type,
    Number(t.amount).toFixed(2),
    `"${String(t.paymentMethod).replace(/"/g, '""')}"`,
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

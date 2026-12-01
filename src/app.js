import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import './styles.css';

import $ from 'jquery';
import * as bootstrap from 'bootstrap';
import { registerSW } from 'virtual:pwa-register';

import {
  CODE_GS_SOURCE,
  DEFAULT_CATEGORY_BUDGETS,
  DEFAULT_STATIC_COMMITMENTS,
  createInitialFinanceState,
  escapeHtml,
  exportTransactionsToCSV,
  formatINR,
  formatMonthCycleFromKey,
  getCurrentMonthInfo,
  getMonthDateBounds,
} from './data.js';
import {
  getNotificationPermission,
  pingAppsScript,
  pullStateFromSheet,
  pushStateToSheet,
  requestBrowserNotificationPermission,
  sendBrowserNotification,
} from './sheetsAndNotifications.js';
import {
  calculateSipProjection,
  getActiveBudgets,
  getActiveMonth,
  renderAnalyticsView,
  renderBorrowLendView,
  renderBudgetView,
  renderCalendarView,
  renderDashboardView,
  renderLedgerView,
  renderLoansView,
  renderNotificationsMenuHTML,
  renderSavingsView,
  renderSidebarHTML,
} from './views.js';

const STORAGE_KEY = 'rupeeflow_finance_state_v3';
const SHEETS_KEY = 'rupeeflow_sheets_config_v1';
const NOTIF_KEY = 'rupeeflow_notif_settings_v1';
const THEME_KEY = 'rupeeflow_theme_v1';

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.months) && parsed.months.length > 0) {
        return {
          ...parsed,
          staticCommitments:
            parsed.staticCommitments && parsed.staticCommitments.length > 0
              ? parsed.staticCommitments
              : DEFAULT_STATIC_COMMITMENTS.map((s) => ({ ...s, completedMonths: [] })),
          borrowLend: parsed.borrowLend || [],
          loans: parsed.loans || [],
          goals: parsed.goals || [],
          transactions: parsed.transactions || [],
        };
      }
    }
  } catch {
    // Fallback to clean current-month baseline
  }
  return createInitialFinanceState();
}

function loadSheetsConfig() {
  try {
    const raw = localStorage.getItem(SHEETS_KEY);
    if (raw) return JSON.parse(raw);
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

function loadNotifSettings() {
  try {
    const raw = localStorage.getItem(NOTIF_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return {
    enabled: false,
    budgetAlerts: true,
    emiAlerts: true,
  };
}

function loadTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  return 'dark';
}

// Application Runtime Store
let state = loadInitialState();
let sheetsConfig = loadSheetsConfig();
let notifSettings = loadNotifSettings();
let notifPermission = getNotificationPermission();
let theme = loadTheme();
let activeSection = 'dashboard';
let syncStatus = 'idle';
let syncError = null;
let syncTimer = null;

// PWA Install & Online tracking
let deferredPrompt = null;
let isPWAInstalled =
  typeof window !== 'undefined' &&
  (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true);
const isIOSDevice =
  typeof navigator !== 'undefined' &&
  /iPad|iPhone|iPod/.test(navigator.userAgent) &&
  !window.MSStream;

// View-local UI State
const uiState = {
  donutMode: 'actual',
  selectedDonutCat: null,
  dashLedgerFilter: 'all',
  showAddStatic: false,
  editingCapCategory: null,
  ledgerSearch: '',
  ledgerCategory: 'All',
  ledgerGroup: 'all',
  ledgerSort: 'date-desc',
  borrowDirection: 'lent',
  borrowFilter: 'all',
  showAddLoan: false,
  showAddGoal: false,
  sipMonthly: 2500,
  sipYears: 5,
  sipReturn: 14,
  selectedCalDay: null,
  salaryMode: 'current',
};

function showToast(msg) {
  $('#rf-toast-body').text(msg);
  const el = document.getElementById('rf-toast');
  if (el) {
    bootstrap.Toast.getOrCreateInstance(el, { delay: 3200 }).show();
  }
}

function applyTheme(nextTheme) {
  theme = nextTheme;
  if (theme === 'dark') {
    document.documentElement.classList.add('dark');
    $('#hdr-theme-icon').removeClass('bi-moon').addClass('bi-sun');
  } else {
    document.documentElement.classList.remove('dark');
    $('#hdr-theme-icon').removeClass('bi-sun').addClass('bi-moon');
  }
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}

function persistAll() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    localStorage.setItem(SHEETS_KEY, JSON.stringify(sheetsConfig));
    localStorage.setItem(NOTIF_KEY, JSON.stringify(notifSettings));
  } catch {
    // ignore
  }
}

function scheduleAutoSync() {
  if (!sheetsConfig.scriptUrl || !sheetsConfig.autoSync) return;
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(async () => {
    try {
      syncStatus = 'syncing';
      syncError = null;
      renderAppShell();
      const res = await pushStateToSheet(sheetsConfig.scriptUrl, state);
      if (res.ok) {
        sheetsConfig = {
          ...sheetsConfig,
          spreadsheetName: res.spreadsheetName || sheetsConfig.spreadsheetName,
          lastSyncedAt: res.syncedAt || new Date().toISOString(),
        };
        syncStatus = 'idle';
      } else {
        syncStatus = 'error';
        syncError = res.error || 'Failed to sync with Google Sheet';
      }
    } catch (err) {
      syncStatus = 'error';
      syncError = err instanceof Error ? err.message : 'Network error syncing Google Sheet';
    }
    persistAll();
    renderAppShell();
  }, 800);
}

function mutateState(updater, skipSync = false) {
  state = {
    ...updater(state),
    lastSavedAt: new Date().toISOString(),
  };
  persistAll();
  renderApp();
  if (!skipSync) scheduleAutoSync();
}

function renderHeaderControls() {
  const activeMonth = getActiveMonth(state);
  $('#hdr-month-label').text(activeMonth.label);
  $('#hdr-salary-val').text(formatINR(activeMonth.salary));
  $('#hdr-profile-cycle').text(`${activeMonth.label} · Active`);
  $('#hdr-sheets-label').text(sheetsConfig.scriptUrl ? 'Sheet Linked' : 'Google Sheet');

  const monthItems = state.months
    .map((m) => {
      const active = m.key === activeMonth.key;
      return `
        <li>
          <button type="button" class="dropdown-item rf-dropdown-item d-flex align-items-center justify-content-between py-2 ${active ? 'active fw-bold' : ''}" data-select-month="${escapeHtml(m.key)}">
            <span>${escapeHtml(m.label)}</span>
            <span class="font-mono-tabular small">${formatINR(m.salary)}</span>
          </button>
        </li>
      `;
    })
    .join('');

  $('#hdr-month-menu').html(`
    ${monthItems}
    <li><hr class="dropdown-divider" style="border-color: var(--border-subtle);" /></li>
    <li>
      <button type="button" class="dropdown-item rf-dropdown-item rf-text-tertiary fw-semibold py-2" data-open-salary-new>
        <i class="bi bi-plus-circle me-1"></i>Add New Month Salary
      </button>
    </li>
  `);

  const pendingLoans = state.loans.filter((l) => !l.clearedMonths.includes(activeMonth.key));
  const badge = $('#hdr-notif-badge');
  if (pendingLoans.length > 0) {
    badge.text(String(pendingLoans.length)).removeClass('d-none');
  } else {
    badge.addClass('d-none');
  }
  $('#hdr-notif-menu').html(renderNotificationsMenuHTML(state, notifSettings, notifPermission));
}

function renderAppShell() {
  const sidebarHtml = renderSidebarHTML(state, activeSection, sheetsConfig);
  $('#rf-sidebar-desktop').html(sidebarHtml);
  $('#rf-sidebar-mobile').html(sidebarHtml);
  renderHeaderControls();
  renderSheetsModalState();
  renderMobileAppModalState();
}

function renderMainSection() {
  let html = '';
  switch (activeSection) {
    case 'dashboard':
      html = renderDashboardView(state, sheetsConfig, syncStatus, uiState);
      break;
    case 'ledger':
      html = renderLedgerView(state, uiState);
      break;
    case 'budget':
      html = renderBudgetView(state);
      break;
    case 'borrow':
      html = renderBorrowLendView(state, uiState);
      break;
    case 'loans':
      html = renderLoansView(state, uiState);
      break;
    case 'savings':
      html = renderSavingsView(state, uiState);
      break;
    case 'analytics':
      html = renderAnalyticsView(state);
      break;
    case 'calendar':
      html = renderCalendarView(state, uiState);
      break;
    default:
      html = renderDashboardView(state, sheetsConfig, syncStatus, uiState);
  }
  $('#rf-main').html(html);

  if (uiState.editingCapCategory) {
    const inputEl = $(`.rf-cap-input[data-cap-category="${uiState.editingCapCategory}"]`);
    if (inputEl.length) inputEl.trigger('focus').trigger('select');
  }
}

function renderApp() {
  renderAppShell();
  renderMainSection();
}

// Modals helpers
function updateExpenseLivePreview() {
  const activeMonth = getActiveMonth(state);
  const budgets = getActiveBudgets(state, activeMonth.key);
  const cat = String($('#exp-category').val() || 'Food & Fridge');
  const editingId = String($('#exp-editing-id').val() || '');
  const amount = Number($('#exp-amount').val()) || 0;
  const type = String($('#exp-type').val() || 'debit');

  const cap = budgets.find((b) => b.category === cat)?.allocated || 0;
  const previewBox = $('#exp-live-preview');
  if (cap <= 0) {
    previewBox.addClass('d-none');
    return;
  }

  const existingSpent = state.transactions
    .filter(
      (t) =>
        t.monthKey === activeMonth.key &&
        t.category === cat &&
        t.type === 'debit' &&
        t.id !== editingId
    )
    .reduce((s, t) => s + t.amount, 0);
  const currentRem = cap - existingSpent;
  const afterRem = type === 'debit' ? currentRem - amount : currentRem + amount;

  const arrowHtml =
    amount > 0
      ? ` &rarr; <strong class="${afterRem < 0 ? 'rf-text-error' : 'rf-text-tertiary'}">${formatINR(afterRem)}</strong>`
      : '';

  previewBox
    .removeClass('d-none')
    .html(`
      <span class="rf-text-secondary"><strong>${escapeHtml(cat)}</strong> Budget: <span class="font-mono-tabular fw-semibold rf-text-primary">${formatINR(cap)}</span></span>
      <span class="font-mono-tabular">Remaining: <span class="rf-text-muted">${formatINR(currentRem)}</span>${arrowHtml}</span>
    `);
}

function openExpenseModal({ tx = null, defaultDate = null, defaultCategory = null } = {}) {
  const activeMonth = getActiveMonth(state);
  const bounds = getMonthDateBounds(activeMonth.key);

  $('#exp-date').attr('min', bounds.min).attr('max', bounds.max);

  if (tx) {
    $('#exp-modal-heading').text('Edit Ledger Transaction');
    $('#exp-submit-label').text('Save Changes');
    $('#exp-editing-id').val(tx.id);
    $('#exp-amount').val(String(tx.amount));
    $('#exp-category').val(tx.category);
    $('#exp-date').val(tx.date);
    $('#exp-method').val(tx.paymentMethod);
    $('#exp-title').val(tx.title);
    $('#exp-type').val(tx.type);
    $('#exp-subtitle').val(tx.subtitle);
  } else {
    $('#exp-modal-heading').text('Log Today’s Expense');
    $('#exp-submit-label').text('Update Today’s Spend');
    $('#exp-editing-id').val('');
    $('#exp-amount').val('');
    $('#exp-category').val(defaultCategory || 'Food & Fridge');
    $('#exp-date').val(defaultDate || bounds.defaultDate);
    $('#exp-method').val('UPI (GPay / PhonePe)');
    $('#exp-title').val('');
    $('#exp-type').val('debit');
    $('#exp-subtitle').val('');
  }

  updateExpenseLivePreview();
  const modalEl = document.getElementById('expenseModal');
  if (modalEl) {
    bootstrap.Modal.getOrCreateInstance(modalEl).show();
    setTimeout(() => $('#exp-amount').trigger('focus'), 180);
  }
}

function setSalaryModalMode(mode) {
  uiState.salaryMode = mode;
  const activeMonth = getActiveMonth(state);
  const current = getCurrentMonthInfo();

  $('#sal-tab-current').toggleClass('active', mode === 'current');
  $('#sal-tab-new').toggleClass('active', mode === 'new');

  if (mode === 'new') {
    $('#sal-month-wrap').removeClass('d-none');
    $('#sal-month-input').attr('min', current.key).val(current.key);
    $('#sal-amount-input').val('');
    $('#sal-submit-btn').text('Add Month Salary');
  } else {
    $('#sal-month-wrap').addClass('d-none');
    $('#sal-amount-input').val(String(activeMonth.salary));
    $('#sal-submit-btn').text('Save Salary');
  }
}

function openSalaryModal(mode = 'current') {
  setSalaryModalMode(mode);
  const modalEl = document.getElementById('salaryModal');
  if (modalEl) {
    bootstrap.Modal.getOrCreateInstance(modalEl).show();
    setTimeout(() => $('#sal-amount-input').trigger('focus'), 180);
  }
}

function renderSheetsModalState() {
  $('#sheets-code-preview').text(CODE_GS_SOURCE);
  if (document.activeElement !== document.getElementById('sheets-url-input')) {
    $('#sheets-url-input').val(sheetsConfig.scriptUrl || '');
  }
  $('#sheets-autosync-chk').prop('checked', Boolean(sheetsConfig.autoSync));

  const statusText =
    syncStatus === 'syncing'
      ? 'Syncing...'
      : sheetsConfig.scriptUrl
      ? `Connected (${sheetsConfig.spreadsheetName || 'Google Sheet'})`
      : '';
  $('#sheets-status-text').text(statusText);

  if (sheetsConfig.scriptUrl) {
    $('#sheets-action-btns').removeClass('d-none');
  } else {
    $('#sheets-action-btns').addClass('d-none');
  }

  if (syncError) {
    $('#sheets-error-box').text(syncError).removeClass('d-none');
  } else {
    $('#sheets-error-box').addClass('d-none');
  }
}

function renderMobileAppModalState() {
  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
  $('#pwa-share-url').val(shareUrl);

  const area = $('#pwa-install-area');
  if (isPWAInstalled) {
    area.html(
      '<div class="rf-text-tertiary fw-semibold"><i class="bi bi-check-circle-fill me-1"></i>RupeeFlow is installed on this device.</div>'
    );
  } else if (deferredPrompt) {
    area.html(`
      <p class="mb-2">Install RupeeFlow directly onto your Android or desktop home screen with offline storage.</p>
      <button type="button" id="pwa-trigger-install-btn" class="rf-btn-primary w-100">
        <i class="bi bi-download me-1"></i>Install RupeeFlow App Now
      </button>
    `);
  } else if (isIOSDevice) {
    area.html(
      '<p class="mb-0">On iPhone / iPad Safari: tap <strong>Share</strong> &rarr; <strong>Add to Home Screen</strong>.</p>'
    );
  } else {
    area.html(
      '<p class="mb-0">In Chrome / Edge mobile browser menu (&#8942;), tap <strong>Add to Home screen</strong> or <strong>Install app</strong>.</p>'
    );
  }
}

function openSheetsModal() {
  renderSheetsModalState();
  const modalEl = document.getElementById('sheetsModal');
  if (modalEl) bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

function openMobileAppModal() {
  renderMobileAppModalState();
  const modalEl = document.getElementById('mobileAppModal');
  if (modalEl) bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

function closeMobileOffcanvasIfOpen() {
  const el = document.getElementById('rf-mobile-offcanvas');
  if (el) {
    const instance = bootstrap.Offcanvas.getInstance(el);
    if (instance) instance.hide();
  }
}

// Actions
function handleToggleStaticCommitment(commitmentId) {
  const activeMonth = getActiveMonth(state);
  const item = state.staticCommitments.find((s) => s.id === commitmentId);
  if (!item) return;

  const currentInfo = getCurrentMonthInfo();
  const postDate = activeMonth.key === currentInfo.key ? currentInfo.todayIso : `${activeMonth.key}-01`;
  const isDone = item.completedMonths.includes(activeMonth.key);

  mutateState((prev) => {
    const updatedCommitments = prev.staticCommitments.map((s) => {
      if (s.id !== commitmentId) return s;
      return {
        ...s,
        completedMonths: isDone
          ? s.completedMonths.filter((m) => m !== prev.activeMonthKey)
          : [...s.completedMonths, prev.activeMonthKey],
      };
    });

    const updatedTransactions = isDone
      ? prev.transactions.filter(
          (t) => !(t.monthKey === prev.activeMonthKey && t.staticCommitmentId === commitmentId)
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
            type: 'debit',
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

  if (!isDone) {
    const remainingCount = state.staticCommitments.filter(
      (s) => !s.completedMonths.includes(activeMonth.key)
    ).length;
    if (remainingCount === 0) {
      showToast('This month is Success! All static commitments completed.');
      if (notifSettings.enabled && notifPermission === 'granted') {
        sendBrowserNotification(
          `RupeeFlow: ${activeMonth.label} Success!`,
          'All fixed monthly commitments have been ticked & cleared.'
        );
      }
    } else {
      showToast(`Ticked ${item.title} (${formatINR(item.amount)})`);
    }
  } else {
    showToast(`Unchecked ${item.title}`);
  }
}

function handleSaveSalary(monthKey, salary) {
  mutateState((prev) => {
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
      months: nextMonths,
      budgetsByMonth: nextBudgets,
    };
  });
  showToast(`Saved monthly salary (${formatINR(salary)})`);
}

function handleUpdateCategoryCap(category, allocated) {
  mutateState((prev) => {
    const current = prev.budgetsByMonth[prev.activeMonthKey] || DEFAULT_CATEGORY_BUDGETS;
    return {
      ...prev,
      budgetsByMonth: {
        ...prev.budgetsByMonth,
        [prev.activeMonthKey]: current.map((b) => (b.category === category ? { ...b, allocated } : b)),
      },
    };
  });
}

function handleExportCSV() {
  const activeMonth = getActiveMonth(state);
  const monthTxs = state.transactions.filter((t) => t.monthKey === activeMonth.key);
  exportTransactionsToCSV(monthTxs, `RupeeFlow_${activeMonth.key}.csv`);
  showToast(`Exported RupeeFlow_${activeMonth.key}.csv`);
}

async function handlePushSheet() {
  if (!sheetsConfig.scriptUrl) {
    openSheetsModal();
    return;
  }
  try {
    syncStatus = 'syncing';
    syncError = null;
    renderAppShell();
    const res = await pushStateToSheet(sheetsConfig.scriptUrl, state);
    if (res.ok) {
      sheetsConfig = {
        ...sheetsConfig,
        spreadsheetName: res.spreadsheetName || sheetsConfig.spreadsheetName,
        lastSyncedAt: res.syncedAt || new Date().toISOString(),
      };
      syncStatus = 'idle';
      showToast('Synced all data to Google Sheet');
    } else {
      syncStatus = 'error';
      syncError = res.error || 'Sync failed';
    }
  } catch (err) {
    syncStatus = 'error';
    syncError = err instanceof Error ? err.message : 'Sync failed';
  }
  persistAll();
  renderAppShell();
}

// Initialize on DOM Ready using jQuery
$(function () {
  applyTheme(theme);
  renderApp();

  // Register Service Worker
  try {
    registerSW({ immediate: true });
  } catch {
    // ignore if unavailable
  }

  // PWA & Online listeners
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    renderMobileAppModalState();
  });

  window.addEventListener('appinstalled', () => {
    isPWAInstalled = true;
    deferredPrompt = null;
    renderMobileAppModalState();
    showToast('RupeeFlow installed on device');
  });

  const syncOnlineIndicator = () => {
    if (navigator.onLine) $('#rf-offline-banner').addClass('d-none');
    else $('#rf-offline-banner').removeClass('d-none');
  };
  syncOnlineIndicator();
  window.addEventListener('online', syncOnlineIndicator);
  window.addEventListener('offline', syncOnlineIndicator);

  // Navigation & Global Triggers (Delegated jQuery)
  $(document).on('click', '[data-nav]', function () {
    const next = $(this).attr('data-nav');
    if (next) {
      activeSection = next;
      closeMobileOffcanvasIfOpen();
      renderApp();
    }
  });

  $(document).on('click', '[data-select-month]', function () {
    const mk = $(this).attr('data-select-month');
    if (mk) {
      mutateState((prev) => ({ ...prev, activeMonthKey: mk }));
    }
  });

  $(document).on('click', '[data-open-salary], #hdr-salary-btn', () => openSalaryModal('current'));
  $(document).on('click', '[data-open-salary-new]', () => openSalaryModal('new'));
  $(document).on('click', '[data-open-sheets], #hdr-sheets-btn, #menu-sheets-sync', openSheetsModal);
  $(document).on('click', '[data-open-mobile-app], #hdr-mobile-app-btn, #menu-mobile-app', openMobileAppModal);
  $(document).on('click', '#hdr-add-expense-btn', () => openExpenseModal());
  $(document).on('click', '[data-open-expense]', function () {
    const cat = $(this).attr('data-open-expense') || null;
    openExpenseModal({ defaultCategory: cat });
  });
  $(document).on('click', '[data-open-expense-date]', function () {
    const dateIso = $(this).attr('data-open-expense-date') || null;
    openExpenseModal({ defaultDate: dateIso });
  });

  $(document).on('click', '#hdr-theme-btn', () => {
    applyTheme(theme === 'dark' ? 'light' : 'dark');
  });

  $(document).on('click', '[data-export-csv], #menu-export-csv', handleExportCSV);

  $(document).on('click', '#menu-reset-all', () => {
    const activeMonth = getActiveMonth(state);
    state = createInitialFinanceState(activeMonth.salary);
    persistAll();
    renderApp();
    scheduleAutoSync();
    showToast('Cleared entries for current month');
  });

  // Notifications dropdown
  $(document).on('click', '#notif-enable-btn', async () => {
    notifPermission = await requestBrowserNotificationPermission();
    if (notifPermission === 'granted') {
      notifSettings = { ...notifSettings, enabled: true };
      const activeMonth = getActiveMonth(state);
      sendBrowserNotification(
        'RupeeFlow Notifications Active',
        `Tracking ${activeMonth.label} spending, static commitments, and EMI alerts.`
      );
      showToast('Browser notifications enabled');
    } else if (notifPermission === 'denied') {
      showToast('Notification permission denied in browser settings');
    } else {
      showToast('Browser notifications unavailable in this frame');
    }
    persistAll();
    renderHeaderControls();
  });

  $(document).on('change', '#notif-toggle-budget', function () {
    notifSettings = { ...notifSettings, budgetAlerts: $(this).is(':checked') };
    persistAll();
  });

  $(document).on('change', '#notif-toggle-emi', function () {
    notifSettings = { ...notifSettings, emiAlerts: $(this).is(':checked') };
    persistAll();
  });

  $(document).on('click', '#notif-test-btn', () => {
    const activeMonth = getActiveMonth(state);
    const sent = sendBrowserNotification(
      'RupeeFlow Daily Reminder',
      `Log today’s expenses for ${activeMonth.label} to keep your category balances accurate.`
    );
    showToast(sent ? 'Test notification sent' : 'Allow browser notifications first');
  });

  // Dashboard Interactive Handlers
  $(document).on('click', '[data-toggle-static]', function () {
    const id = $(this).attr('data-toggle-static');
    if (id) handleToggleStaticCommitment(id);
  });

  $(document).on('click', '#dash-toggle-add-static', () => {
    uiState.showAddStatic = !uiState.showAddStatic;
    renderMainSection();
  });

  $(document).on('submit', '#dash-add-static-form', function (e) {
    e.preventDefault();
    const title = String($('#new-static-title').val() || '').trim();
    const amount = Number($('#new-static-amount').val());
    const category = String($('#new-static-category').val() || 'Miscellaneous');
    if (!title || !amount || amount <= 0) return;

    mutateState((prev) => ({
      ...prev,
      staticCommitments: [
        ...prev.staticCommitments,
        { id: `sc-${Date.now()}`, title, amount, category, completedMonths: [] },
      ],
    }));
    uiState.showAddStatic = false;
    renderMainSection();
    showToast(`Added ${title} (${formatINR(amount)}) to static checklist`);
  });

  $(document).on('click', '[data-edit-cap]', function () {
    uiState.editingCapCategory = $(this).attr('data-edit-cap') || null;
    renderMainSection();
  });

  $(document).on('blur', '.rf-cap-input', function () {
    const cat = $(this).attr('data-cap-category');
    const val = Number($(this).val());
    uiState.editingCapCategory = null;
    if (cat && !Number.isNaN(val) && val >= 0) {
      handleUpdateCategoryCap(cat, val);
    } else {
      renderMainSection();
    }
  });

  $(document).on('keydown', '.rf-cap-input', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      $(this).trigger('blur');
    } else if (e.key === 'Escape') {
      uiState.editingCapCategory = null;
      renderMainSection();
    }
  });

  $(document).on('click', '[data-donut-mode]', function () {
    uiState.donutMode = $(this).attr('data-donut-mode') || 'actual';
    renderMainSection();
  });

  $(document).on('click', '[data-donut-cat]', function () {
    const cat = $(this).attr('data-donut-cat');
    uiState.selectedDonutCat = uiState.selectedDonutCat === cat ? null : cat;
    renderMainSection();
  });

  $(document).on('click', '[data-dash-ledger-filter]', function () {
    uiState.dashLedgerFilter = $(this).attr('data-dash-ledger-filter') || 'all';
    renderMainSection();
  });

  $(document).on('click', '[data-edit-tx]', function () {
    const id = $(this).attr('data-edit-tx');
    const tx = state.transactions.find((t) => t.id === id);
    if (tx) openExpenseModal({ tx });
  });

  $(document).on('click', '[data-delete-tx]', function () {
    const id = $(this).attr('data-delete-tx');
    const target = state.transactions.find((t) => t.id === id);
    mutateState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== id),
      staticCommitments: target?.staticCommitmentId
        ? prev.staticCommitments.map((s) =>
            s.id === target.staticCommitmentId
              ? { ...s, completedMonths: s.completedMonths.filter((m) => m !== target.monthKey) }
              : s
          )
        : prev.staticCommitments,
    }));
    showToast('Transaction removed');
  });

  $(document).on('click', '#dash-sync-sheet', handlePushSheet);

  // Ledger View Filters
  $(document).on('input', '#ledger-search', function () {
    uiState.ledgerSearch = String($(this).val() || '');
    const caretPos = this.selectionStart;
    renderMainSection();
    const restored = document.getElementById('ledger-search');
    if (restored) {
      restored.focus();
      if (typeof caretPos === 'number') restored.setSelectionRange(caretPos, caretPos);
    }
  });

  $(document).on('change', '#ledger-category-filter', function () {
    uiState.ledgerCategory = String($(this).val() || 'All');
    renderMainSection();
  });

  $(document).on('click', '[data-ledger-group]', function () {
    uiState.ledgerGroup = $(this).attr('data-ledger-group') || 'all';
    renderMainSection();
  });

  $(document).on('click', '#ledger-sort-btn', () => {
    const order = ['date-desc', 'date-asc', 'amount-desc', 'amount-asc'];
    const nextIdx = (order.indexOf(uiState.ledgerSort) + 1) % order.length;
    uiState.ledgerSort = order[nextIdx];
    renderMainSection();
  });

  $(document).on('click', '#ledger-clear-filters', () => {
    uiState.ledgerSearch = '';
    uiState.ledgerCategory = 'All';
    uiState.ledgerGroup = 'all';
    renderMainSection();
  });

  // Budget View
  $(document).on('submit', '#budget-salary-form', function (e) {
    e.preventDefault();
    const num = Number($('#budget-salary-input').val());
    if (!Number.isNaN(num) && num >= 0) {
      handleSaveSalary(getActiveMonth(state).key, num);
    }
  });

  $(document).on('change', '.budget-cap-input', function () {
    const cat = $(this).attr('data-budget-cat');
    const val = Number($(this).val());
    if (cat && !Number.isNaN(val) && val >= 0) {
      handleUpdateCategoryCap(cat, val);
    }
  });

  $(document).on('click', '#budget-reset-btn', () => {
    const activeMonth = getActiveMonth(state);
    mutateState((prev) => ({
      ...prev,
      budgetsByMonth: {
        ...prev.budgetsByMonth,
        [prev.activeMonthKey]: DEFAULT_CATEGORY_BUDGETS.map((b) => ({ ...b })),
      },
    }));
    showToast(`Cleared budget caps for ${activeMonth.shortLabel}`);
  });

  // Borrow & Give View
  $(document).on('click', '[data-borrow-dir]', function () {
    uiState.borrowDirection = $(this).attr('data-borrow-dir') || 'lent';
    renderMainSection();
  });

  $(document).on('click', '[data-borrow-filter]', function () {
    uiState.borrowFilter = $(this).attr('data-borrow-filter') || 'all';
    renderMainSection();
  });

  $(document).on('submit', '#borrow-form', function (e) {
    e.preventDefault();
    const activeMonth = getActiveMonth(state);
    const personName = String($('#borrow-person').val() || '').trim();
    const amount = Number($('#borrow-amount').val());
    const date = String($('#borrow-date').val() || '');
    const note = String($('#borrow-note').val() || '').trim();
    if (!personName || !amount || amount <= 0) return;

    const dir = uiState.borrowDirection || 'lent';
    const entry = {
      id: `bl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      monthKey: date.slice(0, 7) || activeMonth.key,
      direction: dir,
      personName,
      amount,
      date,
      note: note || (dir === 'lent' ? 'Given to friend/contact' : 'Borrowed amount'),
      settled: false,
    };
    mutateState((prev) => ({ ...prev, borrowLend: [entry, ...prev.borrowLend] }));
    showToast(
      dir === 'lent'
        ? `Recorded ${formatINR(amount)} given to ${personName}`
        : `Recorded ${formatINR(amount)} borrowed from ${personName}`
    );
  });

  $(document).on('click', '[data-toggle-borrow]', function () {
    const id = $(this).attr('data-toggle-borrow');
    const today = getCurrentMonthInfo().todayIso;
    mutateState((prev) => ({
      ...prev,
      borrowLend: prev.borrowLend.map((b) =>
        b.id === id ? { ...b, settled: !b.settled, settledDate: !b.settled ? today : undefined } : b
      ),
    }));
  });

  $(document).on('click', '[data-delete-borrow]', function () {
    const id = $(this).attr('data-delete-borrow');
    mutateState((prev) => ({ ...prev, borrowLend: prev.borrowLend.filter((b) => b.id !== id) }));
    showToast('Removed Borrow/Give record');
  });

  // Loans View
  $(document).on('click', '#loans-toggle-add', () => {
    uiState.showAddLoan = !uiState.showAddLoan;
    renderMainSection();
  });

  $(document).on('click', '#loans-cancel-add', () => {
    uiState.showAddLoan = false;
    renderMainSection();
  });

  $(document).on('submit', '#loans-add-form', function (e) {
    e.preventDefault();
    const name = String($('#loan-name').val() || '').trim();
    const lender = String($('#loan-lender').val() || '').trim() || name;
    const emiVal = Number($('#loan-emi').val());
    const tenureMonths = 24;
    const principalVal = Number($('#loan-principal').val()) || emiVal * tenureMonths;
    const dueDay = Math.min(28, Math.max(1, Number($('#loan-due').val()) || 15));
    const interestRate = Number($('#loan-rate').val()) || 10.5;
    const channel = String($('#loan-channel').val() || 'Bank Auto-Debit');
    if (!name || !emiVal || emiVal <= 0) return;

    mutateState((prev) => ({
      ...prev,
      loans: [
        ...prev.loans,
        {
          id: `loan-${Date.now()}`,
          name,
          lender,
          category: 'HDFC Loan',
          mandateCode: `Mandate #${Math.floor(1000 + Math.random() * 9000)}`,
          monthlyEmi: emiVal,
          dueDay,
          principalTotal: principalVal,
          principalRemaining: principalVal,
          interestRate,
          tenureMonths,
          paidMonths: 0,
          channel,
          accentColor: '#c1c1ff',
          clearedMonths: [],
        },
      ],
    }));
    uiState.showAddLoan = false;
    renderMainSection();
    showToast(`Added ${name} to EMI register`);
  });

  $(document).on('click', '[data-toggle-loan]', function () {
    const loanId = $(this).attr('data-toggle-loan');
    mutateState((prev) => ({
      ...prev,
      loans: prev.loans.map((loan) => {
        if (loan.id !== loanId) return loan;
        const already = loan.clearedMonths.includes(prev.activeMonthKey);
        const clearedMonths = already
          ? loan.clearedMonths.filter((m) => m !== prev.activeMonthKey)
          : [...loan.clearedMonths, prev.activeMonthKey];
        const delta = already ? 1 : -1;
        return {
          ...loan,
          clearedMonths,
          paidMonths: Math.max(0, Math.min(loan.tenureMonths, loan.paidMonths - delta)),
          principalRemaining: Math.max(0, loan.principalRemaining + delta * loan.monthlyEmi),
        };
      }),
    }));
  });

  $(document).on('click', '[data-delete-loan]', function () {
    const loanId = $(this).attr('data-delete-loan');
    mutateState((prev) => ({ ...prev, loans: prev.loans.filter((l) => l.id !== loanId) }));
    showToast('Removed loan entry');
  });

  // Savings View
  $(document).on('click', '#savings-toggle-add', () => {
    uiState.showAddGoal = !uiState.showAddGoal;
    renderMainSection();
  });

  $(document).on('click', '#savings-cancel-add', () => {
    uiState.showAddGoal = false;
    renderMainSection();
  });

  $(document).on('submit', '#savings-add-form', function (e) {
    e.preventDefault();
    const activeMonth = getActiveMonth(state);
    const name = String($('#goal-name').val() || '').trim();
    const kind = String($('#goal-kind').val() || 'savings');
    const targetAmount = Number($('#goal-target').val());
    const monthlyContribution = Number($('#goal-monthly').val()) || 1000;
    if (!name || !targetAmount || targetAmount <= 0) return;

    mutateState((prev) => ({
      ...prev,
      goals: [
        ...prev.goals,
        {
          id: `goal-${Date.now()}`,
          name,
          kind,
          category: kind === 'investment' ? 'Mutual Fund' : 'Sabarimala',
          targetAmount,
          currentAmount: 0,
          monthlyContribution,
          institution: 'Personal Account',
          expectedReturnPct: kind === 'investment' ? 12 : undefined,
          nextDueDate: `${activeMonth.key}-10`,
        },
      ],
    }));
    uiState.showAddGoal = false;
    renderMainSection();
    showToast(`Created ${name}`);
  });

  $(document).on('click', '[data-contribute-goal]', function () {
    const goalId = $(this).attr('data-contribute-goal');
    const goal = state.goals.find((g) => g.id === goalId);
    if (!goal) return;
    const activeMonth = getActiveMonth(state);
    const cur = getCurrentMonthInfo();
    const dateIso = activeMonth.key === cur.key ? cur.todayIso : `${activeMonth.key}-01`;

    mutateState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId ? { ...g, currentAmount: g.currentAmount + goal.monthlyContribution } : g
      ),
      transactions: [
        {
          id: `tx-goal-${Date.now()}`,
          monthKey: prev.activeMonthKey,
          title: goal.name,
          subtitle: `${goal.institution} Contribution`,
          category: goal.category,
          amount: goal.monthlyContribution,
          date: dateIso,
          paymentMethod: 'Bank Auto-Debit',
          type: 'debit',
        },
        ...prev.transactions,
      ],
    }));
    showToast(`Added contribution to ${goal.name}`);
  });

  $(document).on('input', '#sip-monthly, #sip-years, #sip-return', function () {
    uiState.sipMonthly = Math.max(0, Number($('#sip-monthly').val()) || 0);
    uiState.sipYears = Math.max(1, Math.min(30, Number($('#sip-years').val()) || 1));
    uiState.sipReturn = Math.max(1, Math.min(30, Number($('#sip-return').val()) || 1));
    const sip = calculateSipProjection(uiState.sipMonthly, uiState.sipYears, uiState.sipReturn);
    $('#sip-invested').text(formatINR(sip.invested));
    $('#sip-gains').text(`+${formatINR(sip.gains)}`);
    $('#sip-fv').text(formatINR(sip.futureValue));
  });

  // Calendar View
  $(document).on('click', '[data-cal-day]', function () {
    uiState.selectedCalDay = Number($(this).attr('data-cal-day')) || 1;
    renderMainSection();
  });

  // Expense Modal Form & Live Preview
  $(document).on('input change', '#exp-amount, #exp-category, #exp-type', updateExpenseLivePreview);

  $(document).on('submit', '#expense-form', function (e) {
    e.preventDefault();
    const activeMonth = getActiveMonth(state);
    const activeBudgets = getActiveBudgets(state, activeMonth.key);

    const existingId = String($('#exp-editing-id').val() || '') || undefined;
    const amount = Number($('#exp-amount').val());
    const category = String($('#exp-category').val() || 'Food & Fridge');
    const date = String($('#exp-date').val() || getCurrentMonthInfo().todayIso);
    const paymentMethod = String($('#exp-method').val() || 'UPI (GPay / PhonePe)');
    const title = String($('#exp-title').val() || '').trim() || `${category} Expense`;
    const type = String($('#exp-type').val() || 'debit');
    const subtitle = String($('#exp-subtitle').val() || '').trim() || paymentMethod;
    const monthKey = date.slice(0, 7) || activeMonth.key;

    if (!amount || amount <= 0) return;

    mutateState((prev) => {
      const nextMonths = prev.months.some((m) => m.key === monthKey)
        ? prev.months
        : [...prev.months, formatMonthCycleFromKey(monthKey, 0)];
      const nextBudgets = prev.budgetsByMonth[monthKey]
        ? prev.budgetsByMonth
        : { ...prev.budgetsByMonth, [monthKey]: DEFAULT_CATEGORY_BUDGETS.map((b) => ({ ...b })) };

      if (existingId) {
        return {
          ...prev,
          months: nextMonths,
          budgetsByMonth: nextBudgets,
          transactions: prev.transactions.map((t) =>
            t.id === existingId ? { id: existingId, monthKey, title, subtitle, category, amount, date, paymentMethod, type } : t
          ),
        };
      }
      return {
        ...prev,
        activeMonthKey: monthKey,
        months: nextMonths,
        budgetsByMonth: nextBudgets,
        transactions: [
          {
            id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            monthKey,
            title,
            subtitle,
            category,
            amount,
            date,
            paymentMethod,
            type,
          },
          ...prev.transactions,
        ],
      };
    });

    bootstrap.Modal.getInstance(document.getElementById('expenseModal'))?.hide();

    if (type === 'debit') {
      const cap = activeBudgets.find((b) => b.category === category)?.allocated || 0;
      const spentNow = state.transactions
        .filter((t) => t.monthKey === monthKey && t.category === category && t.type === 'debit')
        .reduce((s, t) => s + t.amount, 0);
      const rem = cap - spentNow;
      if (cap > 0) {
        showToast(`${category}: ${formatINR(rem)} remaining of ${formatINR(cap)}`);
        if (notifSettings.enabled && notifSettings.budgetAlerts && notifPermission === 'granted') {
          if (rem < 0) {
            sendBrowserNotification(`RupeeFlow Alert: ${category} Over Budget`, `Spent ${formatINR(spentNow)} vs cap ${formatINR(cap)}.`);
          } else if (rem <= cap * 0.2) {
            sendBrowserNotification(`RupeeFlow: Low ${category} Balance`, `Only ${formatINR(rem)} remaining out of ${formatINR(cap)}.`);
          }
        }
      } else {
        showToast(existingId ? 'Transaction updated' : `Logged ${formatINR(amount)} today`);
      }
    } else {
      showToast(existingId ? 'Transaction updated' : 'Credit entry saved');
    }
  });

  // Salary Modal Form
  $(document).on('click', '[data-sal-mode]', function () {
    setSalaryModalMode($(this).attr('data-sal-mode') || 'current');
  });

  $(document).on('submit', '#salary-form', function (e) {
    e.preventDefault();
    const amt = Number($('#sal-amount-input').val());
    if (Number.isNaN(amt) || amt < 0) return;
    const mk = uiState.salaryMode === 'new' ? String($('#sal-month-input').val() || getActiveMonth(state).key) : getActiveMonth(state).key;
    handleSaveSalary(mk, amt);
    bootstrap.Modal.getInstance(document.getElementById('salaryModal'))?.hide();
  });

  // Google Sheets Apps Script Modal
  $(document).on('submit', '#sheets-connect-form', async function (e) {
    e.preventDefault();
    const url = String($('#sheets-url-input').val() || '').trim();
    if (!url) return;
    try {
      syncStatus = 'syncing';
      syncError = null;
      renderSheetsModalState();
      const res = await pingAppsScript(url);
      if (res.ok) {
        sheetsConfig = {
          ...sheetsConfig,
          scriptUrl: url,
          spreadsheetName: res.spreadsheetName || sheetsConfig.spreadsheetName,
        };
        syncStatus = 'idle';
        persistAll();
        renderAppShell();
        showToast(`Connected to ${res.spreadsheetName || 'Google Sheet'}`);
      } else {
        syncStatus = 'error';
        syncError = res.error || 'Could not verify Apps Script endpoint';
        renderSheetsModalState();
      }
    } catch (err) {
      syncStatus = 'error';
      syncError = err instanceof Error ? `${err.message}. Check Apps Script access is "Anyone".` : 'Connection failed';
      renderSheetsModalState();
    }
  });

  $(document).on('change', '#sheets-autosync-chk', function () {
    sheetsConfig = { ...sheetsConfig, autoSync: $(this).is(':checked') };
    persistAll();
  });

  $(document).on('click', '#sheets-push-btn', handlePushSheet);

  $(document).on('click', '#sheets-pull-btn', async () => {
    if (!sheetsConfig.scriptUrl) return;
    try {
      syncStatus = 'syncing';
      syncError = null;
      renderSheetsModalState();
      const res = await pullStateFromSheet(sheetsConfig.scriptUrl);
      if (res.ok && res.state && res.hasData) {
        state = {
          ...res.state,
          staticCommitments:
            res.state.staticCommitments && res.state.staticCommitments.length > 0
              ? res.state.staticCommitments
              : DEFAULT_STATIC_COMMITMENTS.map((s) => ({ ...s, completedMonths: [] })),
          borrowLend: res.state.borrowLend || [],
          loans: res.state.loans || [],
          goals: res.state.goals || [],
          transactions: res.state.transactions || [],
          activeMonthKey: res.state.activeMonthKey || res.state.months[0]?.key || getCurrentMonthInfo().key,
        };
        sheetsConfig = {
          ...sheetsConfig,
          spreadsheetName: res.spreadsheetName || sheetsConfig.spreadsheetName,
          lastSyncedAt: new Date().toISOString(),
        };
        syncStatus = 'idle';
        persistAll();
        renderApp();
        showToast('Loaded data from Google Sheet');
      } else if (res.ok && !res.hasData) {
        syncStatus = 'idle';
        renderSheetsModalState();
        showToast('Google Sheet is empty — click Push All to Sheet to initialize tabs');
      } else {
        syncStatus = 'error';
        syncError = res.error || 'Failed to read Google Sheet';
        renderSheetsModalState();
      }
    } catch (err) {
      syncStatus = 'error';
      syncError = err instanceof Error ? err.message : 'Failed to load from sheet';
      renderSheetsModalState();
    }
  });

  $(document).on('click', '#sheets-disconnect-btn', () => {
    sheetsConfig = { scriptUrl: '', spreadsheetName: '', autoSync: true, lastSyncedAt: null };
    syncError = null;
    persistAll();
    renderAppShell();
    showToast('Disconnected Google Sheet');
  });

  $(document).on('click', '#sheets-copy-code-btn', async () => {
    try {
      await navigator.clipboard.writeText(CODE_GS_SOURCE);
      showToast('Copied Code.gs to clipboard');
    } catch {
      showToast('Could not copy automatically — use Download Code.gs');
    }
  });

  $(document).on('click', '#sheets-download-code-btn', () => {
    const blob = new Blob([CODE_GS_SOURCE], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', 'Code.gs');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });

  // Mobile App / PWA Modal Actions
  $(document).on('click', '#pwa-trigger-install-btn', async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const res = await deferredPrompt.userChoice;
    if (res.outcome === 'accepted') {
      isPWAInstalled = true;
      deferredPrompt = null;
      renderMobileAppModalState();
    }
  });

  $(document).on('click', '#pwa-copy-url-btn', async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('Copied app URL for PWABuilder');
    } catch {
      showToast('Copy the URL from the address bar');
    }
  });
});

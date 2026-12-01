const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'bi-grid-1x2-fill' },
  { id: 'ledger', label: 'Daily Expenses & Ledger', icon: 'bi-journal-text' },
  { id: 'budget', label: 'Monthly Budget & Planning', icon: 'bi-sliders' },
  { id: 'borrow', label: 'Borrow & Give', icon: 'bi-people-fill' },
  { id: 'loans', label: 'Loans & EMIs Tracking', icon: 'bi-bank' },
  { id: 'savings', label: 'Savings & Investments', icon: 'bi-shield-check' },
  { id: 'analytics', label: 'Analytics & Reports', icon: 'bi-bar-chart-line' },
  { id: 'calendar', label: 'Calendar View', icon: 'bi-calendar3' },
];

function getActiveMonth(state) {
  return state.months.find((m) => m.key === state.activeMonthKey) || state.months[0];
}

function getActiveBudgets(state, monthKey) {
  return state.budgetsByMonth[monthKey] || DEFAULT_CATEGORY_BUDGETS;
}

function renderSidebarHTML(state, activeSection, sheetsConfig) {
  const activeMonth = getActiveMonth(state);
  const lastSavedText = state.lastSavedAt
    ? new Date(state.lastSavedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    : 'Saved locally';

  const navHtml = NAV_ITEMS.map((item) => {
    const isActive = item.id === activeSection;
    return `
      <button type="button" class="rf-nav-btn ${isActive ? 'active' : ''}" data-nav="${item.id}">
        <i class="bi ${item.icon} fs-6"></i>
        <span class="text-truncate">${item.label}</span>
      </button>
    `;
  }).join('');

  return `
    <div class="d-flex flex-column gap-3 px-3">
      <div class="d-flex align-items-center gap-2 px-1 pt-1">
        <div class="rf-brand-icon">
          <i class="bi bi-wallet2 fs-5"></i>
        </div>
        <div class="min-w-0">
          <div class="font-display fw-bold rf-text-primary lh-sm">RupeeFlow</div>
          <div class="rf-text-muted text-truncate" style="font-size: 11px;">Personal Finance Treasury</div>
        </div>
      </div>

      <button type="button" class="rf-surface p-3 text-start w-100 border" data-open-salary style="cursor: pointer;">
        <div class="rf-label-xs mb-1">Monthly Salary · ${escapeHtml(activeMonth.shortLabel)}</div>
        <div class="d-flex align-items-baseline justify-content-between gap-2">
          <span class="font-display fs-5 fw-bold font-mono-tabular rf-text-tertiary">${formatINR(activeMonth.salary)}</span>
          <span class="fw-semibold rf-text-accent" style="font-size: 11px;">Edit / Add</span>
        </div>
      </button>

      <nav class="d-flex flex-column gap-1" aria-label="Sidebar Navigation">
        ${navHtml}
      </nav>
    </div>

    <div class="px-3 pt-3 d-flex flex-column gap-2">
      <button type="button" class="rf-btn-surface w-100 d-flex align-items-center justify-content-center gap-2 py-2" data-open-mobile-app>
        <i class="bi bi-phone rf-text-accent"></i>
        <span>Mobile App / APK</span>
      </button>
      <button type="button" class="rf-surface w-100 p-2 px-3 d-flex align-items-center justify-content-between gap-2 text-start" data-open-sheets style="cursor: pointer;">
        <div class="d-flex align-items-center gap-2 min-w-0">
          <i class="bi bi-table ${sheetsConfig.scriptUrl ? 'rf-text-tertiary' : 'rf-text-muted'}"></i>
          <div class="min-w-0">
            <div class="fw-semibold rf-text-primary text-truncate" style="font-size: 12px;">
              ${sheetsConfig.scriptUrl ? 'Google Sheet' : 'Connect Sheet'}
            </div>
            <div class="rf-text-muted text-truncate" style="font-size: 10.5px;">
              ${sheetsConfig.scriptUrl ? escapeHtml(sheetsConfig.spreadsheetName || 'Synced') : 'Code.gs Ready'}
            </div>
          </div>
        </div>
        <span class="font-mono-tabular rf-text-muted flex-shrink-0" style="font-size: 10px;">${lastSavedText}</span>
      </button>
    </div>
  `;
}

function renderNotificationsMenuHTML(state, notifSettings, notifPermission) {
  const activeMonth = getActiveMonth(state);
  const pendingLoans = state.loans.filter((l) => !l.clearedMonths.includes(activeMonth.key));

  const permBadge =
    notifPermission === 'granted'
      ? '<span class="rf-text-tertiary fw-semibold" style="font-size: 11px;">Granted</span>'
      : notifPermission === 'denied'
      ? '<span class="rf-text-error fw-semibold" style="font-size: 11px;">Blocked</span>'
      : '<span class="rf-text-muted fw-semibold" style="font-size: 11px;">Off</span>';

  const enableBtn =
    notifPermission !== 'granted'
      ? `<button type="button" id="notif-enable-btn" class="rf-btn-tertiary w-100 mb-2 py-2">
           <i class="bi bi-bell-fill me-1"></i> Enable Browser Notifications
         </button>`
      : '';

  const loansList =
    pendingLoans.length === 0
      ? '<div class="small rf-text-muted py-2 text-center">No pending EMI alerts this month.</div>'
      : pendingLoans
          .map(
            (l) => `
          <button type="button" class="dropdown-item rf-dropdown-item d-flex align-items-center justify-content-between py-2 px-2" data-nav="loans">
            <span class="text-truncate fw-semibold rf-text-primary">${escapeHtml(l.name)}</span>
            <span class="font-mono-tabular rf-text-error fw-bold">${formatINR(l.monthlyEmi)}</span>
          </button>`
          )
          .join('');

  return `
    <div class="d-flex align-items-center justify-content-between mb-2 pb-2 border-bottom" style="border-color: var(--border-subtle) !important;">
      <span class="fw-bold small rf-text-primary">Alerts &amp; Notifications</span>
      ${permBadge}
    </div>
    ${enableBtn}
    <div class="d-flex flex-column gap-2 mb-2 pb-2 border-bottom" style="border-color: var(--border-subtle) !important;">
      <label class="d-flex align-items-center justify-content-between small rf-text-secondary" style="cursor: pointer;">
        <span>Low Category Balance Alerts</span>
        <input type="checkbox" id="notif-toggle-budget" ${notifSettings.budgetAlerts ? 'checked' : ''} />
      </label>
      <label class="d-flex align-items-center justify-content-between small rf-text-secondary" style="cursor: pointer;">
        <span>Static &amp; EMI Reminders</span>
        <input type="checkbox" id="notif-toggle-emi" ${notifSettings.emiAlerts ? 'checked' : ''} />
      </label>
      <button type="button" id="notif-test-btn" class="rf-btn-surface w-100 py-1 small">Send Test Notification</button>
    </div>
    <div class="rf-label-xs mb-1">Pending EMIs (${pendingLoans.length})</div>
    <div class="d-flex flex-column gap-1">${loansList}</div>
  `;
}

function renderDonutSVGAndLegend(budgets, spentByCategory, salary, totalAllocated, uiState) {
  const mode = uiState.donutMode || 'actual';
  const slices = budgets.map((b) => ({
    category: b.category,
    label: b.label,
    amount: mode === 'actual' ? spentByCategory.get(b.category) || 0 : b.allocated,
    color: b.color,
    note: b.category === 'Mutual Fund' ? 'SIP' : '',
  }));

  const nonZero = slices.filter((s) => s.amount > 0).sort((a, b) => b.amount - a.amount);
  const total = nonZero.reduce((sum, s) => sum + s.amount, 0);
  const radius = 38;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;
  const segments = nonZero.map((s) => {
    const ratio = total > 0 ? s.amount / total : 0;
    const dashLen = ratio * circumference;
    const seg = {
      ...s,
      pct: total > 0 ? (ratio * 100).toFixed(1) : '0.0',
      dashArray: `${dashLen.toFixed(2)} ${circumference.toFixed(2)}`,
      dashOffset: (-offset).toFixed(2),
    };
    offset += dashLen;
    return seg;
  });

  const activeSlice =
    (uiState.selectedDonutCat && segments.find((s) => s.category === uiState.selectedDonutCat)) ||
    segments[0] ||
    null;

  const allocPct = salary > 0 ? ((total / salary) * 100).toFixed(1) : '0.0';

  const svgCircles = segments
    .map((seg) => {
      const isSelected = activeSlice && activeSlice.category === seg.category;
      const opacity = uiState.selectedDonutCat && !isSelected ? '0.48' : '1';
      return `<circle cx="50" cy="50" r="${radius}" fill="transparent" stroke="${seg.color}"
        stroke-width="${isSelected ? '15.5' : '12.5'}"
        stroke-dasharray="${seg.dashArray}" stroke-dashoffset="${seg.dashOffset}"
        class="rf-donut-seg" style="opacity: ${opacity}" data-donut-cat="${escapeHtml(seg.category)}" />`;
    })
    .join('');

  const legendItems = slices
    .slice(0, 9)
    .map((sl) => {
      const matched = segments.find((s) => s.category === sl.category);
      const pct = matched ? matched.pct : '0.0';
      const isSelected = activeSlice && activeSlice.category === sl.category;
      return `
        <div class="col-6 col-sm-4">
          <button type="button" class="w-100 p-2 text-start rounded-3 border ${isSelected ? 'rf-surface border-primary' : 'rf-surface'}"
            style="${isSelected ? 'border-color: var(--accent-primary) !important;' : 'opacity: 0.92;'}"
            data-donut-cat="${escapeHtml(sl.category)}">
            <div class="d-flex align-items-center gap-1 min-w-0">
              <span class="rounded-circle flex-shrink-0" style="width: 9px; height: 9px; background-color: ${sl.color};"></span>
              <span class="fw-semibold rf-text-primary text-truncate" style="font-size: 11px;">${escapeHtml(sl.label)}</span>
            </div>
            <div class="font-mono-tabular fw-bold rf-text-primary mt-1" style="font-size: 12px;">${formatINR(sl.amount)}</div>
            <div class="rf-text-muted tabular-nums" style="font-size: 10.5px;">${pct}%${sl.note ? ' · ' + sl.note : ''}</div>
          </button>
        </div>
      `;
    })
    .join('');

  return `
    <div class="rf-card p-4 h-100 d-flex flex-column justify-content-between gap-4">
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div>
          <div class="rf-label-xs">Outflow Topology</div>
          <h2 class="font-display fs-5 fw-bold rf-text-primary mb-0 mt-1">Monthly Allocation Architecture</h2>
        </div>
        <div class="d-flex flex-wrap align-items-center gap-2">
          <div class="rf-segmented">
            <button type="button" class="rf-seg-btn ${mode === 'actual' ? 'active' : ''}" data-donut-mode="actual">Actual Spend</button>
            <button type="button" class="rf-seg-btn ${mode === 'budget' ? 'active' : ''}" data-donut-mode="budget">Budget Plan</button>
          </div>
          <div class="small rf-text-muted tabular-nums">
            Total: <span class="font-mono-tabular fw-bold rf-text-tertiary">${formatINR(total || totalAllocated)} (${allocPct}%)</span>
          </div>
        </div>
      </div>

      <div class="row g-4 align-items-center">
        <div class="col-12 col-md-5 d-flex flex-column align-items-center justify-content-center">
          <div class="position-relative d-flex align-items-center justify-content-center" style="width: 205px; height: 205px;">
            <svg viewBox="0 0 100 100" style="width: 100%; height: 100%; transform: rotate(-90deg);" aria-label="Monthly allocation donut chart">
              <circle cx="50" cy="50" r="${radius}" fill="transparent" stroke="var(--bg-surface-high)" stroke-width="12" />
              ${svgCircles}
            </svg>
            <div class="position-absolute top-50 start-50 translate-middle text-center px-3" style="pointer-events: none; width: 125px;">
              <div class="rf-label-xs text-truncate">${activeSlice ? (uiState.selectedDonutCat ? escapeHtml(activeSlice.label) : 'Top Outlay') : 'No Data'}</div>
              <div class="font-display fs-5 fw-bold rf-text-primary font-mono-tabular mt-1">${activeSlice ? formatINR(activeSlice.amount) : '₹0'}</div>
              <div class="fw-semibold rf-text-accent text-truncate" style="font-size: 11px;">
                ${activeSlice ? `${escapeHtml(activeSlice.label)} (${activeSlice.pct}%)` : 'Log an entry'}
              </div>
            </div>
          </div>
          <span class="rf-text-muted mt-2 text-center" style="font-size: 11px;">Click or hover segments to isolate slice</span>
        </div>
        <div class="col-12 col-md-7">
          <div class="row g-2">${legendItems}</div>
        </div>
      </div>
    </div>
  `;
}

function renderWaterfallHTML(salary, expenses) {
  const surplus = salary - expenses;
  const isOver = surplus < 0;
  const maxVal = Math.max(salary, expenses, 1000) * 1.12;
  const chartBottomY = 156;
  const usableHeight = 134;
  const scaleH = (v) => Math.max(8, Math.round((Math.abs(v) / maxVal) * usableHeight));

  const salaryH = scaleH(salary);
  const salaryY = chartBottomY - salaryH;
  const expenseH = scaleH(expenses);
  const expenseY = chartBottomY - expenseH;
  const surplusH = scaleH(Math.max(surplus, 0));
  const surplusY = chartBottomY - surplusH;
  const absSurplusH = scaleH(Math.abs(surplus));
  const bufY = isOver ? chartBottomY - absSurplusH : surplusY;

  const commitmentPct = salary > 0 ? ((expenses / salary) * 100).toFixed(1) : '0.0';
  const retainedPct = salary > 0 ? ((surplus / salary) * 100).toFixed(1) : '0.0';

  return `
    <div class="rf-card p-4 h-100 d-flex flex-column justify-content-between gap-3">
      <div class="d-flex align-items-center justify-content-between gap-2">
        <div>
          <div class="rf-label-xs">Surplus Liquidity</div>
          <h2 class="font-display fs-5 fw-bold rf-text-primary mb-0 mt-1">Waterfall Velocity</h2>
        </div>
        <span class="small fw-bold tabular-nums ${isOver ? 'rf-text-error' : 'rf-text-tertiary'}">
          ${isOver ? `${retainedPct}% Deficit` : `+${retainedPct}% Retained`}
        </span>
      </div>

      <div style="height: 220px;">
        <svg viewBox="0 0 320 182" class="w-100 h-100" style="overflow: visible;" aria-label="Salary vs expenses waterfall chart">
          <defs>
            <linearGradient id="grad-salary" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stop-color="#c1c1ff" stop-opacity="0.95" />
              <stop offset="100%" stop-color="#4040a7" stop-opacity="0.55" />
            </linearGradient>
            <linearGradient id="grad-expense" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stop-color="#ffb4ab" stop-opacity="0.88" />
              <stop offset="100%" stop-color="#93000a" stop-opacity="0.45" />
            </linearGradient>
            <linearGradient id="grad-surplus" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stop-color="#57feaf" stop-opacity="0.95" />
              <stop offset="100%" stop-color="#005a37" stop-opacity="0.65" />
            </linearGradient>
          </defs>
          <line stroke="var(--border-strong)" stroke-dasharray="3 3" x1="28" x2="310" y1="24" y2="24" />
          <text fill="var(--text-muted)" font-size="8.5" x="2" y="27">${formatCompactINR(Math.round(maxVal * 0.9)).replace('₹', '')}</text>
          <line stroke="var(--border-strong)" stroke-dasharray="3 3" x1="28" x2="310" y1="74" y2="74" />
          <text fill="var(--text-muted)" font-size="8.5" x="2" y="77">${formatCompactINR(Math.round(maxVal * 0.55)).replace('₹', '')}</text>
          <line stroke="var(--border-strong)" stroke-dasharray="3 3" x1="28" x2="310" y1="124" y2="124" />
          <text fill="var(--text-muted)" font-size="8.5" x="2" y="127">${formatCompactINR(Math.round(maxVal * 0.2)).replace('₹', '')}</text>
          <line stroke="var(--border-strong)" x1="28" x2="310" y1="${chartBottomY}" y2="${chartBottomY}" />

          <line stroke="#c1c1ff" stroke-dasharray="4 2" stroke-width="1.25" x1="28" x2="310" y1="${salaryY}" y2="${salaryY}" />
          <rect fill="var(--bg-surface)" height="16" rx="4" width="112" x="196" y="${Math.max(4, salaryY - 8)}" />
          <text fill="var(--accent-primary)" font-size="8" font-weight="700" x="202" y="${Math.max(15, salaryY + 3)}">CAP ${formatINR(salary)} CEILING</text>

          <rect fill="url(#grad-salary)" height="${salaryH}" rx="5" width="46" x="52" y="${salaryY}" />
          <text fill="var(--text-primary)" font-size="9.5" font-weight="700" text-anchor="middle" x="75" y="${Math.max(12, salaryY - 6)}">${formatCompactINR(salary)}</text>
          <text fill="var(--text-muted)" font-size="9" text-anchor="middle" x="75" y="172">Salary</text>

          <rect fill="url(#grad-expense)" height="${expenseH}" rx="5" width="46" x="137" y="${expenseY}" />
          <text fill="var(--accent-error)" font-size="9.5" font-weight="700" text-anchor="middle" x="160" y="${Math.max(12, expenseY - 6)}">-${formatCompactINR(expenses)}</text>
          <text fill="var(--text-muted)" font-size="9" text-anchor="middle" x="160" y="172">Expenses</text>

          <rect fill="${isOver ? 'url(#grad-expense)' : 'url(#grad-surplus)'}" height="${isOver ? absSurplusH : surplusH}" rx="4" width="46" x="222" y="${bufY}" />
          <text fill="${isOver ? 'var(--accent-error)' : 'var(--accent-tertiary)'}" font-size="9.5" font-weight="700" text-anchor="middle" x="245" y="${bufY - 6}">
            ${isOver ? `-${formatINR(Math.abs(surplus))}` : `+${formatINR(surplus)}`}
          </text>
          <text fill="${isOver ? 'var(--accent-error)' : 'var(--accent-tertiary)'}" font-size="9" font-weight="600" text-anchor="middle" x="245" y="172">
            ${isOver ? 'Deficit' : 'Buffer'}
          </text>
        </svg>
      </div>

      <div class="rf-surface p-3 d-flex align-items-center justify-content-between gap-2 small">
        <div class="d-flex align-items-center gap-2 min-w-0">
          <i class="bi ${isOver ? 'bi-exclamation-triangle-fill rf-text-error' : 'bi-check-circle-fill rf-text-tertiary'}"></i>
          <span class="rf-text-primary text-truncate">
            ${isOver ? 'Over Monthly Ceiling' : 'Within Safe Variance'}
            (<span class="fw-semibold ${isOver ? 'rf-text-error' : 'rf-text-tertiary'}">${commitmentPct}% commitment</span>)
          </span>
        </div>
        <span class="font-mono-tabular rf-text-muted flex-shrink-0">
          ${isOver ? `${formatINR(Math.abs(surplus))} Over` : `${formatINR(surplus)} Free`}
        </span>
      </div>
    </div>
  `;
}

function renderDashboardView(state, sheetsConfig, syncStatus, uiState) {
  const activeMonth = getActiveMonth(state);
  const budgets = getActiveBudgets(state, activeMonth.key);
  const monthTxs = state.transactions
    .filter((t) => t.monthKey === activeMonth.key)
    .sort((a, b) => b.date.localeCompare(a.date));

  const spentByCategory = new Map();
  monthTxs.forEach((tx) => {
    const prev = spentByCategory.get(tx.category) || 0;
    spentByCategory.set(
      tx.category,
      tx.type === 'debit' ? prev + tx.amount : Math.max(0, prev - tx.amount)
    );
  });

  const totalBudget = budgets.reduce((s, b) => s + b.allocated, 0);
  const totalDebits = monthTxs.filter((t) => t.type === 'debit').reduce((s, t) => s + t.amount, 0);
  const totalCredits = monthTxs.filter((t) => t.type === 'credit').reduce((s, t) => s + t.amount, 0);
  const netInflow = activeMonth.salary + totalCredits;
  const remaining = netInflow - totalDebits;
  const savingsTotal = monthTxs
    .filter((t) => t.type === 'debit' && getCategoryGroup(t.category) === 'savings')
    .reduce((s, t) => s + t.amount, 0);
  const investmentsTotal = monthTxs
    .filter((t) => t.type === 'debit' && getCategoryGroup(t.category) === 'investments')
    .reduce((s, t) => s + t.amount, 0);

  const budgetPct = netInflow > 0 ? ((totalBudget / netInflow) * 100).toFixed(1) : '0.0';
  const spentPct = netInflow > 0 ? ((totalDebits / netInflow) * 100).toFixed(1) : '0.0';
  const bufferPct = netInflow > 0 ? ((remaining / netInflow) * 100).toFixed(1) : '0.0';
  const sipSharePct = totalDebits > 0 ? ((investmentsTotal / totalDebits) * 100).toFixed(1) : '0.0';

  // Static commitments stats
  const totalStatic = state.staticCommitments.length;
  const doneStatic = state.staticCommitments.filter((s) => s.completedMonths.includes(activeMonth.key));
  const totalStaticAmt = state.staticCommitments.reduce((s, c) => s + c.amount, 0);
  const doneStaticAmt = doneStatic.reduce((s, c) => s + c.amount, 0);
  const isAllSuccess = totalStatic > 0 && doneStatic.length === totalStatic;
  const staticProgress = totalStatic > 0 ? (doneStatic.length / totalStatic) * 100 : 0;

  const staticItemsHtml = state.staticCommitments
    .map((item) => {
      const isDone = item.completedMonths.includes(activeMonth.key);
      return `
        <div class="col-12 col-sm-6 col-lg-4 col-xl-3">
          <button type="button" class="rf-static-item w-100 text-start d-flex align-items-center justify-content-between gap-2 ${isDone ? 'done' : ''}" data-toggle-static="${escapeHtml(item.id)}">
            <div class="d-flex align-items-center gap-2 min-w-0">
              <div class="rf-tick-box ${isDone ? 'checked' : ''}">
                ${isDone ? '<i class="bi bi-check-lg fw-bold"></i>' : ''}
              </div>
              <div class="min-w-0">
                <div class="small fw-bold text-truncate ${isDone ? 'rf-text-tertiary' : 'rf-text-primary'}">${escapeHtml(item.title)}</div>
                <div class="rf-text-muted" style="font-size: 11px;">${isDone ? 'Done · Paid' : 'Tap tick when paid'}</div>
              </div>
            </div>
            <span class="small font-mono-tabular fw-bold rf-text-primary flex-shrink-0">${formatINR(item.amount)}</span>
          </button>
        </div>
      `;
    })
    .join('');

  const addStaticFormHtml = uiState.showAddStatic
    ? `
      <form id="dash-add-static-form" class="row g-2 pt-2">
        <div class="col-12 col-sm-4">
          <input type="text" required id="new-static-title" class="form-control rf-input form-control-sm" placeholder="Commitment Name" />
        </div>
        <div class="col-6 col-sm-3">
          <input type="number" required min="1" id="new-static-amount" class="form-control rf-input form-control-sm font-mono-tabular" placeholder="Amount (₹)" />
        </div>
        <div class="col-6 col-sm-3">
          <select id="new-static-category" class="form-select rf-input form-select-sm">
            ${budgets.map((b) => `<option value="${escapeHtml(b.category)}">${escapeHtml(b.label)}</option>`).join('')}
          </select>
        </div>
        <div class="col-12 col-sm-2">
          <button type="submit" class="rf-btn-primary w-100 py-1">Save Item</button>
        </div>
      </form>
    `
    : '';

  const categoryCardsHtml = budgets
    .map((b) => {
      const spent = spentByCategory.get(b.category) || 0;
      const catRem = b.allocated - spent;
      const pct = b.allocated > 0 ? Math.min(100, (spent / b.allocated) * 100) : 0;
      const isOver = b.allocated > 0 && catRem < 0;
      const isEditing = uiState.editingCapCategory === b.category;

      return `
        <div class="col">
          <div class="rf-surface p-3 h-100 d-flex flex-column justify-content-between gap-2">
            <div class="d-flex align-items-center justify-content-between gap-1">
              <div class="d-flex align-items-center gap-2 min-w-0">
                <span class="rounded-circle flex-shrink-0" style="width: 9px; height: 9px; background-color: ${b.color};"></span>
                <span class="small fw-bold rf-text-primary text-truncate">${escapeHtml(b.label)}</span>
              </div>
              <button type="button" class="btn btn-sm py-0 px-2 fw-semibold rf-btn-surface" style="font-size: 10.5px;" data-open-expense="${escapeHtml(b.category)}">+ Spend</button>
            </div>

            <div class="d-flex align-items-baseline justify-content-between gap-2">
              <div>
                <div class="rf-label-xs">${b.allocated > 0 ? 'Remaining' : 'Spent'}</div>
                <div class="font-mono-tabular fs-6 fw-bold ${b.allocated > 0 ? (isOver ? 'rf-text-error' : 'rf-text-tertiary') : 'rf-text-primary'}">
                  ${b.allocated > 0 ? formatINR(catRem) : formatINR(spent)}
                </div>
              </div>
              ${
                b.allocated > 0
                  ? `<div class="text-end">
                       <div class="rf-label-xs">Spent</div>
                       <div class="font-mono-tabular small fw-semibold rf-text-secondary">${formatINR(spent)}</div>
                     </div>`
                  : ''
              }
            </div>

            ${
              b.allocated > 0
                ? `<div class="rf-progress-track"><div class="rf-progress-fill" style="width: ${pct}%; background-color: ${isOver ? 'var(--accent-error)' : b.color};"></div></div>`
                : ''
            }

            <div class="pt-2 border-top d-flex align-items-center justify-content-between gap-2" style="border-color: var(--border-subtle) !important; font-size: 11px;">
              <span class="rf-text-muted">Cap:</span>
              ${
                isEditing
                  ? `<input type="number" min="0" step="50" value="${b.allocated}" class="form-control form-control-sm rf-input font-mono-tabular text-end rf-cap-input" data-cap-category="${escapeHtml(b.category)}" style="width: 86px;" autofocus />`
                  : `<button type="button" class="btn btn-link p-0 font-mono-tabular fw-semibold rf-text-accent text-decoration-none" style="font-size: 11px;" data-edit-cap="${escapeHtml(b.category)}">${b.allocated > 0 ? formatINR(b.allocated) : 'Set ₹ Cap'}</button>`
              }
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  // Recent Transaction Ledger
  const ledgerFilter = uiState.dashLedgerFilter || 'all';
  const filteredLedger =
    ledgerFilter === 'all'
      ? monthTxs
      : monthTxs.filter((t) => {
          const grp = getCategoryGroup(t.category);
          return ledgerFilter === 'essentials' ? grp === 'essentials' || grp === 'savings' : grp === ledgerFilter;
        });
  const visibleLedger = filteredLedger.slice(0, 6);

  const ledgerBodyHtml =
    visibleLedger.length === 0
      ? `<div class="py-5 text-center rounded-3 border border-dashed" style="border-color: var(--border-strong) !important;">
           <p class="small rf-text-muted mb-3">No expenses logged yet for ${escapeHtml(activeMonth.label)}. Tick a fixed obligation above or log daily spending.</p>
           <button type="button" class="rf-btn-primary" data-open-expense="">Log First Expense Today</button>
         </div>`
      : `<div class="table-responsive">
           <table class="rf-table rf-table-stack rf-table-tx small">
             <thead>
               <tr>
                 <th>Channel &amp; Merchant</th>
                 <th>Category</th>
                 <th>Date</th>
                 <th class="text-end">Amount</th>
                 <th class="text-center">Actions</th>
               </tr>
             </thead>
             <tbody>
               ${visibleLedger
                 .map((tx) => {
                   const isInv = tx.category === 'Mutual Fund';
                   const isEmi = getCategoryGroup(tx.category) === 'emis';
                   return `
                     <tr>
                       <td data-label="Channel &amp; Merchant">
                         <div class="d-flex align-items-center gap-2">
                           <div class="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0" style="width: 34px; height: 34px; background: var(--bg-surface); color: ${isInv ? 'var(--accent-tertiary)' : isEmi ? 'var(--accent-primary)' : 'var(--text-secondary)'};">
                             <i class="bi ${getCategoryIconClass(tx.category)}"></i>
                           </div>
                           <div class="min-w-0">
                             <div class="fw-semibold rf-text-primary text-truncate">${escapeHtml(tx.title)}</div>
                             <div class="rf-text-muted text-truncate" style="font-size: 11px;">${escapeHtml(tx.subtitle)}</div>
                           </div>
                         </div>
                       </td>
                       <td data-label="Category" class="text-nowrap fw-medium ${isInv ? 'rf-text-tertiary' : isEmi ? 'rf-text-accent' : 'rf-text-secondary'}">${escapeHtml(tx.category)}</td>
                       <td data-label="Date" class="rf-text-muted text-nowrap tabular-nums">${formatDisplayDate(tx.date)}</td>
                       <td data-label="Amount" class="text-end font-mono-tabular fw-bold text-nowrap ${tx.type === 'credit' || isInv ? 'rf-text-tertiary' : 'rf-text-primary'}">
                         ${tx.type === 'credit' ? '+' : '-'}${formatINR(tx.amount, 2)}
                       </td>
                       <td data-label="Actions" class="text-center text-nowrap">
                         <button type="button" class="btn btn-sm p-1 rf-text-muted" data-edit-tx="${escapeHtml(tx.id)}" title="Edit"><i class="bi bi-pencil"></i></button>
                         <button type="button" class="btn btn-sm p-1 rf-text-error" data-delete-tx="${escapeHtml(tx.id)}" title="Delete"><i class="bi bi-trash"></i></button>
                       </td>
                     </tr>
                   `;
                 })
                 .join('')}
             </tbody>
           </table>
         </div>`;

  // Borrow Stats
  const openLent = state.borrowLend.filter((b) => b.direction === 'lent' && !b.settled).reduce((s, b) => s + b.amount, 0);
  const openBorrowed = state.borrowLend.filter((b) => b.direction === 'borrowed' && !b.settled).reduce((s, b) => s + b.amount, 0);
  const openBorrowCount = state.borrowLend.filter((b) => !b.settled).length;

  const lastSyncedStr = sheetsConfig.lastSyncedAt
    ? new Date(sheetsConfig.lastSyncedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    : 'Not synced yet';

  return `
    <div class="d-flex flex-column gap-4">
      <!-- Headline Strip -->
      <div class="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3 rf-animate-in">
        <div>
          <div class="small rf-text-muted d-flex align-items-center gap-2">
            <span class="fw-semibold rf-text-tertiary">${escapeHtml(activeMonth.label)} Cycle Active</span>
            <span>&middot;</span>
            <span class="font-mono-tabular">Sheet ID ${escapeHtml(activeMonth.sheetId)}</span>
          </div>
          <h1 class="font-display fs-3 fw-bold rf-text-primary mb-0 mt-1">Executive Treasury Overview</h1>
        </div>
        <div class="d-flex flex-wrap gap-2">
          <button type="button" class="rf-btn-surface d-flex align-items-center gap-1" data-open-salary>
            <i class="bi bi-plus-lg rf-text-tertiary"></i><span>Add / Update Salary</span>
          </button>
          <button type="button" class="rf-btn-primary d-flex align-items-center gap-1" data-open-expense="">
            <i class="bi bi-plus-circle"></i><span>Quick Log Expense</span>
          </button>
        </div>
      </div>

      <!-- 6 Metric Cards -->
      <div class="row row-cols-1 row-cols-sm-2 row-cols-lg-3 row-cols-xl-6 g-3">
        <div class="col rf-animate-in rf-stagger-1">
          <button type="button" class="rf-card rf-card-hover p-3 w-100 h-100 text-start d-flex flex-column justify-content-between gap-2" data-open-salary style="cursor: pointer;">
            <div class="d-flex align-items-center justify-content-between w-100">
              <span class="rf-label-xs">Monthly Salary</span>
              <i class="bi bi-bank rf-text-accent"></i>
            </div>
            <div class="font-display fs-4 fw-bold rf-text-primary font-mono-tabular">${formatINR(netInflow)}</div>
            <div class="d-flex justify-content-between w-100 pt-1 border-top" style="border-color: var(--border-subtle) !important; font-size: 11px;">
              <span class="fw-semibold rf-text-tertiary">Edit / Add</span>
              <span class="rf-text-muted">Net Inflow</span>
            </div>
          </button>
        </div>
        <div class="col rf-animate-in rf-stagger-2">
          <div class="rf-card rf-card-hover p-3 h-100 d-flex flex-column justify-content-between gap-2">
            <div class="d-flex align-items-center justify-content-between">
              <span class="rf-label-xs">Total Budget</span>
              <i class="bi bi-pie-chart rf-text-accent"></i>
            </div>
            <div class="font-display fs-4 fw-bold rf-text-primary font-mono-tabular">${formatINR(totalBudget)}</div>
            <div class="d-flex justify-content-between pt-1 border-top" style="border-color: var(--border-subtle) !important; font-size: 11px;">
              <span class="fw-semibold rf-text-accent tabular-nums">${budgetPct}% Cap</span>
              <span class="rf-text-muted">Target Plan</span>
            </div>
          </div>
        </div>
        <div class="col rf-animate-in rf-stagger-3">
          <div class="rf-card rf-card-hover p-3 h-100 d-flex flex-column justify-content-between gap-2">
            <div class="d-flex align-items-center justify-content-between">
              <span class="rf-label-xs">Spent &amp; Committed</span>
              <i class="bi bi-credit-card rf-text-error"></i>
            </div>
            <div class="font-display fs-4 fw-bold rf-text-primary font-mono-tabular">${formatINR(totalDebits)}</div>
            <div class="d-flex justify-content-between pt-1 border-top" style="border-color: var(--border-subtle) !important; font-size: 11px;">
              <span class="fw-semibold rf-text-error tabular-nums">${formatINR(totalDebits)} Bound</span>
              <span class="rf-text-muted tabular-nums">${spentPct}% Total</span>
            </div>
          </div>
        </div>
        <div class="col rf-animate-in rf-stagger-4">
          <div class="rf-card rf-card-hover p-3 h-100 d-flex flex-column justify-content-between gap-2 ${remaining < 0 ? 'rf-kpi-danger' : 'rf-kpi-highlight'}">
            <div class="d-flex align-items-center justify-content-between">
              <span class="rf-label-xs ${remaining < 0 ? 'rf-text-error' : 'rf-text-tertiary'}">Remaining Balance</span>
              <i class="bi bi-unlock ${remaining < 0 ? 'rf-text-error' : 'rf-text-tertiary'}"></i>
            </div>
            <div class="font-display fs-4 fw-bold font-mono-tabular ${remaining < 0 ? 'rf-text-error' : 'rf-text-tertiary'}">${formatINR(remaining)}</div>
            <div class="d-flex justify-content-between pt-1 border-top" style="border-color: var(--border-subtle) !important; font-size: 11px;">
              <span class="fw-bold ${remaining < 0 ? 'rf-text-error' : 'rf-text-tertiary'}">${remaining < 0 ? 'Over Budget' : 'Safe to spend'}</span>
              <span class="rf-text-secondary tabular-nums">${remaining >= 0 ? '+' : ''}${bufferPct}% Buffer</span>
            </div>
          </div>
        </div>
        <div class="col rf-animate-in rf-stagger-5">
          <div class="rf-card rf-card-hover p-3 h-100 d-flex flex-column justify-content-between gap-2">
            <div class="d-flex align-items-center justify-content-between">
              <span class="rf-label-xs">Total Savings</span>
              <i class="bi bi-shield-check rf-text-accent"></i>
            </div>
            <div class="font-display fs-4 fw-bold rf-text-primary font-mono-tabular">${formatINR(savingsTotal)}</div>
            <div class="d-flex justify-content-between pt-1 border-top" style="border-color: var(--border-subtle) !important; font-size: 11px;">
              <span class="rf-text-secondary text-truncate">Sabarimala</span>
              <span class="rf-text-muted">Reserve</span>
            </div>
          </div>
        </div>
        <div class="col rf-animate-in rf-stagger-6">
          <div class="rf-card rf-card-hover p-3 h-100 d-flex flex-column justify-content-between gap-2">
            <div class="d-flex align-items-center justify-content-between">
              <span class="rf-label-xs">Investments</span>
              <i class="bi bi-graph-up-arrow rf-text-accent"></i>
            </div>
            <div class="font-display fs-4 fw-bold rf-text-accent font-mono-tabular">${formatINR(investmentsTotal)}</div>
            <div class="d-flex justify-content-between pt-1 border-top" style="border-color: var(--border-subtle) !important; font-size: 11px;">
              <span class="rf-text-accent fw-semibold tabular-nums">MF SIP (${sipSharePct}%)</span>
              <span class="rf-text-tertiary fw-semibold">${investmentsTotal > 0 ? 'Active' : 'Empty'}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Static Fixed Monthly Commitments Checklist -->
      <div class="rf-card p-4 d-flex flex-column gap-3 ${isAllSuccess ? 'rf-kpi-highlight' : ''}">
        <div class="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2">
          <div>
            <div class="rf-label-xs">Fixed Monthly Static Commitments &middot; ${escapeHtml(activeMonth.label)}</div>
            <h2 class="font-display fs-5 fw-bold rf-text-primary mb-0 mt-1">
              Monthly Obligations Checklist
              <span class="small font-mono-tabular fw-semibold rf-text-tertiary">(${doneStatic.length}/${totalStatic} Ticked)</span>
            </h2>
          </div>
          <div class="d-flex align-items-center gap-2 flex-wrap">
            <span class="small font-mono-tabular rf-text-secondary">
              Cleared: <strong class="rf-text-primary">${formatINR(doneStaticAmt)}</strong> / ${formatINR(totalStaticAmt)}
            </span>
            <button type="button" id="dash-toggle-add-static" class="rf-btn-surface py-1 px-3 small">
              <i class="bi bi-plus-lg me-1"></i>Add Static
            </button>
          </div>
        </div>

        ${
          isAllSuccess
            ? `<div class="rf-success-banner d-flex align-items-center justify-content-between gap-3">
                 <div class="d-flex align-items-center gap-2">
                   <i class="bi bi-stars fs-4"></i>
                   <div>
                     <div class="fw-bold small">This month is Success!</div>
                     <div style="font-size: 12px; opacity: 0.9;">All ${totalStatic} fixed monthly commitments (${formatINR(totalStaticAmt)}) are ticked &amp; completed for ${escapeHtml(activeMonth.label)}.</div>
                   </div>
                 </div>
                 <i class="bi bi-check-circle-fill fs-4"></i>
               </div>`
            : ''
        }

        <div class="rf-progress-track">
          <div class="rf-progress-fill" style="width: ${staticProgress}%; background-color: var(--accent-tertiary);"></div>
        </div>

        ${addStaticFormHtml}

        <div class="row g-2">${staticItemsHtml}</div>
      </div>

      <!-- Category Allowances & Live Deduction Tracker -->
      <div class="rf-card p-4 d-flex flex-column gap-3">
        <div class="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2">
          <div>
            <div class="rf-label-xs">Category Envelope Balances</div>
            <h2 class="font-display fs-5 fw-bold rf-text-primary mb-0 mt-1">Set Category Budgets &amp; Track Remaining Value</h2>
          </div>
          <span class="small rf-text-muted">Set a cap (e.g. Food &amp; Fridge ₹2,000) &mdash; daily spend lowers remaining balance</span>
        </div>
        <div class="row row-cols-1 row-cols-sm-2 row-cols-lg-3 row-cols-xl-5 g-3">${categoryCardsHtml}</div>
      </div>

      <!-- Middle Visualizations -->
      <div class="row g-4">
        <div class="col-12 col-lg-7">
          ${renderDonutSVGAndLegend(budgets, spentByCategory, netInflow, totalBudget, uiState)}
        </div>
        <div class="col-12 col-lg-5">
          ${renderWaterfallHTML(netInflow, totalDebits)}
        </div>
      </div>

      <!-- Lower Section: Recent Transaction Ledger + Borrow/Give & Google Sheets -->
      <div class="row g-4 align-items-start">
        <div class="col-12 col-lg-8">
          <div class="rf-card p-4 d-flex flex-column gap-3">
            <div class="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2">
              <div>
                <div class="rf-label-xs">Synchronized Outlays</div>
                <h3 class="font-display fs-5 fw-bold rf-text-primary mb-0 mt-1">Recent Transaction Ledger</h3>
              </div>
              <div class="rf-segmented overflow-auto">
                <button type="button" class="rf-seg-btn ${ledgerFilter === 'all' ? 'active' : ''}" data-dash-ledger-filter="all">All (${monthTxs.length})</button>
                <button type="button" class="rf-seg-btn ${ledgerFilter === 'emis' ? 'active' : ''}" data-dash-ledger-filter="emis">EMIs</button>
                <button type="button" class="rf-seg-btn ${ledgerFilter === 'investments' ? 'active' : ''}" data-dash-ledger-filter="investments">Investments</button>
                <button type="button" class="rf-seg-btn ${ledgerFilter === 'essentials' ? 'active' : ''}" data-dash-ledger-filter="essentials">Essentials</button>
              </div>
            </div>
            ${ledgerBodyHtml}
            <div class="d-flex align-items-center justify-content-between pt-2 border-top" style="border-color: var(--border-subtle) !important;">
              <span class="small rf-text-muted tabular-nums">Showing ${visibleLedger.length} of ${filteredLedger.length} entries</span>
              <button type="button" class="btn btn-link p-0 small fw-semibold rf-text-accent text-decoration-none" data-nav="ledger">
                View Full Ledger <i class="bi bi-arrow-right ms-1"></i>
              </button>
            </div>
          </div>
        </div>

        <div class="col-12 col-lg-4 d-flex flex-column gap-4">
          <div class="rf-card p-4 d-flex flex-column gap-3">
            <div class="d-flex align-items-center justify-content-between">
              <div class="d-flex align-items-center gap-2">
                <i class="bi bi-people-fill rf-text-accent"></i>
                <h3 class="font-display fs-6 fw-bold rf-text-primary mb-0">Borrow &amp; Give</h3>
              </div>
              <span class="small fw-semibold rf-text-muted tabular-nums">${openBorrowCount} Open</span>
            </div>
            <div class="row g-2">
              <div class="col-6">
                <div class="rf-surface p-3">
                  <div class="rf-label-xs">Given (Receive)</div>
                  <div class="font-mono-tabular fs-6 fw-bold rf-text-tertiary mt-1">${formatINR(openLent)}</div>
                </div>
              </div>
              <div class="col-6">
                <div class="rf-surface p-3">
                  <div class="rf-label-xs">Borrowed (Pay)</div>
                  <div class="font-mono-tabular fs-6 fw-bold rf-text-error mt-1">${formatINR(openBorrowed)}</div>
                </div>
              </div>
            </div>
            <button type="button" class="rf-btn-primary w-100" data-nav="borrow">
              <i class="bi bi-plus-lg me-1"></i>Record Borrow / Give Someone
            </button>
          </div>

          <div class="rf-card p-4 d-flex flex-column gap-3">
            <div class="d-flex align-items-center justify-content-between">
              <div class="d-flex align-items-center gap-2">
                <div class="rounded-3 d-flex align-items-center justify-content-center" style="width: 34px; height: 34px; background: var(--accent-tertiary-container); color: var(--accent-tertiary);">
                  <i class="bi bi-table"></i>
                </div>
                <div>
                  <h4 class="small fw-bold rf-text-primary mb-0">Google Sheet (Apps Script)</h4>
                  <span class="rf-text-muted" style="font-size: 11px;">
                    ${sheetsConfig.scriptUrl ? escapeHtml(sheetsConfig.spreadsheetName || 'Connected Spreadsheet') : 'Connect Code.gs to store in Sheet'}
                  </span>
                </div>
              </div>
              <span class="small fw-semibold ${sheetsConfig.scriptUrl ? 'rf-text-tertiary' : 'rf-text-muted'}">${sheetsConfig.scriptUrl ? 'Linked' : 'Local Only'}</span>
            </div>
            <div class="small d-flex flex-column gap-1">
              <div class="d-flex justify-content-between"><span class="rf-text-muted">Active Cycle</span><span class="font-mono-tabular">${escapeHtml(activeMonth.label)}</span></div>
              <div class="d-flex justify-content-between"><span class="rf-text-muted">Last Sheet Sync</span><span class="font-mono-tabular rf-text-tertiary">${lastSyncedStr}</span></div>
            </div>
            <div class="d-flex gap-2">
              <button type="button" class="rf-btn-surface flex-grow-1" data-export-csv><i class="bi bi-download me-1"></i>CSV</button>
              ${
                sheetsConfig.scriptUrl
                  ? `<button type="button" id="dash-sync-sheet" class="rf-btn-tertiary flex-grow-1" ${syncStatus === 'syncing' ? 'disabled' : ''}>
                       <i class="bi bi-arrow-repeat me-1 ${syncStatus === 'syncing' ? 'rf-spin' : ''}"></i>Sync Sheet
                     </button>`
                  : `<button type="button" class="rf-btn-primary flex-grow-1" data-open-sheets><i class="bi bi-table me-1"></i>Setup Code.gs</button>`
              }
            </div>
            ${
              sheetsConfig.scriptUrl
                ? `<button type="button" class="btn btn-link p-0 small fw-semibold rf-text-accent text-decoration-none" data-open-sheets>Manage Apps Script URL &amp; Code.gs</button>`
                : ''
            }
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderLedgerView(state, uiState) {
  const activeMonth = getActiveMonth(state);
  const categories = ['All', ...DEFAULT_CATEGORY_BUDGETS.map((b) => b.category)];
  const search = (uiState.ledgerSearch || '').toLowerCase();
  const catFilter = uiState.ledgerCategory || 'All';
  const grpFilter = uiState.ledgerGroup || 'all';
  const sortBy = uiState.ledgerSort || 'date-desc';

  const filtered = state.transactions
    .filter((t) => t.monthKey === activeMonth.key)
    .filter((t) => {
      if (catFilter !== 'All' && t.category !== catFilter) return false;
      if (grpFilter !== 'all' && getCategoryGroup(t.category) !== grpFilter) return false;
      if (search) {
        return (
          t.title.toLowerCase().includes(search) ||
          t.subtitle.toLowerCase().includes(search) ||
          t.category.toLowerCase().includes(search) ||
          t.paymentMethod.toLowerCase().includes(search)
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'date-desc') return b.date.localeCompare(a.date);
      if (sortBy === 'date-asc') return a.date.localeCompare(b.date);
      if (sortBy === 'amount-desc') return b.amount - a.amount;
      return a.amount - b.amount;
    });

  const debits = filtered.filter((t) => t.type === 'debit').reduce((s, t) => s + t.amount, 0);
  const credits = filtered.filter((t) => t.type === 'credit').reduce((s, t) => s + t.amount, 0);
  const sortLabels = { 'date-desc': 'Newest', 'date-asc': 'Oldest', 'amount-desc': 'Highest ₹', 'amount-asc': 'Lowest ₹' };

  const tableHtml =
    filtered.length === 0
      ? `<div class="py-5 text-center rounded-3 border border-dashed" style="border-color: var(--border-strong) !important;">
           <p class="small rf-text-muted mb-3">No transactions match your search criteria in ${escapeHtml(activeMonth.label)}.</p>
           <button type="button" id="ledger-clear-filters" class="rf-btn-surface">Clear Filters</button>
         </div>`
      : `<div class="table-responsive">
           <table class="rf-table rf-table-stack rf-table-tx small">
             <thead>
               <tr>
                 <th>Merchant &amp; Notes</th>
                 <th>Category</th>
                 <th>Channel</th>
                 <th>Date</th>
                 <th class="text-end">Amount</th>
                 <th class="text-center">Actions</th>
               </tr>
             </thead>
             <tbody>
               ${filtered
                 .map(
                   (tx) => `
                   <tr>
                     <td data-label="Merchant &amp; Notes">
                       <div class="d-flex align-items-center gap-2">
                         <div class="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0" style="width: 34px; height: 34px; background: var(--bg-surface);">
                           <i class="bi ${getCategoryIconClass(tx.category)}"></i>
                         </div>
                         <div>
                           <div class="fw-semibold rf-text-primary">${escapeHtml(tx.title)}</div>
                           <div class="rf-text-muted" style="font-size: 11px;">${escapeHtml(tx.subtitle)}</div>
                         </div>
                       </div>
                     </td>
                     <td data-label="Category" class="rf-text-secondary fw-medium text-nowrap">${escapeHtml(tx.category)}</td>
                     <td data-label="Channel" class="rf-text-muted text-nowrap">${escapeHtml(tx.paymentMethod)}</td>
                     <td data-label="Date" class="rf-text-muted text-nowrap tabular-nums">${formatDisplayDate(tx.date)}</td>
                     <td data-label="Amount" class="text-end font-mono-tabular fw-bold text-nowrap ${tx.type === 'credit' ? 'rf-text-tertiary' : 'rf-text-primary'}">
                       ${tx.type === 'credit' ? '+' : '-'}${formatINR(tx.amount, 2)}
                     </td>
                     <td data-label="Actions" class="text-center text-nowrap">
                       <button type="button" class="btn btn-sm p-1 rf-text-muted" data-edit-tx="${escapeHtml(tx.id)}"><i class="bi bi-pencil"></i></button>
                       <button type="button" class="btn btn-sm p-1 rf-text-error" data-delete-tx="${escapeHtml(tx.id)}"><i class="bi bi-trash"></i></button>
                     </td>
                   </tr>`
                 )
                 .join('')}
             </tbody>
           </table>
         </div>`;

  return `
    <div class="d-flex flex-column gap-4 rf-animate-in">
      <div class="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3">
        <div>
          <div class="rf-label-xs rf-text-tertiary">${escapeHtml(activeMonth.label)} &middot; Complete Cashbook</div>
          <h1 class="font-display fs-3 fw-bold rf-text-primary mb-0 mt-1">Daily Expenses &amp; Ledger</h1>
        </div>
        <div class="d-flex gap-2">
          <button type="button" class="rf-btn-surface" data-export-csv><i class="bi bi-download rf-text-tertiary me-1"></i>Export CSV</button>
          <button type="button" class="rf-btn-primary" data-open-expense=""><i class="bi bi-plus-circle me-1"></i>Add Transaction</button>
        </div>
      </div>

      <div class="row g-3">
        <div class="col-12 col-sm-4"><div class="rf-card p-3"><div class="rf-label-xs">Filtered Entries</div><div class="font-display fs-5 fw-bold font-mono-tabular mt-1">${filtered.length} transactions</div></div></div>
        <div class="col-12 col-sm-4"><div class="rf-card p-3"><div class="rf-label-xs">Total Outflow (Debits)</div><div class="font-display fs-5 fw-bold font-mono-tabular rf-text-error mt-1">-${formatINR(debits, 2)}</div></div></div>
        <div class="col-12 col-sm-4"><div class="rf-card p-3"><div class="rf-label-xs">Total Inflow (Credits)</div><div class="font-display fs-5 fw-bold font-mono-tabular rf-text-tertiary mt-1">+${formatINR(credits, 2)}</div></div></div>
      </div>

      <div class="rf-card p-3 d-flex flex-column gap-3">
        <div class="row g-2 align-items-center">
          <div class="col-12 col-lg-5">
            <div class="input-group">
              <span class="input-group-text rf-input"><i class="bi bi-search rf-text-muted"></i></span>
              <input type="text" id="ledger-search" value="${escapeHtml(uiState.ledgerSearch || '')}" class="form-control rf-input" placeholder="Search merchant, notes, payment method..." />
            </div>
          </div>
          <div class="col-12 col-lg-7 d-flex flex-wrap align-items-center gap-2 justify-content-lg-end">
            <select id="ledger-category-filter" class="form-select rf-input" style="width: auto;">
              ${categories.map((c) => `<option value="${escapeHtml(c)}" ${catFilter === c ? 'selected' : ''}>Category: ${escapeHtml(c)}</option>`).join('')}
            </select>
            <div class="rf-segmented overflow-auto">
              ${['all', 'essentials', 'emis', 'investments', 'savings']
                .map((g) => `<button type="button" class="rf-seg-btn ${grpFilter === g ? 'active' : ''}" data-ledger-group="${g}">${g === 'all' ? 'All' : g.charAt(0).toUpperCase() + g.slice(1)}</button>`)
                .join('')}
            </div>
            <button type="button" id="ledger-sort-btn" class="rf-btn-surface d-flex align-items-center gap-1">
              <i class="bi bi-arrow-down-up"></i><span>${sortLabels[sortBy]}</span>
            </button>
          </div>
        </div>
        ${tableHtml}
      </div>
    </div>
  `;
}

function renderBudgetView(state) {
  const activeMonth = getActiveMonth(state);
  const budgets = getActiveBudgets(state, activeMonth.key);
  const spentMap = new Map();
  state.transactions
    .filter((t) => t.monthKey === activeMonth.key && t.type === 'debit')
    .forEach((t) => spentMap.set(t.category, (spentMap.get(t.category) || 0) + t.amount));

  const totalAllocated = budgets.reduce((s, b) => s + b.allocated, 0);
  const totalSpent = budgets.reduce((s, b) => s + (spentMap.get(b.category) || 0), 0);
  const unallocated = activeMonth.salary - totalAllocated;

  const cardsHtml = budgets
    .map((b) => {
      const spent = spentMap.get(b.category) || 0;
      const pct = b.allocated > 0 ? Math.min(100, (spent / b.allocated) * 100) : 0;
      const isOver = spent > b.allocated && b.allocated > 0;
      const variance = b.allocated - spent;
      return `
        <div class="col-12 col-md-6 col-lg-4">
          <div class="rf-card p-4 h-100 d-flex flex-column justify-content-between gap-3">
            <div class="d-flex align-items-start justify-content-between">
              <div class="d-flex align-items-center gap-2">
                <span class="rounded-circle flex-shrink-0" style="width: 11px; height: 11px; background: ${b.color};"></span>
                <div>
                  <div class="fw-bold small rf-text-primary">${escapeHtml(b.category)}</div>
                  <div class="rf-text-muted text-capitalize" style="font-size: 11px;">${escapeHtml(b.group)} bucket</div>
                </div>
              </div>
              <span class="small fw-semibold ${isOver ? 'rf-text-error' : 'rf-text-tertiary'}">
                <i class="bi ${isOver ? 'bi-exclamation-triangle' : 'bi-check-circle'} me-1"></i>${isOver ? 'Over' : 'On Track'}
              </span>
            </div>
            <div>
              <div class="d-flex justify-content-between small mb-1">
                <span class="rf-text-muted">Actual vs Cap</span>
                <span class="font-mono-tabular fw-semibold">${formatINR(spent)} / ${formatINR(b.allocated)}</span>
              </div>
              <div class="rf-progress-track mb-1">
                <div class="rf-progress-fill" style="width: ${pct}%; background-color: ${isOver ? 'var(--accent-error)' : b.color};"></div>
              </div>
              <div class="d-flex justify-content-between" style="font-size: 11px;">
                <span class="rf-text-muted">${pct.toFixed(0)}% used</span>
                <span class="font-mono-tabular fw-semibold ${isOver ? 'rf-text-error' : 'rf-text-secondary'}">
                  ${isOver ? `${formatINR(Math.abs(variance))} over cap` : `${formatINR(variance)} left`}
                </span>
              </div>
            </div>
            <div class="pt-2 border-top d-flex align-items-center justify-content-between gap-2" style="border-color: var(--border-subtle) !important;">
              <span class="small fw-semibold rf-text-muted"><i class="bi bi-sliders me-1"></i>Cap (₹)</span>
              <input type="number" min="0" step="100" value="${b.allocated}" class="form-control form-control-sm rf-input font-mono-tabular fw-bold text-end budget-cap-input" data-budget-cat="${escapeHtml(b.category)}" style="width: 115px;" />
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  return `
    <div class="d-flex flex-column gap-4 rf-animate-in">
      <div class="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3">
        <div>
          <div class="rf-label-xs rf-text-tertiary">${escapeHtml(activeMonth.label)} &middot; Target Envelope</div>
          <h1 class="font-display fs-3 fw-bold rf-text-primary mb-0 mt-1">Monthly Budget &amp; Planning</h1>
        </div>
        <button type="button" id="budget-reset-btn" class="rf-btn-surface"><i class="bi bi-arrow-counterclockwise me-1"></i>Reset Default Caps</button>
      </div>

      <div class="row g-3">
        <div class="col-12 col-sm-6 col-lg-4 col-xl-3">
          <form id="budget-salary-form" class="rf-card p-3 h-100 d-flex flex-column justify-content-between gap-2">
            <span class="rf-label-xs">Monthly Salary Ceiling</span>
            <div class="input-group input-group-sm">
              <span class="input-group-text rf-input fw-bold">₹</span>
              <input type="number" min="0" step="100" id="budget-salary-input" value="${activeMonth.salary}" class="form-control rf-input font-mono-tabular fw-bold" />
              <button type="submit" class="rf-btn-primary py-1 px-3">Update</button>
            </div>
          </form>
        </div>
        <div class="col-12 col-sm-6 col-lg-4 col-xl-3">
          <div class="rf-card p-3 h-100">
            <div class="rf-label-xs">Total Allocated Cap</div>
            <div class="font-display fs-4 fw-bold font-mono-tabular mt-1">${formatINR(totalAllocated)}</div>
            <div class="rf-text-muted" style="font-size: 11px;">${activeMonth.salary > 0 ? `${((totalAllocated / activeMonth.salary) * 100).toFixed(1)}% of salary planned` : 'No salary baseline'}</div>
          </div>
        </div>
        <div class="col-12 col-sm-6 col-lg-4 col-xl-3">
          <div class="rf-card p-3 h-100">
            <div class="rf-label-xs">Actual Category Spend</div>
            <div class="font-display fs-4 fw-bold font-mono-tabular rf-text-accent mt-1">${formatINR(totalSpent)}</div>
            <div class="rf-text-muted" style="font-size: 11px;">${totalAllocated > 0 ? `${((totalSpent / totalAllocated) * 100).toFixed(1)}% of budget utilized` : '0% utilized'}</div>
          </div>
        </div>
        <div class="col-12 col-sm-6 col-lg-4 col-xl-3">
          <div class="rf-surface p-3 h-100">
            <div class="rf-label-xs">Unallocated Buffer</div>
            <div class="font-display fs-4 fw-bold font-mono-tabular mt-1 ${unallocated < 0 ? 'rf-text-error' : 'rf-text-tertiary'}">${formatINR(unallocated)}</div>
            <div class="rf-text-muted" style="font-size: 11px;">${unallocated < 0 ? 'Planned caps exceed salary' : 'Free cushion remaining'}</div>
          </div>
        </div>
      </div>

      <div class="row g-3">${cardsHtml}</div>
    </div>
  `;
}

function renderBorrowLendView(state, uiState) {
  const activeMonth = getActiveMonth(state);
  const bounds = getMonthDateBounds(activeMonth.key);
  const dir = uiState.borrowDirection || 'lent';
  const filter = uiState.borrowFilter || 'all';

  const openLent = state.borrowLend.filter((b) => b.direction === 'lent' && !b.settled).reduce((s, b) => s + b.amount, 0);
  const openBorrowed = state.borrowLend.filter((b) => b.direction === 'borrowed' && !b.settled).reduce((s, b) => s + b.amount, 0);
  const netPos = openLent - openBorrowed;

  const filtered = state.borrowLend
    .filter((b) => {
      if (filter === 'lent') return b.direction === 'lent';
      if (filter === 'borrowed') return b.direction === 'borrowed';
      if (filter === 'open') return !b.settled;
      if (filter === 'settled') return b.settled;
      return true;
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  const listHtml =
    filtered.length === 0
      ? `<div class="py-5 text-center rounded-3 border border-dashed small rf-text-muted" style="border-color: var(--border-strong) !important;">
           No borrow or give entries recorded yet. Use the form above to track money given or borrowed.
         </div>`
      : filtered
          .map((e) => {
            const isLent = e.direction === 'lent';
            return `
              <div class="rf-surface p-3 d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3 ${e.settled ? 'opacity-75' : ''}">
                <div class="d-flex align-items-center gap-3 min-w-0">
                  <button type="button" class="rf-tick-box ${e.settled ? 'checked' : ''}" data-toggle-borrow="${escapeHtml(e.id)}" title="${e.settled ? 'Mark unsettled' : 'Mark settled'}">
                    ${e.settled ? '<i class="bi bi-check-lg fw-bold"></i>' : ''}
                  </button>
                  <div class="min-w-0">
                    <div class="d-flex align-items-center gap-2">
                      <span class="small fw-bold text-truncate ${e.settled ? 'text-decoration-line-through rf-text-muted' : 'rf-text-primary'}">${escapeHtml(e.personName)}</span>
                      <span style="font-size: 11px;" class="fw-semibold ${isLent ? 'rf-text-tertiary' : 'rf-text-error'}">${isLent ? 'Given' : 'Borrowed'}</span>
                    </div>
                    <div class="rf-text-muted text-truncate" style="font-size: 11.5px;">
                      ${formatDisplayDate(e.date)} &middot; ${escapeHtml(e.note)}${e.settled && e.settledDate ? ' &middot; Settled ' + formatDisplayDate(e.settledDate) : ''}
                    </div>
                  </div>
                </div>
                <div class="d-flex align-items-center justify-content-between justify-content-sm-end gap-3 flex-shrink-0">
                  <span class="small font-mono-tabular fw-bold ${e.settled ? 'rf-text-muted' : isLent ? 'rf-text-tertiary' : 'rf-text-error'}">
                    ${isLent ? '+' : '-'}${formatINR(e.amount, 2)}
                  </span>
                  <button type="button" class="btn btn-sm p-1 rf-text-error" data-delete-borrow="${escapeHtml(e.id)}"><i class="bi bi-trash"></i></button>
                </div>
              </div>
            `;
          })
          .join('');

  return `
    <div class="d-flex flex-column gap-4 rf-animate-in">
      <div>
        <div class="rf-label-xs rf-text-tertiary">${escapeHtml(activeMonth.label)} &middot; Personal IOUs</div>
        <h1 class="font-display fs-3 fw-bold rf-text-primary mb-0 mt-1">Borrow &amp; Give (Lending Tracker)</h1>
      </div>

      <div class="row g-3">
        <div class="col-12 col-sm-4"><div class="rf-card p-4 d-flex justify-content-between align-items-center"><div><div class="rf-label-xs">Given to Someone (Receive)</div><div class="font-display fs-4 fw-bold font-mono-tabular rf-text-tertiary mt-1">${formatINR(openLent)}</div><div class="rf-text-muted" style="font-size: 11px;">Pending returns from others</div></div><i class="bi bi-arrow-up-right fs-4 rf-text-tertiary"></i></div></div>
        <div class="col-12 col-sm-4"><div class="rf-card p-4 d-flex justify-content-between align-items-center"><div><div class="rf-label-xs">Borrowed (To Repay)</div><div class="font-display fs-4 fw-bold font-mono-tabular rf-text-error mt-1">${formatINR(openBorrowed)}</div><div class="rf-text-muted" style="font-size: 11px;">Open borrowed dues</div></div><i class="bi bi-arrow-down-left fs-4 rf-text-error"></i></div></div>
        <div class="col-12 col-sm-4"><div class="rf-surface p-4 d-flex justify-content-between align-items-center"><div><div class="rf-label-xs">Net IOU Position</div><div class="font-display fs-4 fw-bold font-mono-tabular mt-1 ${netPos >= 0 ? 'rf-text-tertiary' : 'rf-text-error'}">${netPos >= 0 ? '+' : ''}${formatINR(netPos)}</div><div class="rf-text-muted" style="font-size: 11px;">${netPos >= 0 ? 'Net receivable' : 'Net payable'}</div></div><i class="bi bi-coin fs-4 rf-text-accent"></i></div></div>
      </div>

      <form id="borrow-form" class="rf-card p-4 d-flex flex-column gap-3">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <h2 class="font-display fs-6 fw-bold mb-0">Record Borrow or Given Money</h2>
          <div class="rf-segmented">
            <button type="button" class="rf-seg-btn ${dir === 'lent' ? 'active' : ''}" data-borrow-dir="lent">Give Someone (Lent)</button>
            <button type="button" class="rf-seg-btn ${dir === 'borrowed' ? 'active' : ''}" data-borrow-dir="borrowed">Borrow (Taken)</button>
          </div>
        </div>
        <div class="row g-2">
          <div class="col-12 col-sm-6 col-lg-4 col-xl-3"><input type="text" required id="borrow-person" class="form-control rf-input" placeholder="Person Name (e.g. Karthik)" /></div>
          <div class="col-6 col-lg-3 col-xl-2"><div class="input-group"><span class="input-group-text rf-input fw-bold">₹</span><input type="number" required min="1" step="any" id="borrow-amount" class="form-control rf-input font-mono-tabular" placeholder="Amount" /></div></div>
          <div class="col-6 col-lg-3 col-xl-2"><input type="date" required id="borrow-date" min="${bounds.min}" max="${bounds.max}" value="${bounds.defaultDate}" class="form-control rf-input font-mono-tabular" /></div>
          <div class="col-12 col-sm-6 col-lg-4 col-xl-3"><input type="text" id="borrow-note" class="form-control rf-input" placeholder="Reason / Note (optional)" /></div>
          <div class="col-12 col-sm-6 col-lg-3 col-xl-2"><button type="submit" class="rf-btn-primary w-100 h-100">${dir === 'lent' ? '+ Add Given' : '+ Add Borrowed'}</button></div>
        </div>
      </form>

      <div class="rf-card p-4 d-flex flex-column gap-3">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <h3 class="font-display fs-6 fw-bold mb-0">Records (${filtered.length})</h3>
          <div class="rf-segmented overflow-auto">
            ${[
              { id: 'all', label: 'All' },
              { id: 'lent', label: 'Given' },
              { id: 'borrowed', label: 'Borrowed' },
              { id: 'open', label: 'Pending' },
              { id: 'settled', label: 'Settled' },
            ]
              .map((t) => `<button type="button" class="rf-seg-btn ${filter === t.id ? 'active' : ''}" data-borrow-filter="${t.id}">${t.label}</button>`)
              .join('')}
          </div>
        </div>
        <div class="d-flex flex-column gap-2">${listHtml}</div>
      </div>
    </div>
  `;
}

function renderLoansView(state, uiState) {
  const activeMonth = getActiveMonth(state);
  const monthlyTotal = state.loans.reduce((s, l) => s + l.monthlyEmi, 0);
  const clearedTotal = state.loans
    .filter((l) => l.clearedMonths.includes(activeMonth.key))
    .reduce((s, l) => s + l.monthlyEmi, 0);
  const remainingPrincipal = state.loans.reduce((s, l) => s + l.principalRemaining, 0);
  const dti = activeMonth.salary > 0 ? ((monthlyTotal / activeMonth.salary) * 100).toFixed(1) : '0.0';

  const formHtml = uiState.showAddLoan
    ? `<form id="loans-add-form" class="rf-surface p-4 row g-2">
         <div class="col-12 col-sm-6 col-lg-4 col-xl-3"><input type="text" required id="loan-name" class="form-control rf-input" placeholder="Loan Title (e.g. Bike Loan)" /></div>
         <div class="col-12 col-sm-6 col-lg-4 col-xl-3"><input type="text" id="loan-lender" class="form-control rf-input" placeholder="Lender (e.g. ICICI Bank)" /></div>
         <div class="col-6 col-lg-3 col-xl-2"><input type="number" required min="100" id="loan-emi" class="form-control rf-input font-mono-tabular" placeholder="Monthly EMI (₹)" /></div>
         <div class="col-6 col-lg-3 col-xl-2"><input type="number" min="1000" id="loan-principal" class="form-control rf-input font-mono-tabular" placeholder="Principal (₹)" /></div>
         <div class="col-6 col-lg-3 col-xl-2"><input type="number" min="1" max="28" value="15" id="loan-due" class="form-control rf-input font-mono-tabular" placeholder="Due Day" /></div>
         <div class="col-6 col-lg-3 col-xl-2"><input type="number" step="0.1" value="10.5" id="loan-rate" class="form-control rf-input font-mono-tabular" placeholder="APR %" /></div>
         <div class="col-6 col-lg-4 col-xl-3">
           <select id="loan-channel" class="form-select rf-input">
             <option value="Bank Auto-Debit">Bank Auto-Debit</option>
             <option value="NACH">NACH Mandate</option>
             <option value="Standing Order">Standing Order</option>
             <option value="UPI Mandate">UPI Mandate</option>
           </select>
         </div>
         <div class="col-6 col-lg-4 col-xl-3 d-flex gap-2">
           <button type="submit" class="rf-btn-tertiary flex-grow-1">Save Loan</button>
           <button type="button" id="loans-cancel-add" class="rf-btn-surface">Cancel</button>
         </div>
       </form>`
    : '';

  const cardsHtml =
    state.loans.length === 0
      ? `<div class="col-12"><div class="rf-card p-5 text-center small rf-text-muted">No loans registered yet. Click <strong>Add Loan / EMI</strong> to track bank mandates.</div></div>`
      : state.loans
          .map((loan) => {
            const isCleared = loan.clearedMonths.includes(activeMonth.key);
            const pct =
              loan.principalTotal > 0
                ? Math.min(100, ((loan.principalTotal - loan.principalRemaining) / loan.principalTotal) * 100)
                : 0;
            return `
              <div class="col-12 col-md-6 col-lg-4">
                <div class="rf-card p-4 h-100 d-flex flex-column justify-content-between gap-3">
                  <div class="d-flex justify-content-between align-items-start gap-2">
                    <div class="d-flex align-items-center gap-2">
                      <div class="rounded-3 d-flex align-items-center justify-content-center" style="width: 38px; height: 38px; background: var(--accent-primary-soft); color: var(--accent-primary);">
                        <i class="bi bi-bank"></i>
                      </div>
                      <div>
                        <div class="fw-bold small">${escapeHtml(loan.name)}</div>
                        <div class="rf-text-muted" style="font-size: 11px;">${escapeHtml(loan.lender)} &middot; ${escapeHtml(loan.mandateCode)}</div>
                      </div>
                    </div>
                    <button type="button" class="btn btn-sm p-1 rf-text-error" data-delete-loan="${escapeHtml(loan.id)}"><i class="bi bi-trash"></i></button>
                  </div>
                  <div class="rf-surface p-3 row g-2 m-0">
                    <div class="col-6"><div class="rf-label-xs">Monthly EMI</div><div class="font-mono-tabular fw-bold">${formatINR(loan.monthlyEmi)}</div></div>
                    <div class="col-6"><div class="rf-label-xs">Remaining</div><div class="font-mono-tabular fw-bold">${formatINR(loan.principalRemaining)}</div></div>
                    <div class="col-6 rf-text-muted" style="font-size: 11px;">APR: <strong>${loan.interestRate}%</strong></div>
                    <div class="col-6 rf-text-muted" style="font-size: 11px;"><i class="bi bi-calendar-event me-1"></i>Due day ${loan.dueDay}</div>
                  </div>
                  <div>
                    <div class="d-flex justify-content-between small mb-1"><span class="rf-text-muted">Tenure Repayment</span><span class="font-mono-tabular fw-semibold">${loan.paidMonths}/${loan.tenureMonths} (${pct.toFixed(0)}%)</span></div>
                    <div class="rf-progress-track"><div class="rf-progress-fill" style="width: ${pct}%; background-color: var(--accent-primary);"></div></div>
                  </div>
                  <button type="button" class="w-100 ${isCleared ? 'rf-btn-surface rf-text-tertiary' : 'rf-btn-primary'}" data-toggle-loan="${escapeHtml(loan.id)}">
                    <i class="bi bi-check2-circle me-1"></i>${isCleared ? `Cleared for ${escapeHtml(activeMonth.shortLabel)}` : `Mark ${escapeHtml(activeMonth.shortLabel)} EMI Cleared`}
                  </button>
                </div>
              </div>
            `;
          })
          .join('');

  return `
    <div class="d-flex flex-column gap-4 rf-animate-in">
      <div class="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3">
        <div>
          <div class="rf-label-xs rf-text-accent">${escapeHtml(activeMonth.label)} &middot; Debt &amp; Mandate Register</div>
          <h1 class="font-display fs-3 fw-bold rf-text-primary mb-0 mt-1">Loans &amp; EMIs Tracking</h1>
        </div>
        <button type="button" id="loans-toggle-add" class="rf-btn-primary"><i class="bi bi-plus-lg me-1"></i>Add Loan / EMI</button>
      </div>

      <div class="row g-3">
        <div class="col-12 col-sm-6 col-lg-4 col-xl-3"><div class="rf-card p-3"><div class="rf-label-xs">Monthly EMI Burden</div><div class="font-display fs-4 fw-bold font-mono-tabular mt-1">${formatINR(monthlyTotal)}</div><div class="rf-text-error fw-semibold" style="font-size: 11px;">${dti}% of monthly salary</div></div></div>
        <div class="col-12 col-sm-6 col-lg-4 col-xl-3"><div class="rf-card p-3"><div class="rf-label-xs">Cleared This Cycle</div><div class="font-display fs-4 fw-bold font-mono-tabular rf-text-tertiary mt-1">${formatINR(clearedTotal)}</div><div class="rf-text-muted" style="font-size: 11px;">${formatINR(monthlyTotal - clearedTotal)} still pending</div></div></div>
        <div class="col-12 col-sm-6 col-lg-4 col-xl-3"><div class="rf-card p-3"><div class="rf-label-xs">Principal Outstanding</div><div class="font-display fs-4 fw-bold font-mono-tabular mt-1">${formatINR(remainingPrincipal)}</div><div class="rf-text-muted" style="font-size: 11px;">Across ${state.loans.length} active facilities</div></div></div>
        <div class="col-12 col-sm-6 col-lg-4 col-xl-3"><div class="rf-card p-3"><div class="rf-label-xs">Debt Health Threshold</div><div class="font-display fs-4 fw-bold rf-text-tertiary mt-1">${Number(dti) <= 30 ? 'Healthy' : 'Elevated'}</div><div class="rf-text-muted" style="font-size: 11px;">Target EMI-to-income &le; 30%</div></div></div>
      </div>

      ${formHtml}
      <div class="row g-3">${cardsHtml}</div>
    </div>
  `;
}

function calculateSipProjection(monthly, years, rate) {
  const n = years * 12;
  const r = rate / 12 / 100;
  const invested = monthly * n;
  if (r === 0) return { invested, futureValue: invested, gains: 0 };
  const fv = monthly * (((Math.pow(1 + r, n) - 1) / r) * (1 + r));
  return { invested: Math.round(invested), futureValue: Math.round(fv), gains: Math.round(fv - invested) };
}

function renderSavingsView(state, uiState) {
  const activeMonth = getActiveMonth(state);
  const savingsCorpus = state.goals.filter((g) => g.kind === 'savings').reduce((s, g) => s + g.currentAmount, 0);
  const invCorpus = state.goals.filter((g) => g.kind === 'investment').reduce((s, g) => s + g.currentAmount, 0);
  const monthlyCommit = state.goals.reduce((s, g) => s + g.monthlyContribution, 0);

  const sipMonthly = uiState.sipMonthly ?? 2500;
  const sipYears = uiState.sipYears ?? 5;
  const sipReturn = uiState.sipReturn ?? 14;
  const sip = calculateSipProjection(sipMonthly, sipYears, sipReturn);

  const formHtml = uiState.showAddGoal
    ? `<form id="savings-add-form" class="rf-surface p-4 row g-2">
         <div class="col-12 col-sm-6 col-lg-4 col-xl-3"><input type="text" required id="goal-name" class="form-control rf-input" placeholder="Goal / Fund Name" /></div>
         <div class="col-6 col-lg-3 col-xl-2"><select id="goal-kind" class="form-select rf-input"><option value="savings">Savings Reserve</option><option value="investment">Investment SIP</option></select></div>
         <div class="col-6 col-lg-3 col-xl-2"><input type="number" required min="1000" id="goal-target" class="form-control rf-input font-mono-tabular" placeholder="Target Corpus (₹)" /></div>
         <div class="col-6 col-lg-3 col-xl-2"><input type="number" min="100" id="goal-monthly" class="form-control rf-input font-mono-tabular" placeholder="Monthly SIP (₹)" /></div>
         <div class="col-6 col-lg-4 col-xl-3 d-flex gap-2">
           <button type="submit" class="rf-btn-tertiary flex-grow-1">Create</button>
           <button type="button" id="savings-cancel-add" class="rf-btn-surface">Cancel</button>
         </div>
       </form>`
    : '';

  const goalsHtml =
    state.goals.length === 0
      ? `<div class="col-12"><div class="rf-card p-5 text-center small rf-text-muted">No savings goals or SIP funds created yet. Click <strong>New Goal / SIP</strong> above.</div></div>`
      : state.goals
          .map((goal) => {
            const pct = goal.targetAmount > 0 ? Math.min(100, (goal.currentAmount / goal.targetAmount) * 100) : 0;
            const isInv = goal.kind === 'investment';
            return `
              <div class="col-12 col-md-6 col-lg-4">
                <div class="rf-card p-4 h-100 d-flex flex-column justify-content-between gap-3">
                  <div class="d-flex justify-content-between align-items-start">
                    <div class="d-flex align-items-center gap-2">
                      <div class="rounded-3 d-flex align-items-center justify-content-center" style="width: 38px; height: 38px; background: ${isInv ? 'var(--accent-tertiary-container)' : 'var(--accent-primary-soft)'}; color: ${isInv ? 'var(--accent-tertiary)' : 'var(--accent-primary)'};">
                        <i class="bi ${isInv ? 'bi-graph-up-arrow' : 'bi-shield-check'}"></i>
                      </div>
                      <div>
                        <div class="fw-bold small">${escapeHtml(goal.name)}</div>
                        <div class="rf-text-muted" style="font-size: 11px;">${escapeHtml(goal.institution)}</div>
                      </div>
                    </div>
                    <span class="rf-text-muted text-capitalize" style="font-size: 11px;">${escapeHtml(goal.kind)}</span>
                  </div>
                  <div>
                    <div class="d-flex justify-content-between align-items-baseline mb-1">
                      <span class="font-display fs-5 fw-bold font-mono-tabular">${formatINR(goal.currentAmount)}</span>
                      <span class="small font-mono-tabular rf-text-muted">of ${formatINR(goal.targetAmount)}</span>
                    </div>
                    <div class="rf-progress-track mb-1">
                      <div class="rf-progress-fill" style="width: ${pct}%; background: ${isInv ? 'var(--accent-tertiary)' : 'var(--accent-primary)'};"></div>
                    </div>
                    <div class="d-flex justify-content-between" style="font-size: 11px;">
                      <span class="rf-text-muted">${pct.toFixed(1)}% funded</span>
                      <span class="rf-text-muted">Monthly: ${formatINR(goal.monthlyContribution)}</span>
                    </div>
                  </div>
                  <button type="button" class="rf-btn-surface w-100" data-contribute-goal="${escapeHtml(goal.id)}">
                    + Record ${formatINR(goal.monthlyContribution)} Contribution
                  </button>
                </div>
              </div>
            `;
          })
          .join('');

  return `
    <div class="d-flex flex-column gap-4 rf-animate-in">
      <div class="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3">
        <div>
          <div class="rf-label-xs rf-text-tertiary">${escapeHtml(activeMonth.label)} &middot; Wealth &amp; Reserves</div>
          <h1 class="font-display fs-3 fw-bold rf-text-primary mb-0 mt-1">Savings &amp; Investments</h1>
        </div>
        <button type="button" id="savings-toggle-add" class="rf-btn-primary"><i class="bi bi-plus-lg me-1"></i>New Goal / SIP</button>
      </div>

      <div class="row g-3">
        <div class="col-12 col-sm-4"><div class="rf-card p-3"><div class="rf-label-xs">Liquid Savings Corpus</div><div class="font-display fs-4 fw-bold font-mono-tabular mt-1">${formatINR(savingsCorpus)}</div><div class="rf-text-muted" style="font-size: 11px;">Sabarimala &amp; emergency reserves</div></div></div>
        <div class="col-12 col-sm-4"><div class="rf-card p-3"><div class="rf-label-xs">Invested Mutual Funds</div><div class="font-display fs-4 fw-bold font-mono-tabular rf-text-tertiary mt-1">${formatINR(invCorpus)}</div><div class="rf-text-tertiary" style="font-size: 11px;">Active SIP compounding</div></div></div>
        <div class="col-12 col-sm-4"><div class="rf-card p-3"><div class="rf-label-xs">Monthly Wealth Velocity</div><div class="font-display fs-4 fw-bold font-mono-tabular rf-text-accent mt-1">${formatINR(monthlyCommit)}</div><div class="rf-text-muted" style="font-size: 11px;">${activeMonth.salary > 0 ? `${((monthlyCommit / activeMonth.salary) * 100).toFixed(1)}% of monthly salary` : ''}</div></div></div>
      </div>

      ${formHtml}
      <div class="row g-3">${goalsHtml}</div>

      <div class="rf-card p-4 d-flex flex-column gap-3">
        <div class="d-flex align-items-center gap-2">
          <i class="bi bi-calculator fs-5 rf-text-tertiary"></i>
          <div>
            <h2 class="font-display fs-6 fw-bold mb-0">SIP Wealth Projection Calculator</h2>
            <div class="small rf-text-muted">Estimate long-term corpus growth for your monthly Mutual Fund SIP contributions</div>
          </div>
        </div>
        <div class="row g-3 align-items-center">
          <div class="col-12 col-lg-7 row g-2 m-0">
            <div class="col-12 col-sm-4"><label class="rf-label-xs d-block mb-1" for="sip-monthly">Monthly SIP (₹)</label><input type="number" min="500" step="500" id="sip-monthly" value="${sipMonthly}" class="form-control rf-input font-mono-tabular fw-bold" /></div>
            <div class="col-6 col-sm-4"><label class="rf-label-xs d-block mb-1" for="sip-years">Horizon (Years)</label><input type="number" min="1" max="30" id="sip-years" value="${sipYears}" class="form-control rf-input font-mono-tabular fw-bold" /></div>
            <div class="col-6 col-sm-4"><label class="rf-label-xs d-block mb-1" for="sip-return">Expected CAGR (%)</label><input type="number" min="1" max="30" step="0.5" id="sip-return" value="${sipReturn}" class="form-control rf-input font-mono-tabular fw-bold" /></div>
          </div>
          <div class="col-12 col-lg-5">
            <div class="rf-surface p-3 row g-2 m-0">
              <div class="col-4"><div class="rf-label-xs">Invested</div><div class="small font-mono-tabular fw-bold mt-1" id="sip-invested">${formatINR(sip.invested)}</div></div>
              <div class="col-4"><div class="rf-label-xs">Est. Gains</div><div class="small font-mono-tabular fw-bold rf-text-accent mt-1" id="sip-gains">+${formatINR(sip.gains)}</div></div>
              <div class="col-4"><div class="rf-label-xs">Projected</div><div class="small font-mono-tabular fw-bold rf-text-tertiary mt-1" id="sip-fv">${formatINR(sip.futureValue)}</div></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderAnalyticsView(state) {
  const activeMonth = getActiveMonth(state);
  const budgets = getActiveBudgets(state, activeMonth.key);
  const monthlySeries = state.months.map((m) => {
    const mTx = state.transactions.filter((t) => t.monthKey === m.key);
    const spent = mTx.filter((t) => t.type === 'debit').reduce((s, t) => s + t.amount, 0);
    const credits = mTx.filter((t) => t.type === 'credit').reduce((s, t) => s + t.amount, 0);
    const inflow = m.salary + credits;
    return { key: m.key, label: m.shortLabel, inflow, spent, retained: inflow - spent };
  });

  const maxChartVal = Math.max(...monthlySeries.map((d) => Math.max(d.inflow, d.spent)), 10000) * 1.15;
  const activeDebits = state.transactions.filter((t) => t.monthKey === activeMonth.key && t.type === 'debit');
  const totalSpent = activeDebits.reduce((s, t) => s + t.amount, 0);
  const emiTotal = activeDebits.filter((t) => getCategoryGroup(t.category) === 'emis').reduce((s, t) => s + t.amount, 0);
  const wealthTotal = activeDebits.filter((t) => {
    const g = getCategoryGroup(t.category);
    return g === 'investments' || g === 'savings';
  }).reduce((s, t) => s + t.amount, 0);

  const savingsRate = activeMonth.salary > 0 ? (((wealthTotal + Math.max(0, activeMonth.salary - totalSpent)) / activeMonth.salary) * 100).toFixed(1) : '0.0';
  const dti = activeMonth.salary > 0 ? ((emiTotal / activeMonth.salary) * 100).toFixed(1) : '0.0';
  const totalBudget = budgets.reduce((s, b) => s + b.allocated, 0);
  const adherence = totalBudget > 0 ? ((totalSpent / totalBudget) * 100).toFixed(1) : '0.0';

  const gridLines = [0.25, 0.5, 0.75, 1]
    .map((frac) => {
      const y = 185 - frac * 150;
      return `
        <line x1="50" x2="620" y1="${y}" y2="${y}" stroke="var(--border-subtle)" stroke-dasharray="3 3" />
        <text x="8" y="${y + 4}" fill="var(--text-muted)" font-size="10">${formatCompactINR(Math.round(maxChartVal * frac))}</text>
      `;
    })
    .join('');

  const barGroups = monthlySeries
    .map((m, idx) => {
      const gx = 90 + idx * 135;
      const hIn = Math.max(4, (m.inflow / maxChartVal) * 150);
      const hOut = Math.max(4, (m.spent / maxChartVal) * 150);
      const hRet = Math.max(4, (Math.max(0, m.retained) / maxChartVal) * 150);
      const isCurr = m.key === activeMonth.key;
      const op = isCurr ? '1' : '0.7';
      return `
        <rect x="${gx}" y="${185 - hIn}" width="24" height="${hIn}" rx="4" fill="#c1c1ff" opacity="${op}" />
        <rect x="${gx + 30}" y="${185 - hOut}" width="24" height="${hOut}" rx="4" fill="#ffb4ab" opacity="${op}" />
        <rect x="${gx + 60}" y="${185 - hRet}" width="24" height="${hRet}" rx="4" fill="#2ee195" opacity="${op}" />
        <text x="${gx + 42}" y="206" text-anchor="middle" fill="${isCurr ? 'var(--text-primary)' : 'var(--text-muted)'}" font-size="11" font-weight="${isCurr ? '700' : '500'}">${escapeHtml(m.label)}</text>
      `;
    })
    .join('');

  const rowsHtml = budgets
    .map((b) => {
      const actual = activeDebits.filter((t) => t.category === b.category).reduce((s, t) => s + t.amount, 0);
      const variance = b.allocated - actual;
      const isOver = variance < 0;
      return `
        <tr>
          <td data-label="Category" class="fw-semibold">
            <span class="d-inline-block rounded-circle me-2" style="width: 9px; height: 9px; background: ${b.color};"></span>${escapeHtml(b.category)}
          </td>
          <td data-label="Planned Budget" class="text-end font-mono-tabular rf-text-secondary">${formatINR(b.allocated, 2)}</td>
          <td data-label="Actual Spend" class="text-end font-mono-tabular fw-semibold">${formatINR(actual, 2)}</td>
          <td data-label="Variance" class="text-end font-mono-tabular fw-bold ${isOver ? 'rf-text-error' : 'rf-text-tertiary'}">${isOver ? `-${formatINR(Math.abs(variance), 2)}` : `+${formatINR(variance, 2)}`}</td>
        </tr>
      `;
    })
    .join('');

  return `
    <div class="d-flex flex-column gap-4 rf-animate-in">
      <div class="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3">
        <div>
          <div class="rf-label-xs rf-text-accent">Multi-Cycle Performance &middot; ${escapeHtml(activeMonth.label)}</div>
          <h1 class="font-display fs-3 fw-bold rf-text-primary mb-0 mt-1">Analytics &amp; Reports</h1>
        </div>
        <button type="button" class="rf-btn-primary" data-export-csv><i class="bi bi-download me-1"></i>Download ${escapeHtml(activeMonth.shortLabel)} Report (CSV)</button>
      </div>

      <div class="row g-3">
        <div class="col-12 col-sm-4"><div class="rf-card p-4 d-flex justify-content-between align-items-center"><div><div class="rf-label-xs">Effective Savings &amp; SIP Rate</div><div class="font-display fs-4 fw-bold font-mono-tabular rf-text-tertiary mt-1">${savingsRate}%</div><div class="rf-text-muted" style="font-size: 11px;">Includes SIP, Reserves &amp; Unspent Buffer</div></div><i class="bi bi-graph-up-arrow fs-4 rf-text-tertiary"></i></div></div>
        <div class="col-12 col-sm-4"><div class="rf-card p-4 d-flex justify-content-between align-items-center"><div><div class="rf-label-xs">EMI Debt-to-Income Ratio</div><div class="font-display fs-4 fw-bold font-mono-tabular rf-text-accent mt-1">${dti}%</div><div class="rf-text-muted" style="font-size: 11px;">Recommended ceiling &le; 30%</div></div><i class="bi bi-percent fs-4 rf-text-accent"></i></div></div>
        <div class="col-12 col-sm-4"><div class="rf-card p-4 d-flex justify-content-between align-items-center"><div><div class="rf-label-xs">Budget Cap Utilization</div><div class="font-display fs-4 fw-bold font-mono-tabular mt-1">${adherence}%</div><div class="rf-text-muted" style="font-size: 11px;">Actual spend vs planned envelope</div></div><i class="bi bi-sliders fs-4 rf-text-accent"></i></div></div>
      </div>

      <div class="rf-card p-4 d-flex flex-column gap-3">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>
            <h2 class="font-display fs-5 fw-bold mb-0">Monthly Cashflow Comparison</h2>
            <div class="small rf-text-muted">Salary inflow vs total committed outflows across billing cycles</div>
          </div>
          <div class="d-flex gap-3 small rf-text-secondary">
            <span><span class="d-inline-block rounded-1 me-1" style="width: 10px; height: 10px; background: #c1c1ff;"></span>Salary</span>
            <span><span class="d-inline-block rounded-1 me-1" style="width: 10px; height: 10px; background: #ffb4ab;"></span>Outflow</span>
            <span><span class="d-inline-block rounded-1 me-1" style="width: 10px; height: 10px; background: #2ee195;"></span>Surplus</span>
          </div>
        </div>
        <div class="overflow-auto">
          <svg viewBox="0 0 640 220" style="min-width: 540px; width: 100%; height: 240px;" aria-label="Multi-month cashflow comparison">
            ${gridLines}
            <line x1="50" x2="620" y1="185" y2="185" stroke="var(--border-strong)" />
            ${barGroups}
          </svg>
        </div>
      </div>

      <div class="rf-card p-4 d-flex flex-column gap-3">
        <h2 class="font-display fs-5 fw-bold mb-0">Category Budget vs Actual Variance (${escapeHtml(activeMonth.label)})</h2>
        <div class="table-responsive">
          <table class="rf-table rf-table-stack small">
            <thead>
              <tr><th>Category</th><th class="text-end">Planned Budget</th><th class="text-end">Actual Spend</th><th class="text-end">Variance</th></tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function renderCalendarView(state, uiState) {
  const activeMonth = getActiveMonth(state);
  const currentInfo = getCurrentMonthInfo();
  const [yStr, mStr] = activeMonth.key.split('-');
  const year = Number(yStr);
  const monthIdx = Number(mStr) - 1;
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const firstWeekday = new Date(year, monthIdx, 1).getDay();

  const defaultDay = activeMonth.key === currentInfo.key ? new Date().getDate() : 1;
  const selectedDay = Math.min(daysInMonth, uiState.selectedCalDay || defaultDay);
  const selectedDateIso = `${activeMonth.key}-${String(selectedDay).padStart(2, '0')}`;

  const monthTxs = state.transactions.filter((t) => t.monthKey === activeMonth.key);
  const txByDay = new Map();
  monthTxs.forEach((tx) => {
    const d = Number(String(tx.date).split('-')[2]);
    if (!Number.isNaN(d)) {
      if (!txByDay.has(d)) txByDay.set(d, []);
      txByDay.get(d).push(tx);
    }
  });

  const loansByDay = new Map();
  state.loans.forEach((l) => {
    const d = Math.min(daysInMonth, l.dueDay);
    if (!loansByDay.has(d)) loansByDay.set(d, []);
    loansByDay.get(d).push(l);
  });

  const cells = [];
  for (let i = 0; i < firstWeekday; i++) cells.push('<div></div>');
  for (let d = 1; d <= daysInMonth; d++) {
    const dTx = txByDay.get(d) || [];
    const dLoans = loansByDay.get(d) || [];
    const spend = dTx.filter((t) => t.type === 'debit').reduce((s, t) => s + t.amount, 0);
    const isSel = selectedDay === d;
    cells.push(`
      <button type="button" class="rf-cal-cell ${isSel ? 'selected' : ''}" data-cal-day="${d}">
        <div class="d-flex justify-content-between align-items-center w-100">
          <span class="small fw-bold tabular-nums ${isSel ? 'rf-text-accent' : 'rf-text-primary'}">${d}</span>
          ${dLoans.length > 0 ? '<i class="bi bi-credit-card rf-text-error" style="font-size: 11px;"></i>' : ''}
        </div>
        <div class="w-100">
          ${spend > 0 ? `<div class="font-mono-tabular fw-bold rf-text-primary text-truncate" style="font-size: 10.5px;">-${formatCompactINR(spend)}</div>` : ''}
          ${dTx.length > 0 ? `<div class="rf-text-muted text-truncate" style="font-size: 10px;">${dTx.length} ${dTx.length === 1 ? 'entry' : 'entries'}</div>` : ''}
        </div>
      </button>
    `);
  }

  const selTxs = txByDay.get(selectedDay) || [];
  const selLoans = loansByDay.get(selectedDay) || [];

  return `
    <div class="d-flex flex-column gap-4 rf-animate-in">
      <div class="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3">
        <div>
          <div class="rf-label-xs rf-text-tertiary">${escapeHtml(activeMonth.label)} &middot; Cashflow Schedule</div>
          <h1 class="font-display fs-3 fw-bold rf-text-primary mb-0 mt-1">Calendar View</h1>
        </div>
        <button type="button" class="rf-btn-primary" data-open-expense-date="${selectedDateIso}">
          <i class="bi bi-plus-circle me-1"></i>Log Expense on ${formatDisplayDate(selectedDateIso)}
        </button>
      </div>

      <div class="row g-4 align-items-start">
        <div class="col-12 col-lg-8">
          <div class="rf-card p-4">
            <div class="rf-cal-grid mb-2 text-center rf-label-xs">
              <div>Sun</div><div>Mon</div><div>Tue</div><div>Wed</div><div>Thu</div><div>Fri</div><div>Sat</div>
            </div>
            <div class="rf-cal-grid">${cells.join('')}</div>
          </div>
        </div>

        <div class="col-12 col-lg-4">
          <div class="rf-card p-4 d-flex flex-column gap-3">
            <div class="d-flex justify-content-between align-items-center">
              <div class="d-flex align-items-center gap-2">
                <i class="bi bi-calendar3 rf-text-accent"></i>
                <h2 class="font-display fs-6 fw-bold mb-0">${formatDisplayDate(selectedDateIso)}</h2>
              </div>
              <button type="button" class="btn btn-link p-0 small fw-semibold rf-text-accent text-decoration-none" data-open-expense-date="${selectedDateIso}">+ Add</button>
            </div>

            ${
              selLoans.length > 0
                ? `<div class="d-flex flex-column gap-2">
                     <div class="rf-label-xs rf-text-error">Scheduled EMI Mandates</div>
                     ${selLoans
                       .map(
                         (l) => `<div class="p-3 rounded-3 d-flex justify-content-between align-items-center" style="background: var(--accent-error-container); border: 1px solid rgba(255,180,171,0.35);">
                           <div><div class="small fw-bold">${escapeHtml(l.name)}</div><div class="rf-text-muted" style="font-size: 11px;">${escapeHtml(l.channel)}</div></div>
                           <span class="small font-mono-tabular fw-bold rf-text-error">${formatINR(l.monthlyEmi)}</span>
                         </div>`
                       )
                       .join('')}
                   </div>`
                : ''
            }

            <div class="d-flex flex-column gap-2">
              <div class="rf-label-xs">Logged Transactions (${selTxs.length})</div>
              ${
                selTxs.length === 0
                  ? '<div class="p-4 text-center rounded-3 border border-dashed small rf-text-muted" style="border-color: var(--border-strong) !important;">No transactions posted on this date.</div>'
                  : selTxs
                      .map(
                        (tx) => `<div class="rf-surface p-3 d-flex justify-content-between align-items-center gap-2">
                          <div class="min-w-0">
                            <div class="small fw-semibold text-truncate">${escapeHtml(tx.title)}</div>
                            <div class="rf-text-muted text-truncate" style="font-size: 11px;">${escapeHtml(tx.category)} &middot; ${escapeHtml(tx.paymentMethod)}</div>
                          </div>
                          <span class="small font-mono-tabular fw-bold flex-shrink-0">${tx.type === 'credit' ? '+' : '-'}${formatINR(tx.amount, 2)}</span>
                        </div>`
                      )
                      .join('')
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

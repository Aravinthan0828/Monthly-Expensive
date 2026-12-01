const CODE_GS_SOURCE = `/**
 * RupeeFlow — Google Sheets Sync Backend (Google Apps Script)
 *
 * Setup Instructions:
 * 1. Open Google Sheets (https://sheets.google.com) and create a new spreadsheet.
 * 2. Click Extensions -> Apps Script.
 * 3. Delete any code in Code.gs and paste this entire script.
 * 4. Click Save, then click Deploy -> New deployment -> Select type: Web app.
 * 5. Set "Execute as": Me, and "Who has access": Anyone.
 * 6. Click Deploy, authorize permissions, and copy the Web app URL.
 * 7. Paste that URL into RupeeFlow -> "Connect Google Sheet".
 *
 * Login:
 * - A "Credentials" sheet is created automatically with the columns
 *   username | password (default row: Aravinthan S / Ar@0828).
 * - RupeeFlow asks for this password every time the app is opened.
 *   Change the password by editing the cell in the "Credentials" sheet.
 * - After updating this script, use Deploy -> Manage deployments -> Edit ->
 *   Version: New version -> Deploy, so the app can use the new login check.
 *
 * Multi-device sync + timestamps:
 * - Every sheet row has an "updatedAt" column (date + time, India time) that is
 *   stamped automatically whenever the row is added or changed.
 * - Transactions also keep "createdAt" (when the entry was first logged).
 * - Meta sheet holds "revision" (bumps on every accepted sync), "lastSyncedAt",
 *   "lastSyncedBy". A "SyncLog" sheet records each sync with date + time + device.
 * - The app compares the revision to detect changes made on another device
 *   (APK / browser) and merges them instead of overwriting.
 */

var SHEET_NAMES = {
  MONTHS: 'Months',
  BUDGETS: 'Budgets',
  STATIC_COMMITMENTS: 'StaticCommitments',
  BORROW_LEND: 'BorrowLend',
  TRANSACTIONS: 'Transactions',
  LOANS: 'Loans',
  GOALS: 'Goals',
  META: 'Meta',
  CREDENTIALS: 'Credentials',
  SYNC_LOG: 'SyncLog'
};

// All timestamps written to the sheet use this time zone (change if needed).
var APP_TZ = 'Asia/Kolkata';
var TS_FORMAT = 'yyyy-MM-dd HH:mm:ss';
var SYNC_LOG_MAX_ROWS = 300;

// Sheet schemas. "updatedAt" is always the last column and is stamped by the script.
var SCHEMAS = {
  Months: { key: 'monthKey', headers: ['monthKey', 'label', 'shortLabel', 'salary', 'sheetId', 'updatedAt'] },
  Budgets: { key: ['monthKey', 'category'], headers: ['monthKey', 'category', 'label', 'allocated', 'color', 'group', 'updatedAt'] },
  StaticCommitments: { key: 'id', headers: ['id', 'title', 'category', 'amount', 'completedMonths', 'updatedAt'] },
  BorrowLend: { key: 'id', headers: ['id', 'monthKey', 'direction', 'personName', 'amount', 'date', 'note', 'settled', 'settledDate', 'updatedAt'] },
  Transactions: { key: 'id', headers: ['id', 'monthKey', 'date', 'title', 'subtitle', 'category', 'amount', 'paymentMethod', 'type', 'staticCommitmentId', 'createdAt', 'updatedAt'] },
  Loans: { key: 'id', headers: ['id', 'name', 'lender', 'category', 'mandateCode', 'monthlyEmi', 'dueDay', 'principalTotal', 'principalRemaining', 'interestRate', 'tenureMonths', 'paidMonths', 'channel', 'accentColor', 'clearedMonths', 'updatedAt'] },
  Goals: { key: 'id', headers: ['id', 'name', 'kind', 'category', 'targetAmount', 'currentAmount', 'monthlyContribution', 'institution', 'expectedReturnPct', 'nextDueDate', 'updatedAt'] }
};

// Columns that must stay plain text (stops Sheets turning "2026-12" / dates into Date cells).
var TEXT_COLUMNS = ['monthKey', 'date', 'settledDate', 'nextDueDate', 'id', 'sheetId', 'completedMonths', 'clearedMonths', 'createdAt', 'updatedAt'];

function nowStamp_() {
  return Utilities.formatDate(new Date(), APP_TZ, TS_FORMAT);
}

var DEFAULT_LOGIN = { username: 'Aravinthan S', password: 'Ar@0828' };

function getOrCreateSheet_(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    if (headers && headers.length > 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
      sheet.setFrozenRows(1);
    }
  } else if (sheet.getLastRow() === 0 && headers && headers.length > 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function ensureHeaders_(sheet, headers) {
  var cur = sheet.getLastColumn() > 0 ? sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), headers.length)).getValues()[0] : [];
  var same = headers.every(function (h, i) { return cur[i] === h; });
  if (!same) {
    // Keep existing rows readable: re-map old rows by header name into the new layout.
    var oldHeaders = cur.filter(function (c) { return c !== ''; });
    var lastRow = sheet.getLastRow();
    var oldRows = [];
    if (lastRow > 1 && oldHeaders.length > 0) {
      oldRows = sheet.getRange(2, 1, lastRow - 1, oldHeaders.length).getValues();
    }
    sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), headers.length)).clearContent();
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    if (oldRows.length > 0) {
      sheet.getRange(2, 1, lastRow - 1, Math.max(sheet.getLastColumn(), headers.length)).clearContent();
      var remapped = oldRows.map(function (r) {
        return headers.map(function (h) {
          var idx = oldHeaders.indexOf(h);
          return idx >= 0 ? r[idx] : '';
        });
      });
      sheet.getRange(2, 1, remapped.length, headers.length).setValues(remapped);
    }
  }
}

function initializeWorkbook_(ss) {
  Object.keys(SCHEMAS).forEach(function (name) {
    var sheet = getOrCreateSheet_(ss, name, SCHEMAS[name].headers);
    ensureHeaders_(sheet, SCHEMAS[name].headers);
  });
  var meta = getOrCreateSheet_(ss, SHEET_NAMES.META, ['key', 'value']);
  ensureHeaders_(meta, ['key', 'value']);
  var log = getOrCreateSheet_(ss, SHEET_NAMES.SYNC_LOG, ['time', 'device', 'revision', 'transactions', 'note']);
  ensureHeaders_(log, ['time', 'device', 'revision', 'transactions', 'note']);

  var cred = getOrCreateSheet_(ss, SHEET_NAMES.CREDENTIALS, ['username', 'password']);
  if (cred.getLastRow() < 2) {
    cred.getRange(2, 1, 1, 2).setNumberFormat('@').setValues([[DEFAULT_LOGIN.username, DEFAULT_LOGIN.password]]);
  }
}

function getMeta_(ss) {
  var out = {};
  readSheetObjects_(ss.getSheetByName(SHEET_NAMES.META)).forEach(function (r) { out[String(r.key)] = r.value; });
  return out;
}

function getRevision_(ss) {
  return Number(getMeta_(ss).revision) || 0;
}

// Normalise any cell/incoming value so old and new rows can be compared.
function sigPart_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, APP_TZ, 'yyyy-MM-dd');
  if (Array.isArray(v)) return JSON.stringify(v);
  if (v === undefined || v === null) return '';
  return String(v);
}

function rowKey_(schema, obj) {
  var keys = Array.isArray(schema.key) ? schema.key : [schema.key];
  return keys.map(function (k) { return sigPart_(obj[k]); }).join('|');
}

/**
 * Writes items into the sheet. A row's updatedAt is kept if nothing changed,
 * and set to "now" when the row is new or any value changed.
 */
function writeTimestamped_(ss, name, items) {
  var schema = SCHEMAS[name];
  var sheet = ss.getSheetByName(name);
  var headers = schema.headers;
  var dataHeaders = headers.filter(function (h) { return h !== 'updatedAt'; });
  var now = nowStamp_();

  var existing = {};
  readSheetObjects_(sheet).forEach(function (o) {
    existing[rowKey_(schema, o)] = {
      sig: dataHeaders.map(function (h) { return sigPart_(o[h]); }).join('\\u0001'),
      updatedAt: sigPart_(o.updatedAt)
    };
  });

  var lastRow = sheet.getLastRow();
  if (lastRow > 1) sheet.getRange(2, 1, lastRow - 1, headers.length).clearContent();
  if (!items || items.length === 0) return;

  // Text columns first, so Sheets does not convert "2026-12" or dates.
  headers.forEach(function (h, i) {
    if (TEXT_COLUMNS.indexOf(h) >= 0) sheet.getRange(2, i + 1, items.length, 1).setNumberFormat('@');
  });

  var rows = items.map(function (item) {
    var sig = dataHeaders.map(function (h) { return sigPart_(item[h]); }).join('\\u0001');
    var prev = existing[rowKey_(schema, item)];
    var updatedAt = prev && prev.sig === sig && prev.updatedAt ? prev.updatedAt : now;
    return headers.map(function (h) {
      if (h === 'updatedAt') return updatedAt;
      var val = item[h];
      if (Array.isArray(val)) return JSON.stringify(val);
      return val === undefined || val === null ? '' : val;
    });
  });
  sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
}

function checkLogin_(ss, username, password) {
  var cred = ss.getSheetByName(SHEET_NAMES.CREDENTIALS);
  if (!cred || cred.getLastRow() < 2) return false;
  var rows = cred.getRange(2, 1, cred.getLastRow() - 1, 2).getValues();
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][0]).trim() === String(username).trim() && String(rows[i][1]) === String(password)) {
      return true;
    }
  }
  return false;
}

function readSheetObjects_(sheet) {
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return [];
  var values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  var headers = values[0];
  var rows = [];
  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    if (row.join('') === '') continue;
    var obj = {};
    for (var c = 0; c < headers.length; c++) {
      obj[headers[c]] = row[c];
    }
    rows.push(obj);
  }
  return rows;
}

function writeSheetObjects_(sheet, headers, items) {
  var lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, headers.length).clearContent();
  }
  if (!items || items.length === 0) return;

  var rows = items.map(function (item) {
    return headers.map(function (h) {
      var val = item[h];
      if (Array.isArray(val)) return JSON.stringify(val);
      return val === undefined || val === null ? '' : val;
    });
  });

  sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
}

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function formatDateCell_(val) {
  if (val instanceof Date) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  return String(val || '');
}

function doGet(e) {
  try {
    var action = (e && e.parameter && e.parameter.action) ? e.parameter.action : 'getState';
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    initializeWorkbook_(ss);

    if (action === 'ping') {
      return jsonResponse_({
        ok: true,
        spreadsheetName: ss.getName(),
        timestamp: new Date().toISOString(),
        revision: getRevision_(ss),
        lastSyncedAt: String(getMeta_(ss).lastSyncedAt || '')
      });
    }

    var months = readSheetObjects_(ss.getSheetByName(SHEET_NAMES.MONTHS)).map(function (m) {
      return {
        key: String(m.monthKey),
        label: String(m.label),
        shortLabel: String(m.shortLabel),
        salary: Number(m.salary) || 0,
        sheetId: String(m.sheetId || '#RF-1001')
      };
    });

    var budgetRows = readSheetObjects_(ss.getSheetByName(SHEET_NAMES.BUDGETS));
    var budgetsByMonth = {};
    budgetRows.forEach(function (b) {
      var mk = String(b.monthKey);
      if (!budgetsByMonth[mk]) budgetsByMonth[mk] = [];
      budgetsByMonth[mk].push({
        category: String(b.category),
        label: String(b.label),
        allocated: Number(b.allocated) || 0,
        color: String(b.color || '#c1c1ff'),
        group: String(b.group || 'essentials')
      });
    });

    var staticCommitments = readSheetObjects_(ss.getSheetByName(SHEET_NAMES.STATIC_COMMITMENTS)).map(function (s) {
      var completed = [];
      try {
        completed = s.completedMonths ? JSON.parse(String(s.completedMonths)) : [];
      } catch (err) {
        completed = [];
      }
      return {
        id: String(s.id),
        title: String(s.title),
        category: String(s.category),
        amount: Number(s.amount) || 0,
        completedMonths: completed
      };
    });

    var borrowLend = readSheetObjects_(ss.getSheetByName(SHEET_NAMES.BORROW_LEND)).map(function (bl) {
      return {
        id: String(bl.id),
        monthKey: String(bl.monthKey),
        direction: String(bl.direction || 'lent'),
        personName: String(bl.personName),
        amount: Number(bl.amount) || 0,
        date: formatDateCell_(bl.date),
        note: String(bl.note || ''),
        settled: bl.settled === true || String(bl.settled) === 'true',
        settledDate: formatDateCell_(bl.settledDate) || undefined
      };
    });

    var transactions = readSheetObjects_(ss.getSheetByName(SHEET_NAMES.TRANSACTIONS)).map(function (t) {
      return {
        id: String(t.id),
        monthKey: String(t.monthKey),
        date: formatDateCell_(t.date),
        title: String(t.title),
        subtitle: String(t.subtitle),
        category: String(t.category),
        amount: Number(t.amount) || 0,
        paymentMethod: String(t.paymentMethod),
        type: String(t.type || 'debit'),
        staticCommitmentId: t.staticCommitmentId ? String(t.staticCommitmentId) : undefined,
        createdAt: t.createdAt ? String(t.createdAt) : undefined
      };
    });

    var loans = readSheetObjects_(ss.getSheetByName(SHEET_NAMES.LOANS)).map(function (l) {
      var cleared = [];
      try {
        cleared = l.clearedMonths ? JSON.parse(String(l.clearedMonths)) : [];
      } catch (err) {
        cleared = [];
      }
      return {
        id: String(l.id),
        name: String(l.name),
        lender: String(l.lender),
        category: String(l.category),
        mandateCode: String(l.mandateCode),
        monthlyEmi: Number(l.monthlyEmi) || 0,
        dueDay: Number(l.dueDay) || 15,
        principalTotal: Number(l.principalTotal) || 0,
        principalRemaining: Number(l.principalRemaining) || 0,
        interestRate: Number(l.interestRate) || 0,
        tenureMonths: Number(l.tenureMonths) || 12,
        paidMonths: Number(l.paidMonths) || 0,
        channel: String(l.channel),
        accentColor: String(l.accentColor || '#c1c1ff'),
        clearedMonths: cleared
      };
    });

    var goals = readSheetObjects_(ss.getSheetByName(SHEET_NAMES.GOALS)).map(function (g) {
      return {
        id: String(g.id),
        name: String(g.name),
        kind: String(g.kind || 'savings'),
        category: String(g.category),
        targetAmount: Number(g.targetAmount) || 0,
        currentAmount: Number(g.currentAmount) || 0,
        monthlyContribution: Number(g.monthlyContribution) || 0,
        institution: String(g.institution),
        expectedReturnPct: g.expectedReturnPct !== '' ? Number(g.expectedReturnPct) : undefined,
        nextDueDate: formatDateCell_(g.nextDueDate)
      };
    });

    var metaRows = readSheetObjects_(ss.getSheetByName(SHEET_NAMES.META));
    var activeMonthKey = '';
    metaRows.forEach(function (row) {
      if (row.key === 'activeMonthKey') activeMonthKey = String(row.value);
    });

    return jsonResponse_({
      ok: true,
      hasData: months.length > 0,
      revision: getRevision_(ss),
      spreadsheetName: ss.getName(),
      state: {
        activeMonthKey: activeMonthKey,
        months: months,
        budgetsByMonth: budgetsByMonth,
        staticCommitments: staticCommitments,
        borrowLend: borrowLend,
        transactions: transactions,
        loans: loans,
        goals: goals,
        lastSavedAt: new Date().toISOString()
      }
    });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err.toString() });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var body = JSON.parse(raw);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    initializeWorkbook_(ss);

    if (body.action === 'login') {
      return jsonResponse_({
        ok: true,
        authenticated: checkLogin_(ss, body.username || '', body.password || '')
      });
    }

    if (body.action === 'syncState' && body.state) {
      var st = body.state;

      // Another device saved since this device last synced -> refuse, the app merges and retries.
      var currentRevision = getRevision_(ss);
      if (body.baseRevision !== undefined && body.baseRevision !== null &&
          Number(body.baseRevision) !== currentRevision) {
        return jsonResponse_({ ok: false, conflict: true, revision: currentRevision, error: 'Sheet changed on another device' });
      }

      var monthRows = (st.months || []).map(function (m) {
        return { monthKey: m.key, label: m.label, shortLabel: m.shortLabel, salary: m.salary, sheetId: m.sheetId };
      });
      writeTimestamped_(ss, SHEET_NAMES.MONTHS, monthRows);

      var budgetRows = [];
      var bMap = st.budgetsByMonth || {};
      Object.keys(bMap).forEach(function (mk) {
        (bMap[mk] || []).forEach(function (b) {
          budgetRows.push({ monthKey: mk, category: b.category, label: b.label, allocated: b.allocated, color: b.color, group: b.group });
        });
      });
      writeTimestamped_(ss, SHEET_NAMES.BUDGETS, budgetRows);

      writeTimestamped_(ss, SHEET_NAMES.STATIC_COMMITMENTS, st.staticCommitments || []);
      writeTimestamped_(ss, SHEET_NAMES.BORROW_LEND, st.borrowLend || []);
      writeTimestamped_(ss, SHEET_NAMES.TRANSACTIONS, st.transactions || []);
      writeTimestamped_(ss, SHEET_NAMES.LOANS, st.loans || []);
      writeTimestamped_(ss, SHEET_NAMES.GOALS, st.goals || []);

      var newRevision = currentRevision + 1;
      var stamp = nowStamp_();
      var device = String(body.device || 'Unknown device');
      writeSheetObjects_(
        ss.getSheetByName(SHEET_NAMES.META),
        ['key', 'value'],
        [
          { key: 'activeMonthKey', value: st.activeMonthKey || '' },
          { key: 'revision', value: newRevision },
          { key: 'lastSyncedAt', value: stamp },
          { key: 'lastSyncedBy', value: device }
        ]
      );

      var log = ss.getSheetByName(SHEET_NAMES.SYNC_LOG);
      log.getRange(log.getLastRow() + 1, 1, 1, 5)
        .setNumberFormat('@')
        .setValues([[stamp, device, String(newRevision), String((st.transactions || []).length), '']]);
      if (log.getLastRow() > SYNC_LOG_MAX_ROWS + 1) {
        log.deleteRows(2, log.getLastRow() - SYNC_LOG_MAX_ROWS - 1);
      }

      return jsonResponse_({
        ok: true,
        spreadsheetName: ss.getName(),
        revision: newRevision,
        syncedAt: new Date().toISOString(),
        syncedAtLocal: stamp
      });
    }

    return jsonResponse_({ ok: false, error: 'Unsupported action' });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err.toString() });
  } finally {
    lock.releaseLock();
  }
}
`;
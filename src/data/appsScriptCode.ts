import fs from 'fs';

export const CODE_GS_SOURCE = `/**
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
 */

var SHEET_NAMES = {
  MONTHS: 'Months',
  BUDGETS: 'Budgets',
  STATIC_COMMITMENTS: 'StaticCommitments',
  BORROW_LEND: 'BorrowLend',
  TRANSACTIONS: 'Transactions',
  LOANS: 'Loans',
  GOALS: 'Goals',
  META: 'Meta'
};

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

function initializeWorkbook_(ss) {
  getOrCreateSheet_(ss, SHEET_NAMES.MONTHS, ['monthKey', 'label', 'shortLabel', 'salary', 'sheetId']);
  getOrCreateSheet_(ss, SHEET_NAMES.BUDGETS, ['monthKey', 'category', 'label', 'allocated', 'color', 'group']);
  getOrCreateSheet_(ss, SHEET_NAMES.STATIC_COMMITMENTS, ['id', 'title', 'category', 'amount', 'completedMonths']);
  getOrCreateSheet_(ss, SHEET_NAMES.BORROW_LEND, ['id', 'monthKey', 'direction', 'personName', 'amount', 'date', 'note', 'settled', 'settledDate']);
  getOrCreateSheet_(ss, SHEET_NAMES.TRANSACTIONS, ['id', 'monthKey', 'date', 'title', 'subtitle', 'category', 'amount', 'paymentMethod', 'type', 'staticCommitmentId']);
  getOrCreateSheet_(ss, SHEET_NAMES.LOANS, ['id', 'name', 'lender', 'category', 'mandateCode', 'monthlyEmi', 'dueDay', 'principalTotal', 'principalRemaining', 'interestRate', 'tenureMonths', 'paidMonths', 'channel', 'accentColor', 'clearedMonths']);
  getOrCreateSheet_(ss, SHEET_NAMES.GOALS, ['id', 'name', 'kind', 'category', 'targetAmount', 'currentAmount', 'monthlyContribution', 'institution', 'expectedReturnPct', 'nextDueDate']);
  getOrCreateSheet_(ss, SHEET_NAMES.META, ['key', 'value']);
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
        timestamp: new Date().toISOString()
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
        staticCommitmentId: t.staticCommitmentId ? String(t.staticCommitmentId) : undefined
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

    if (body.action === 'syncState' && body.state) {
      var st = body.state;

      var monthRows = (st.months || []).map(function (m) {
        return {
          monthKey: m.key,
          label: m.label,
          shortLabel: m.shortLabel,
          salary: m.salary,
          sheetId: m.sheetId
        };
      });
      writeSheetObjects_(
        ss.getSheetByName(SHEET_NAMES.MONTHS),
        ['monthKey', 'label', 'shortLabel', 'salary', 'sheetId'],
        monthRows
      );

      var budgetRows = [];
      var bMap = st.budgetsByMonth || {};
      Object.keys(bMap).forEach(function (mk) {
        (bMap[mk] || []).forEach(function (b) {
          budgetRows.push({
            monthKey: mk,
            category: b.category,
            label: b.label,
            allocated: b.allocated,
            color: b.color,
            group: b.group
          });
        });
      });
      writeSheetObjects_(
        ss.getSheetByName(SHEET_NAMES.BUDGETS),
        ['monthKey', 'category', 'label', 'allocated', 'color', 'group'],
        budgetRows
      );

      writeSheetObjects_(
        ss.getSheetByName(SHEET_NAMES.STATIC_COMMITMENTS),
        ['id', 'title', 'category', 'amount', 'completedMonths'],
        st.staticCommitments || []
      );

      writeSheetObjects_(
        ss.getSheetByName(SHEET_NAMES.BORROW_LEND),
        ['id', 'monthKey', 'direction', 'personName', 'amount', 'date', 'note', 'settled', 'settledDate'],
        st.borrowLend || []
      );

      writeSheetObjects_(
        ss.getSheetByName(SHEET_NAMES.TRANSACTIONS),
        ['id', 'monthKey', 'date', 'title', 'subtitle', 'category', 'amount', 'paymentMethod', 'type', 'staticCommitmentId'],
        st.transactions || []
      );

      writeSheetObjects_(
        ss.getSheetByName(SHEET_NAMES.LOANS),
        ['id', 'name', 'lender', 'category', 'mandateCode', 'monthlyEmi', 'dueDay', 'principalTotal', 'principalRemaining', 'interestRate', 'tenureMonths', 'paidMonths', 'channel', 'accentColor', 'clearedMonths'],
        st.loans || []
      );

      writeSheetObjects_(
        ss.getSheetByName(SHEET_NAMES.GOALS),
        ['id', 'name', 'kind', 'category', 'targetAmount', 'currentAmount', 'monthlyContribution', 'institution', 'expectedReturnPct', 'nextDueDate'],
        st.goals || []
      );

      writeSheetObjects_(
        ss.getSheetByName(SHEET_NAMES.META),
        ['key', 'value'],
        [
          { key: 'activeMonthKey', value: st.activeMonthKey || '' },
          { key: 'lastSyncedAt', value: new Date().toISOString() }
        ]
      );

      return jsonResponse_({
        ok: true,
        spreadsheetName: ss.getName(),
        syncedAt: new Date().toISOString()
      });
    }

    return jsonResponse_({ ok: false, error: 'Unsupported action' });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err.toString() });
  } finally {
    lock.releaseLock();
  }
}`;

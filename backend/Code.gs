/**
 * OSS lead inbox. Lives inside a Google Sheet (Extensions > Apps Script).
 * Run setup() once, then deploy as a web app. Full steps: SETUP.md
 */
const SHEET = 'Leads';
const STATUS = ['New', 'Contacted', 'Quoted', 'Won', 'Lost'];
const COLUMNS = [
  ['Received', ''], ['Status', ''], ['Assigned to', ''], ['Follow up on', ''], ['Notes', ''],
  ['Type', 'type'], ['Name', 'name'], ['Phone', 'phone'], ['Email', 'email'], ['Company', 'company'], ['City', 'city'],
  ['Needs', 'needs'], ['Size', 'size'], ['When', 'when'], ['Message', 'message'],
  ['Colours tried', 'colours'], ['Paint estimate', 'estimate'],
  ['Cart', 'cart'], ['Cart total', 'cartTotal'], ['Consent', 'consent'], ['Source', 'source'], ['Lead ID', 'id'],
];

function setup() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = book.getSheetByName(SHEET) || book.insertSheet(SHEET, 0);
  const head = sheet.getRange(1, 1, 1, COLUMNS.length);
  head.setValues([COLUMNS.map(c => c[0])]).setFontWeight('bold').setBackground('#12201F').setFontColor('#FFFFFF');
  sheet.setFrozenRows(1);
  const rows = sheet.getMaxRows() - 1;
  sheet.getRange(2, 1, rows, 1).setNumberFormat('yyyy-mm-dd hh:mm');
  sheet.getRange(2, 4, rows, 1).setNumberFormat('yyyy-mm-dd');
  const rule = SpreadsheetApp.newDataValidation().requireValueInList(STATUS, true).build();
  sheet.getRange(2, 2, rows, 1).setDataValidation(rule);
  if (!sheet.getFilter()) sheet.getRange(1, 1, sheet.getMaxRows(), COLUMNS.length).createFilter();
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const d = JSON.parse(e.postData.contents);
    // Bots fill the hidden field. Answer ok so they do not try again.
    if (d.website) return reply({ ok: true });
    if (!/^OSS-[A-Z0-9]{7}$/.test(d.id || '')) return reply({ ok: false, error: 'invalid' });
    if (d.update === true) {
      lock.waitLock(15000);
      return reply(updateCart(d));
    }
    if (!['B2C', 'B2B', 'D2C'].includes(d.type)) return reply({ ok: false, error: 'invalid' });
    if (!d.name || String(d.phone || '').replace(/\D/g, '').length < 7 || d.consent !== true) return reply({ ok: false, error: 'incomplete' });

    lock.waitLock(15000);
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET);
    if (!sheet) return reply({ ok: false, error: 'run setup' });

    const last = lastLeadRow(sheet);
    if (last > 1) {
      const ids = sheet.getRange(2, COLUMNS.length, last - 1, 1).getValues();
      if (ids.some(r => r[0] === d.id)) return reply({ ok: true, duplicate: true });
    }
    const row = COLUMNS.map(([title, key]) => {
      if (title === 'Received') return new Date();
      if (title === 'Status') return 'New';
      if (title === 'Consent') return 'Yes';
      return key ? text(d[key], key === 'cart' ? 5000 : 1000) : '';
    });
    if (last + 1 > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), 200);
    sheet.getRange(last + 1, 1, 1, COLUMNS.length).setValues([row]);
    SpreadsheetApp.flush();
    return reply({ ok: true });
  } catch (err) {
    console.error(err);
    return reply({ ok: false, error: 'server' });
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

// A visitor changed a cart they already sent. Only the two cart cells are touched.
function updateCart(d) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET);
  const last = sheet ? lastLeadRow(sheet) : 1;
  if (last < 2) return { ok: false, error: 'unknown' };
  const ids = sheet.getRange(2, COLUMNS.length, last - 1, 1).getValues();
  const at = ids.findIndex(r => r[0] === d.id);
  if (at < 0) return { ok: false, error: 'unknown' };
  const col = COLUMNS.findIndex(c => c[1] === 'cart') + 1;
  sheet.getRange(at + 2, col, 1, 2).setValues([[text(d.cart, 5000), text(d.cartTotal)]]);
  SpreadsheetApp.flush();
  return { ok: true };
}

// Counts real leads only, so a status picked on an empty row does not push new leads down.
function lastLeadRow(sheet) {
  const ids = sheet.getRange(1, COLUMNS.length, sheet.getMaxRows(), 1).getValues();
  for (let i = ids.length - 1; i >= 0; i--) if (ids[i][0] !== '') return i + 1;
  return 1;
}

// A leading apostrophe keeps "+44..." and "=..." as plain text instead of a formula.
function text(v, max) {
  const s = String(v == null ? '' : v).slice(0, max || 1000);
  return /^[=+\-@\t\r']/.test(s) ? "'" + s : s;
}

function doGet() { return reply({ ok: true, service: 'OSS leads' }); }

function reply(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

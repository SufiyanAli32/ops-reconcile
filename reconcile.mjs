/**
 * OpsReconcile: offline exact comparison of two CSV ledgers.
 * Independently implemented. No dependencies, network calls or persistent data.
 */
export const LIMITS = Object.freeze({bytes: 16 * 1024 * 1024, rows: 100_001, columns: 64, field: 16_384, reference: 256, integerDigits: 18});
const required = ['reference', 'currency', 'amount'];
const currencyPattern = /^[A-Z]{3}$/u;
const moneyPattern = /^(-?)([0-9]{1,18})(?:\.([0-9]{1,2}))?$/u;
const fail = (name, message) => new Error(name + ': ' + message);

/** RFC 4180-style parsing: LF or CRLF, doubled quotes, quoted delimiters.
 * Empty input returns []; an optional UTF-8 BOM is removed. No unquoted
 * embedded quotes, stray characters after closing quotes, or lone CRs.
 */
export function parseCSV(input) {
  if (typeof input !== 'string') throw fail('CSV', 'input must be a string');
  if (input.length > LIMITS.bytes || utf8ByteLength(input) > LIMITS.bytes) throw fail('CSV', 'input exceeds byte limit');
  const s = input.replace(/^\uFEFF/u, '');
  if (s.includes('\u0000')) throw fail('CSV','NUL is not allowed');
  if (s === '') return [];
  const rows = [];
  let row = [], field = '', state = 'start', trailingRecordSeparator = false;
  function append(ch) {
    field += ch;
    if (field.length > LIMITS.field) throw fail('CSV', 'field too long at record ' + (rows.length + 1));
  }
  function finishField() {
    if (row.length >= LIMITS.columns) throw fail('CSV', 'too many columns at record ' + (rows.length + 1));
    row.push(field); field = ''; state = 'start';
  }
  function finishRecord() {
    finishField();
    if (rows.length >= LIMITS.rows) throw fail('CSV', 'too many records');
    rows.push(row); row = [];
  }
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]; trailingRecordSeparator = false;
    if (state === 'quoted') {
      if (ch === '"') {
        if (s[i + 1] === '"') { append('"'); i++; }
        else state = 'closed';
      } else append(ch);
      continue;
    }
    if (ch === '\r') {
      if (s[i + 1] !== '\n') throw fail('CSV', 'lone carriage return at record ' + (rows.length + 1));
      i++;
      finishRecord(); trailingRecordSeparator = true; continue;
    }
    if (ch === '\n') { finishRecord(); trailingRecordSeparator = true; continue; }
    if (ch === ',') { finishField(); continue; }
    if (state === 'closed') throw fail('CSV', 'unexpected character after closing quote at record ' + (rows.length + 1));
    if (ch === '"') {
      if (state !== 'start') throw fail('CSV', 'quote inside unquoted field at record ' + (rows.length + 1));
      state = 'quoted';
    } else { append(ch); state = 'unquoted'; }
  }
  if (state === 'quoted') throw fail('CSV', 'unterminated quote at record ' + (rows.length + 1));
  if (!trailingRecordSeparator) finishRecord();
  return rows;
}
// Works in node and conforming modern browsers, including surrogate replacement behavior.
function utf8ByteLength(s) { return new TextEncoder().encode(s).byteLength; }

function parseMoney(s) {
  const m = moneyPattern.exec(s);
  if (!m) return null;
  const amount = BigInt(m[2]) * 100n + BigInt((m[3] ?? '').padEnd(2, '0'));
  return m[1] === '-' ? -amount : amount;
}
function formatMoney(n) {
  const sign = n < 0n ? '-' : '';
  const v = n < 0n ? -n : n;
  return sign + (v / 100n).toString() + '.' + (v % 100n).toString().padStart(2,'0');
}
function readLedger(input, name) {
  let parsed;
  try { parsed = parseCSV(input); }
  catch(e) { throw fail(name, e.message); }
  const [header, ...data] = parsed;
  if (!header || header.length !== required.length || !required.every(key => header.includes(key))) {
    throw fail(name, 'header must contain reference,currency,amount exactly once (any order)');
  }
  const [ri, ci, ai] = required.map(key => header.indexOf(key));
  const result = [];
  for (let i = 0; i < data.length; i++) {
    const record = data[i], row = i + 2;
    if (record.length !== header.length) throw fail(name, 'wrong column count at record ' + row);
    const reference = record[ri], currency = record[ci], amount = parseMoney(record[ai]);
    if (reference.length === 0 || reference.length > LIMITS.reference || reference.trim() !== reference || /[\u0000-\u001f\u007f]/u.test(reference)) {
      throw fail(name, 'invalid reference at record ' + row);
    }
    if (!currencyPattern.test(currency)) throw fail(name, 'currency must be three uppercase ASCII letters at record ' + row);
    if (amount === null) throw fail(name, 'invalid amount (signed decimal, at most two fractional digits) at record ' + row);
    result.push({reference,currency,amount});
  }
  return result;
}

/** Compare strict exact reference+currency groups. Duplicates on either side
 * produce one ambiguous group, never a sum or arbitrary first match.
 * Missing values remain null in rows; their absent side is zero in totals.
 * All duplicate groups are excluded from monetary totals and flagged by currency.
 */
export function reconcile(expectedText, actualText) {
  const expected = readLedger(expectedText, 'expected'), actual = readLedger(actualText, 'actual');
  const groups = new Map();
  function add(entries, side) {
    for (const item of entries) {
      const key = JSON.stringify([item.reference,item.currency]);
      let g = groups.get(key);
      if (!g) { g = {reference:item.reference,currency:item.currency,expected:[],actual:[]}; groups.set(key,g); }
      g[side].push(item.amount);
    }
  }
  add(expected,'expected'); add(actual,'actual');
  const summary = {matched:0,mismatch:0,missingActual:0,missingExpected:0,ambiguous:0,total:groups.size};
  const rows = [], currencies = new Map();
  for (const g of groups.values()) {
    const {reference,currency} = g, expectedCount = g.expected.length, actualCount = g.actual.length;
    let total = currencies.get(currency);
    if (!total) { total = {expected:0n,actual:0n,unresolvedGroups:0}; currencies.set(currency,total); }
    if (expectedCount > 1 || actualCount > 1) {
      summary.ambiguous++; total.unresolvedGroups++;
      rows.push({reference,currency,status:'ambiguous',expected:null,actual:null,difference:null,expectedCount,actualCount});
      continue;
    }
    const e = g.expected[0] ?? 0n, a = g.actual[0] ?? 0n;
    const [status, count] = expectedCount === 0 ? ['missing_expected','missingExpected'] : actualCount === 0 ? ['missing_actual','missingActual'] : e === a ? ['matched','matched'] : ['mismatch','mismatch'];
    summary[count]++;
    total.expected += e; total.actual += a;
    rows.push({reference,currency,status,expected:expectedCount ? formatMoney(e) : null,actual:actualCount ? formatMoney(a) : null,difference:formatMoney(a-e),expectedCount,actualCount});
  }
  const totals = Array.from(currencies, ([currency,t]) => ({currency,expected:formatMoney(t.expected),actual:formatMoney(t.actual),difference:formatMoney(t.actual-t.expected),unresolvedGroups:t.unresolvedGroups})).sort((a,b)=>a.currency.localeCompare(b.currency));
  return {rows,summary,totals};
}

function quoteCSV(value, numeric = false) {
  let s = value == null ? '' : String(value);
  // Neutralize spreadsheet formulas in untrusted text. Quoting alone is not enough.
  // Numeric columns generated by reconcile are safe signed decimal strings.
  if (!(numeric && /^-?\d+(?:\.\d+)?$/u.test(s)) && /^(?:[\s\uFEFF]*[=+@-]|[\t\r\n])/u.test(s)) s = "'" + s;
  return '"' + s.replace(/"/gu,'""') + '"';
}
/** CSV row report, with explicit absence and ambiguity, formula-neutralized text. */
export function reportCSV(result) {
  const fields = ['reference','currency','status','expected','actual','difference','expectedCount','actualCount'];
  return [fields.join(','), ...result.rows.map(row => fields.map((field,i) => quoteCSV(row[field],i>=3)).join(','))].join('\r\n') + '\r\n';
}

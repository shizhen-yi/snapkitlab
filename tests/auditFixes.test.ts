import assert from 'node:assert/strict';
import test from 'node:test';
import * as XLSX from 'xlsx';
import {
  detectUnsafeIntegers,
  stringifyUnsafeIntegers,
} from '../src/utils/bigIntGuard.ts';
import {
  EXCEL_MAX_CELL_CHARS,
  buildCsvContent,
  buildMultiSheetXlsxArrayBuffer,
  buildXlsxArrayBuffer,
  detectDelimitedSeparator,
  detectEnvelopeArrayFields,
  formatExcelDateValue,
  jsonToTableData,
  parseDelimitedTextToWorkbook,
  parseWorkbookArrayBuffer,
  recordsToTablePreview,
} from '../src/utils/excelJson.ts';

test('1. GBK / GB18030 Chinese CSV uploaded from Windows Excel / WPS parses without mojibake', () => {
  // Real GBK bytes for: "姓名,城市\r\n张三,上海\r\n"
  // 姓名 = D0 D5 C3 FB, 城市 = B3 C7 CA D0, 张三 = D5 C5 C8 FD, 上海 = C9 CF BA A3
  const gbkBytes = new Uint8Array([
    0xd0, 0xd5, 0xc3, 0xfb, 0x2c, 0xb3, 0xc7, 0xca, 0xd0, 0x0d, 0x0a,
    0xd5, 0xc5, 0xc8, 0xfd, 0x2c, 0xc9, 0xcf, 0xba, 0xa3, 0x0d, 0x0a,
  ]);

  const parsed = parseWorkbookArrayBuffer(gbkBytes, 'alipay-export.csv');
  assert.equal(parsed.sheets.length, 1);
  assert.deepEqual(parsed.sheets[0].columns, ['姓名', '城市']);
  assert.deepEqual(parsed.sheets[0].rows, [{ 姓名: '张三', 城市: '上海' }]);
});

test('2. Excel .xlsx export safely truncates >32,767 char cells while .csv keeps full untruncated text', () => {
  const hugeText = 'A'.repeat(40_000);
  const { preview, error } = jsonToTableData(
    JSON.stringify([{ id: '1', content: hugeText }]),
    true
  );
  assert.equal(error, null);

  // XLSX must not throw or corrupt and must stay <= 32,767 chars
  const xlsxBuf = buildXlsxArrayBuffer(preview);
  const reparsed = parseWorkbookArrayBuffer(xlsxBuf, 'huge.xlsx');
  const xlsxVal = String(reparsed.sheets[0].rows[0].content);
  assert.ok(xlsxVal.length <= EXCEL_MAX_CELL_CHARS);
  assert.ok(xlsxVal.endsWith('...[truncated]'));

  // CSV must preserve full 40,000-char text
  const csv = buildCsvContent(preview);
  assert.ok(csv.includes(hugeText));
});

test('3. Detects nested API envelope array fields ({ code, data: [...] } and { result: { items: [...] } })', () => {
  const apiJson = JSON.stringify({
    code: 200,
    msg: 'ok',
    data: [
      { id: 1, name: 'Alice' },
      { id: 2, name: 'Bob' },
    ],
    meta: {
      logs: [{ step: 1 }],
    },
  });

  const fields = detectEnvelopeArrayFields(apiJson);
  assert.equal(fields.length, 2);
  assert.equal(fields[0].path, 'data');
  assert.equal(fields[0].count, 2);
  assert.equal(fields[1].path, 'meta.logs');
  assert.equal(fields[1].count, 1);

  // Bare arrays return [] (already tabular)
  assert.deepEqual(detectEnvelopeArrayFields('[{"a":1}]'), []);
});

test('4. Detects and safely quotes >15-digit Snowflake/BigInt IDs without touching strings or floats', () => {
  const raw = `{
    "orderId": 1872349182734918273,
    "negBig": -9007199254740993,
    "safeInt": 9007199254740991,
    "floatVal": 3.14159265358979323846,
    "alreadyStr": "1872349182734918273",
    "note": "raw number 1872349182734918273 inside string"
  }`;

  const detected = detectUnsafeIntegers(raw);
  assert.deepEqual(detected, ['1872349182734918273', '-9007199254740993']);

  const { output, count } = stringifyUnsafeIntegers(raw);
  assert.equal(count, 2);

  const parsed = JSON.parse(output) as Record<string, unknown>;
  assert.equal(parsed.orderId, '1872349182734918273');
  assert.equal(parsed.negBig, '-9007199254740993');
  assert.equal(parsed.safeInt, 9007199254740991);
  assert.equal(typeof parsed.floatVal, 'number');
  assert.equal(parsed.alreadyStr, '1872349182734918273');
  assert.equal(parsed.note, 'raw number 1872349182734918273 inside string');
});

test('5. Excel Date cells format in local calendar time without UTC+8 day-shift or millisecond jitter', () => {
  // Local midnight 2026-12-14 -> must stay "2026-12-14" (never shifted to "2026-12-13T16:00:00.000Z")
  assert.equal(formatExcelDateValue(new Date(2026, 11, 14, 0, 0, 0, 0)), '2026-12-14');
  // SheetJS 43-second/millisecond jitter just before midnight rounds cleanly to next day midnight
  assert.equal(formatExcelDateValue(new Date(2026, 11, 13, 23, 59, 59, 900)), '2026-12-14');
  // Explicit timestamp keeps HH:mm:ss
  assert.equal(formatExcelDateValue(new Date(2026, 11, 14, 9, 30, 15, 0)), '2026-12-14 09:30:15');

  // Round-trip through a real SheetJS .xlsx workbook containing a Date cell
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([
    ['event', 'date'],
    ['Launch', new Date(2026, 11, 14, 0, 0, 0)],
  ]);
  XLSX.utils.book_append_sheet(wb, ws, 'Dates');
  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;

  const parsed = parseWorkbookArrayBuffer(buf, 'dates.xlsx');
  assert.equal(parsed.sheets[0].rows[0].date, '2026-12-14');
});

test('6. Direct Paste CSV / TSV auto-detects Tab (Excel/WPS), European semicolon (;), and standard comma (,)', () => {
  // Tab-separated paste from Excel / WPS
  const tsv = 'id\tname\tcity\n1\tAlice\tTokyo\n2\tBob\tBerlin';
  assert.equal(detectDelimitedSeparator(tsv), '\t');
  const tsvParsed = parseDelimitedTextToWorkbook(tsv, 'auto', 'pasted.tsv');
  assert.deepEqual(tsvParsed.sheets[0].columns, ['id', 'name', 'city']);
  assert.deepEqual(tsvParsed.sheets[0].rows, [
    { id: 1, name: 'Alice', city: 'Tokyo' },
    { id: 2, name: 'Bob', city: 'Berlin' },
  ]);

  // European semicolon CSV (e.g. German/French Excel export with decimal commas inside quotes)
  const euCsv = 'id;product;price\n1;Widget;"12,50"\n2;Gadget;"99,00"';
  assert.equal(detectDelimitedSeparator(euCsv), ';');
  const euParsed = parseDelimitedTextToWorkbook(euCsv, 'auto', 'eu.csv');
  assert.deepEqual(euParsed.sheets[0].columns, ['id', 'product', 'price']);
  assert.equal(euParsed.sheets[0].rows[0].product, 'Widget');
  assert.equal(euParsed.sheets[0].rows[0].price, '12,50');

  // Uploaded European semicolon .csv file bytes also parse cleanly
  const euBytes = new TextEncoder().encode(euCsv);
  const euFileParsed = parseWorkbookArrayBuffer(euBytes, 'berlin-export.csv');
  assert.deepEqual(euFileParsed.sheets[0].columns, ['id', 'product', 'price']);
  assert.equal(euFileParsed.sheets[0].rows.length, 2);
});

test('7. buildCsvContent supports optional semicolon (;) delimiter export', () => {
  const preview = recordsToTablePreview([{ id: 1, label: 'A;B', city: 'Munich' }], true);
  const csv = buildCsvContent(preview, ';');
  assert.ok(csv.includes('id;label;city'));
  assert.ok(csv.includes('1;"A;B";Munich'));
});

test('8. Multi-Sheet .xlsx export sanitizes long/invalid sheet names and preserves all sheets on round-trip', () => {
  const usersPreview = recordsToTablePreview(
    [
      { id: 1, name: 'Alice' },
      { id: 2, name: 'Bob' },
    ],
    true
  );
  const ordersPreview = recordsToTablePreview(
    [{ orderId: 'ORD-1', total: 49.9 }],
    true
  );

  const buf = buildMultiSheetXlsxArrayBuffer([
    { name: 'api.response/users:list*with[invalid]?chars_exceeding_31_limit', preview: usersPreview },
    { name: 'orders', preview: ordersPreview },
    { name: 'orders', preview: ordersPreview }, // duplicate name test
  ]);

  const reparsed = parseWorkbookArrayBuffer(buf, 'multi.xlsx');
  assert.equal(reparsed.sheets.length, 3);
  assert.ok(reparsed.sheets[0].name.length <= 31);
  assert.equal(reparsed.sheets[0].rows.length, 2);
  assert.equal(reparsed.sheets[1].name, 'orders');
  assert.equal(reparsed.sheets[2].name, 'orders_2');
  assert.equal(reparsed.sheets[2].rows[0].orderId, 'ORD-1');
});

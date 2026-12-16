import assert from 'node:assert/strict';
import test from 'node:test';
import {
  parseDelimitedTextToWorkbook,
  parseWorkbookArrayBuffer,
} from '../src/utils/excelJson.ts';
import {
  SAMPLE_DIFF_A_CSV,
  SAMPLE_DIFF_B_CSV,
  buildDiffAuditWorkbookBuffer,
  buildDiffChangesCsv,
  cleanDirtyString,
  diffTables,
  suggestKeyColumns,
  tryCanonicalNumericString,
  type SimpleTableInput,
} from '../src/utils/tableDiff.ts';

function csvToTable(csv: string): SimpleTableInput {
  const wb = parseDelimitedTextToWorkbook(csv, 'auto', 'test.csv');
  const sh = wb.sheets[0];
  return sh ? { columns: sh.columns, rows: sh.rows } : { columns: [], rows: [] };
}

test('1. Realistic ERP vs Warehouse demo pair catches modified, missing, added, duplicates, CHAR(160), and leading-zero matches', () => {
  const tableA = csvToTable(SAMPLE_DIFF_A_CSV);
  const tableB = csvToTable(SAMPLE_DIFF_B_CSV);

  const suggested = suggestKeyColumns(tableA, tableB);
  assert.deepEqual(suggested, ['order_id']);

  // With dirty-data cleanup ON: ORD-1003 ("00482" vs 482, "Acme Corp\u00A0 " vs "Acme Corp", 12.50 vs "12,50") is UNCHANGED
  const cleanRes = diffTables(tableA, tableB, {
    keyColumns: suggested,
    trimWhitespace: true,
    normalizeNumericStrings: true,
    ignoreCase: false,
    ignoreEmptyVsNull: true,
  });

  assert.equal(cleanRes.summary.totalRowsA, 5);
  assert.equal(cleanRes.summary.totalRowsB, 6);
  assert.equal(cleanRes.summary.modifiedCount, 1); // ORD-1002
  assert.equal(cleanRes.summary.onlyInACount, 1); // ORD-1004
  assert.equal(cleanRes.summary.onlyInBCount, 2); // ORD-1005 duplicate 2nd row + ORD-1006
  assert.equal(cleanRes.summary.unchangedCount, 3); // ORD-1001, ORD-1003, ORD-1005 (1st pair)
  assert.equal(cleanRes.summary.duplicateKeysBCount, 1);
  assert.ok(cleanRes.summary.dirtyCellsCleaned >= 1);
  assert.ok(cleanRes.summary.normalizedNumericMatches >= 2);
  assert.deepEqual(cleanRes.summary.addedColumns, ['warehouse_bin']);

  // With dirty-data cleanup OFF: ORD-1003 immediately surfaces as MODIFIED (sku, customer, unit_price)
  const strictRes = diffTables(tableA, tableB, {
    keyColumns: suggested,
    trimWhitespace: false,
    normalizeNumericStrings: false,
    ignoreCase: false,
    ignoreEmptyVsNull: false,
  });
  const ord1003 = strictRes.rows.find((r) => r.keyDisplay === 'ORD-1003');
  assert.ok(ord1003);
  assert.equal(ord1003.status, 'modified');
  assert.equal(ord1003.changedCells.length, 3);
});

test('2. cleanDirtyString strips CHAR(160) NBSP, zero-width space, BOM, and outer padding', () => {
  const dirty = cleanDirtyString('\uFEFF Acme\u00A0Corp\u200B  ');
  assert.equal(dirty.wasDirty, true);
  assert.equal(dirty.cleaned, 'Acme Corp');

  const clean = cleanDirtyString('Acme Corp');
  assert.equal(clean.wasDirty, false);
  assert.equal(clean.cleaned, 'Acme Corp');
});

test('3. Composite key reconciliation matches multi-column keys out of order without dropping duplicates', () => {
  const tableA: SimpleTableInput = {
    columns: ['store', 'invoice', 'amount'],
    rows: [
      { store: 'NYC', invoice: 'INV-1', amount: 100 },
      { store: 'LAX', invoice: 'INV-1', amount: 250 },
      { store: 'NYC', invoice: 'INV-2', amount: 300 },
    ],
  };
  const tableB: SimpleTableInput = {
    columns: ['store', 'invoice', 'amount'],
    rows: [
      { store: 'LAX', invoice: 'INV-1', amount: 275 },
      { store: 'NYC', invoice: 'INV-1', amount: 100 },
      { store: 'SFO', invoice: 'INV-9', amount: 50 },
    ],
  };

  const res = diffTables(tableA, tableB, { keyColumns: ['store', 'invoice'] });
  assert.equal(res.summary.unchangedCount, 1); // NYC | INV-1
  assert.equal(res.summary.modifiedCount, 1); // LAX | INV-1 (250 -> 275)
  assert.equal(res.summary.onlyInACount, 1); // NYC | INV-2
  assert.equal(res.summary.onlyInBCount, 1); // SFO | INV-9
  assert.equal(res.rows[1].keyDisplay, 'LAX | INV-1');
  assert.equal(res.rows[1].changedCells[0].displayA, '250');
  assert.equal(res.rows[1].changedCells[0].displayB, '275');
});

test('4. Row-by-Row index mode (keyColumns: []) handles unequal row counts cleanly', () => {
  const tableA: SimpleTableInput = {
    columns: ['item', 'qty'],
    rows: [
      { item: 'Apple', qty: 10 },
      { item: 'Banana', qty: 20 },
    ],
  };
  const tableB: SimpleTableInput = {
    columns: ['item', 'qty'],
    rows: [
      { item: 'Apple', qty: 10 },
      { item: 'Banana', qty: 25 },
      { item: 'Cherry', qty: 5 },
    ],
  };

  const res = diffTables(tableA, tableB, { keyColumns: [] });
  assert.equal(res.summary.unchangedCount, 1);
  assert.equal(res.summary.modifiedCount, 1);
  assert.equal(res.summary.onlyInBCount, 1);
  assert.equal(res.rows[2].keyDisplay, 'Row #3');
});

test('5. Numeric normalization preserves 19-digit Snowflake IDs without IEEE-754 precision collision', () => {
  assert.equal(tryCanonicalNumericString('00482'), '482');
  assert.equal(tryCanonicalNumericString('1,250.00'), '1250');
  assert.equal(tryCanonicalNumericString('12,50'), '12.5');
  assert.equal(
    tryCanonicalNumericString('0001234567890123456789'),
    '1234567890123456789'
  );

  // Two distinct 19-digit IDs that would collide under JS Number() MUST remain distinct!
  const tableA: SimpleTableInput = {
    columns: ['id', 'snowflake'],
    rows: [{ id: '1', snowflake: '1234567890123456789' }],
  };
  const tableB: SimpleTableInput = {
    columns: ['id', 'snowflake'],
    rows: [{ id: '1', snowflake: '1234567890123456788' }],
  };
  const res = diffTables(tableA, tableB, {
    keyColumns: ['id'],
    normalizeNumericStrings: true,
  });
  assert.equal(res.summary.modifiedCount, 1);
  assert.equal(res.rows[0].changedCells[0].column, 'snowflake');
});

test('6. Prototype-pollution column names (__proto__, constructor, toString) work safely', () => {
  const mkRow = (p: string, t: string) => {
    const obj: Record<string, unknown> = {};
    Object.defineProperty(obj, 'id', { value: 'k1', enumerable: true });
    Object.defineProperty(obj, '__proto__', { value: p, enumerable: true });
    Object.defineProperty(obj, 'toString', { value: t, enumerable: true });
    return obj;
  };
  const tableA: SimpleTableInput = {
    columns: ['id', '__proto__', 'toString'],
    rows: [mkRow('v1', 'same')],
  };
  const tableB: SimpleTableInput = {
    columns: ['id', '__proto__', 'toString'],
    rows: [mkRow('v2', 'same')],
  };

  const res = diffTables(tableA, tableB, { keyColumns: ['id'] });
  assert.equal(res.summary.modifiedCount, 1);
  assert.equal(res.rows[0].changedCells.length, 1);
  assert.equal(res.rows[0].changedCells[0].column, '__proto__');
  // Export should not crash either
  const buf = buildDiffAuditWorkbookBuffer(res);
  assert.ok(buf.byteLength > 0);
});

test('7. 4-Sheet Audit .xlsx round-trips cleanly and unified Changes CSV starts with UTF-8 BOM', () => {
  const tableA = csvToTable(SAMPLE_DIFF_A_CSV);
  const tableB = csvToTable(SAMPLE_DIFF_B_CSV);
  const res = diffTables(tableA, tableB, { keyColumns: ['order_id'] });

  const xlsxBuf = buildDiffAuditWorkbookBuffer(res, 'erp.csv', 'warehouse.csv');
  const parsed = parseWorkbookArrayBuffer(xlsxBuf, 'audit.xlsx');
  assert.deepEqual(
    parsed.sheets.map((s) => s.name),
    ['Summary', 'Changes', 'Only_in_A', 'Only_in_B']
  );
  // Changes sheet has 2 modified cells for ORD-1002 (unit_price + status)
  assert.equal(parsed.sheets[1].rows.length, 2);
  assert.equal(parsed.sheets[2].rows.length, 1); // ORD-1004
  assert.equal(parsed.sheets[3].rows.length, 2); // ORD-1005 dup + ORD-1006

  const csv = buildDiffChangesCsv(res);
  assert.equal(csv.charCodeAt(0), 0xfeff); // UTF-8 BOM
  assert.ok(csv.includes('modified_cell'));
  assert.ok(csv.includes('only_in_a'));
  assert.ok(csv.includes('only_in_b'));
});

test('8. 2,000-row reconciliation stress test runs quickly with exact diff counts', () => {
  const rowsA: Record<string, unknown>[] = [];
  const rowsB: Record<string, unknown>[] = [];

  for (let i = 1; i <= 2000; i++) {
    rowsA.push({ id: `ID-${i}`, sku: `00${i}`, amount: i * 10 });
    if (i <= 1950) {
      // Modify 100 rows, leave 1850 unchanged (with leading-zero stripped on sku)
      rowsB.push({
        id: `ID-${i}`,
        sku: i,
        amount: i <= 100 ? i * 10 + 1 : i * 10,
      });
    }
  }
  for (let i = 2001; i <= 2030; i++) {
    rowsB.push({ id: `ID-${i}`, sku: i, amount: i * 10 });
  }

  const start = Date.now();
  const res = diffTables(
    { columns: ['id', 'sku', 'amount'], rows: rowsA },
    { columns: ['id', 'sku', 'amount'], rows: rowsB },
    { keyColumns: ['id'], normalizeNumericStrings: true }
  );
  const elapsedMs = Date.now() - start;

  assert.equal(res.summary.modifiedCount, 100);
  assert.equal(res.summary.unchangedCount, 1850);
  assert.equal(res.summary.onlyInACount, 50);
  assert.equal(res.summary.onlyInBCount, 30);
  assert.ok(elapsedMs < 1500, `Expected < 1500ms, took ${elapsedMs}ms`);
});

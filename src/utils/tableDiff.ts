import type { TablePreviewData } from '../types/index.ts';
import {
  buildCsvContent,
  buildMultiSheetXlsxArrayBuffer,
  exportMultiSheetXlsx,
} from './excelJson.ts';
import { downloadTextFile, sanitizeBaseFilename } from './fileHelpers.ts';

export interface TableDiffOptions {
  /** Empty array = compare row-by-row by index. 1+ columns = match by single or composite key. */
  keyColumns: string[];
  /** Trim leading/trailing whitespace and strip invisible Excel CHAR(160) NBSP / zero-width chars. */
  trimWhitespace: boolean;
  /** Case-insensitive text comparison. */
  ignoreCase: boolean;
  /** Treat "00482" == 482, "1,250.00" == 1250, and "12,50" == 12.5 as equivalent values. */
  normalizeNumericStrings: boolean;
  /** Treat null, undefined, and empty string "" as equal. */
  ignoreEmptyVsNull: boolean;
  /** Also diff columns that only exist in Table A or Table B (e.g. an added `refund` column). */
  includeAddedRemovedColumns?: boolean;
}

export const DEFAULT_TABLE_DIFF_OPTIONS: TableDiffOptions = {
  keyColumns: [],
  trimWhitespace: true,
  ignoreCase: false,
  normalizeNumericStrings: true,
  ignoreEmptyVsNull: true,
  includeAddedRemovedColumns: false,
};

export interface CellDiffDetail {
  column: string;
  valueA: unknown;
  valueB: unknown;
  displayA: string;
  displayB: string;
}

export type DiffRowStatus = 'unchanged' | 'modified' | 'only_in_a' | 'only_in_b';

export interface DiffRowResult {
  id: string;
  keyDisplay: string;
  status: DiffRowStatus;
  rowIndexA: number | null; // 1-based data row index
  rowIndexB: number | null; // 1-based data row index
  duplicateInA: boolean;
  duplicateInB: boolean;
  rowA: Record<string, unknown> | null;
  rowB: Record<string, unknown> | null;
  changedCells: CellDiffDetail[];
}

export interface TableDiffSummary {
  totalRowsA: number;
  totalRowsB: number;
  unchangedCount: number;
  modifiedCount: number;
  onlyInACount: number;
  onlyInBCount: number;
  changedCellCount: number;
  duplicateKeysACount: number;
  duplicateKeysBCount: number;
  dirtyCellsCleaned: number;
  normalizedNumericMatches: number;
  sharedColumns: string[];
  addedColumns: string[];
  removedColumns: string[];
  allColumns: string[];
  usedKeyColumns: string[];
  extraColumnValueCount: number;
  emptyKeyRowCount: number;
}

export interface TableDiffResult {
  summary: TableDiffSummary;
  rows: DiffRowResult[];
}

export interface SimpleTableInput {
  columns: string[];
  rows: Record<string, unknown>[];
}

// Excel CHAR(160) non-breaking space vs zero-width invisible characters (ZWSP, ZWNJ, ZWJ, BOM)
const NBSP_REGEX = /\u00A0/g;
const ZERO_WIDTH_REGEX = /[\u200B-\u200D\uFEFF]/g;

export const SAMPLE_DIFF_A_CSV = [
  'order_id,sku,customer,qty,unit_price,status',
  'ORD-1001,SKU-A01,Northwind Retail,5,129.00,Paid',
  'ORD-1002,SKU-B14,BluePeak Supply,2,249.00,Pending',
  `ORD-1003,00482,"Acme Corp\u00A0 ",10,12.50,Paid`,
  'ORD-1004,SKU-C09,Harbor Logistics,1,899.00,Cancelled',
  'ORD-1005,SKU-D22,Summit Tech,2,75.00,Paid',
].join('\n');

export const SAMPLE_DIFF_B_CSV = [
  'order_id,sku,customer,qty,unit_price,status,warehouse_bin',
  'ORD-1001,SKU-A01,Northwind Retail,5,129,Paid,A-04',
  'ORD-1002,SKU-B14,BluePeak Supply,2,269.00,Shipped,B-12',
  'ORD-1003,482,Acme Corp,10,"12,50",Paid,C-01',
  'ORD-1005,SKU-D22,Summit Tech,2,75.00,Paid,D-08',
  'ORD-1005,SKU-D22,Summit Tech,3,75.00,Paid,D-08',
  'ORD-1006,SKU-E77,Vanguard Labs,4,310.00,Rush,E-02',
].join('\n');

function setOwn(
  target: Record<string, string | number | boolean | null>,
  key: string,
  value: string | number | boolean | null
): void {
  Object.defineProperty(target, key, {
    value,
    enumerable: true,
    writable: true,
    configurable: true,
  });
}

export function formatCellForDisplay(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  try {
    return JSON.stringify(val);
  } catch {
    return String(val);
  }
}

function toExportPrimitive(val: unknown): string | number | boolean | null {
  if (val === null || val === undefined) return null;
  if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
    return val;
  }
  return formatCellForDisplay(val);
}

/**
 * Strips Excel CHAR(160) non-breaking spaces, zero-width characters, and trims
 * outer spaces while reporting whether the string actually contained dirty chars/padding.
 */
export function cleanDirtyString(raw: string): { cleaned: string; wasDirty: boolean } {
  const withoutZeroWidth = raw.replace(ZERO_WIDTH_REGEX, '');
  const replaced = withoutZeroWidth.replace(NBSP_REGEX, ' ');
  const trimmed = replaced.trim();
  return {
    cleaned: trimmed,
    wasDirty: trimmed !== raw,
  };
}

/**
 * Arbitrary-precision decimal canonicalization using pure string operations
 * (zero IEEE-754 floating-point rounding even for 17+ digit amounts or 19-digit IDs).
 */
function canonicalizeDecimalString(raw: string): string | null {
  if (!/^[+-]?\d+(?:\.\d+)?$/.test(raw)) return null;
  const negative = raw.startsWith('-');
  const unsigned = raw.replace(/^[+-]/, '');
  const [rawInt, rawFrac = ''] = unsigned.split('.');
  const intPart = rawInt.replace(/^0+(?=\d)/, '') || '0';
  const fracPart = rawFrac.replace(/0+$/, '');
  if (intPart === '0' && fracPart === '') return '0';
  return `${negative ? '-' : ''}${intPart}${fracPart ? '.' + fracPart : ''}`;
}

/**
 * Parses a canonical numeric string representation without losing precision on
 * 16+ digit integer IDs or high-precision financial decimals (e.g. 123456789012345.68).
 * Handles leading zeros ("00482" -> "482"), US thousands ("1,250.00" -> "1250"),
 * European thousands+decimal ("1.234,56" -> "1234.56"), and European decimals ("12,50" -> "12.5").
 */
export function tryCanonicalNumericString(value: unknown): string | null {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null;
    return Object.is(value, -0) ? '0' : String(value);
  }
  if (typeof value !== 'string') return null;

  const s = value.replace(ZERO_WIDTH_REGEX, '').replace(NBSP_REGEX, ' ').trim();
  if (!s) return null;

  // Standard integer or decimal (arbitrary precision via pure string canonicalization)
  if (/^[+-]?\d+(?:\.\d+)?$/.test(s)) {
    return canonicalizeDecimalString(s);
  }

  // US thousands-separated format (e.g. "1,250.00" or "-12,345")
  if (/^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(s)) {
    return canonicalizeDecimalString(s.replace(/,/g, ''));
  }

  // European thousands + decimal comma format (e.g. "1.234,56" -> "1234.56")
  if (/^[+-]?\d{1,3}(?:\.\d{3})+,\d{1,2}$/.test(s)) {
    return canonicalizeDecimalString(s.replace(/\./g, '').replace(',', '.'));
  }

  // European decimal comma with 1-2 fractional digits (e.g. "12,50", "49,9")
  if (/^[+-]?\d+,\d{1,2}$/.test(s)) {
    return canonicalizeDecimalString(s.replace(',', '.'));
  }

  return null;
}

const KEY_NAME_PRIORITY: RegExp[] = [
  /^(?:order_?id|订单号|订单编号)$/i,
  /^(?:custom_?id|sku|invoice_?id|invoice_?no|单号|商品编码|货号)$/i,
  /^(?:id|uid|uuid|code|key|编号)$/i,
  /(?:_id|_code|_no|id$|编号|单号)$/i,
  /^(?:email|邮箱|phone|mobile|手机号)$/i,
];

const NON_KEY_MEASURE_PATTERN =
  /^(?:amount|total|price|unit_?price|cost|fee|qty|quantity|count|sum|balance|refund|tax|discount|rate|score|金额|总价|单价|数量|费用|退款|余额|税额)$/i;

/**
 * Automatically recommends the strongest shared primary key column based on
 * column naming conventions and uniqueness ratio in Table A, while avoiding
 * picking numeric measure columns (like `amount` or `price`) over an ID column.
 */
export function suggestKeyColumns(
  tableA: SimpleTableInput,
  tableB: SimpleTableInput
): string[] {
  const bSet = new Set(tableB.columns);
  const shared = tableA.columns.filter((col) => bSet.has(col));
  if (shared.length === 0) return [];
  if (tableA.rows.length === 0) return [shared[0]];

  const sampleRows = tableA.rows.slice(0, 500);

  const calcUniqueness = (col: string): { ratio: number; nonEmpty: number } => {
    const seen = new Set<string>();
    let nonEmpty = 0;
    for (const row of sampleRows) {
      const raw = Object.hasOwn(row, col) ? row[col] : null;
      const str = cleanDirtyString(formatCellForDisplay(raw)).cleaned;
      if (!str) continue;
      nonEmpty++;
      seen.add(str.toLowerCase());
    }
    if (nonEmpty === 0) return { ratio: 0, nonEmpty: 0 };
    return { ratio: seen.size / nonEmpty, nonEmpty };
  };

  // 1. Check explicit ID naming patterns with high uniqueness (>= 80% unique and >= 80% populated)
  for (const pattern of KEY_NAME_PRIORITY) {
    for (const col of shared) {
      if (!pattern.test(col.trim())) continue;
      const stats = calcUniqueness(col);
      if (stats.nonEmpty >= sampleRows.length * 0.8 && stats.ratio >= 0.8) {
        return [col];
      }
    }
  }

  // 2. Fallback: highest-uniqueness non-measure shared column (>= 90% unique)
  let bestCol: string | null = null;
  let bestScore = -1;
  for (const col of shared) {
    if (NON_KEY_MEASURE_PATTERN.test(col.trim())) continue;
    const stats = calcUniqueness(col);
    if (stats.nonEmpty >= sampleRows.length * 0.8 && stats.ratio >= 0.9) {
      if (stats.ratio > bestScore) {
        bestScore = stats.ratio;
        bestCol = col;
      }
    }
  }
  if (bestCol) return [bestCol];

  // 3. Even if an explicit ID column has some blank values (e.g. partial order_id),
  // prefer it over numeric measure columns like `amount` so amount changes don't look like add/delete.
  for (const pattern of KEY_NAME_PRIORITY) {
    for (const col of shared) {
      if (!pattern.test(col.trim())) continue;
      const stats = calcUniqueness(col);
      if (stats.nonEmpty > 0) {
        return [col];
      }
    }
  }

  return [shared[0]];
}

interface NormalizedScalar {
  comparable: string;
  isEmpty: boolean;
  wasDirty: boolean;
  canonicalNum: string | null;
}

function normalizeScalar(
  val: unknown,
  options: TableDiffOptions
): NormalizedScalar {
  if (val === null || val === undefined) {
    return {
      comparable: options.ignoreEmptyVsNull ? '' : '__NULL__',
      isEmpty: true,
      wasDirty: false,
      canonicalNum: null,
    };
  }

  if (typeof val === 'string') {
    let text = val;
    let wasDirty = false;
    if (options.trimWhitespace) {
      const cleaned = cleanDirtyString(val);
      text = cleaned.cleaned;
      wasDirty = cleaned.wasDirty;
    }

    if (text === '') {
      return {
        comparable: options.ignoreEmptyVsNull ? '' : '__EMPTY_STR__',
        isEmpty: true,
        wasDirty,
        canonicalNum: null,
      };
    }

    const canonicalNum = options.normalizeNumericStrings
      ? tryCanonicalNumericString(text)
      : null;

    return {
      comparable: options.ignoreCase ? text.toLowerCase() : text,
      isEmpty: false,
      wasDirty,
      canonicalNum,
    };
  }

  if (typeof val === 'number') {
    const str = Object.is(val, -0) ? '0' : String(val);
    return {
      comparable: str,
      isEmpty: false,
      wasDirty: false,
      canonicalNum: options.normalizeNumericStrings ? tryCanonicalNumericString(val) : null,
    };
  }

  if (typeof val === 'boolean') {
    const str = String(val);
    return {
      comparable: options.ignoreCase ? str.toLowerCase() : str,
      isEmpty: false,
      wasDirty: false,
      canonicalNum: null,
    };
  }

  const serialized = formatCellForDisplay(val);
  return {
    comparable: options.ignoreCase ? serialized.toLowerCase() : serialized,
    isEmpty: false,
    wasDirty: false,
    canonicalNum: null,
  };
}

function compareCells(
  valA: unknown,
  valB: unknown,
  options: TableDiffOptions
): {
  equal: boolean;
  dirtyCount: number;
  matchedByNumericNormalization: boolean;
} {
  const normA = normalizeScalar(valA, options);
  const normB = normalizeScalar(valB, options);
  const dirtyCount = (normA.wasDirty ? 1 : 0) + (normB.wasDirty ? 1 : 0);

  if (normA.isEmpty && normB.isEmpty) {
    return {
      equal: options.ignoreEmptyVsNull ? true : normA.comparable === normB.comparable,
      dirtyCount,
      matchedByNumericNormalization: false,
    };
  }

  if (normA.comparable === normB.comparable) {
    return {
      equal: true,
      dirtyCount,
      matchedByNumericNormalization: false,
    };
  }

  if (
    options.normalizeNumericStrings &&
    normA.canonicalNum !== null &&
    normB.canonicalNum !== null &&
    normA.canonicalNum === normB.canonicalNum
  ) {
    return {
      equal: true,
      dirtyCount,
      matchedByNumericNormalization: true,
    };
  }

  return {
    equal: false,
    dirtyCount,
    matchedByNumericNormalization: false,
  };
}

function buildCompositeKey(
  row: Record<string, unknown>,
  keyColumns: string[],
  options: TableDiffOptions
): { lookupKey: string; displayKey: string; dirtyCount: number } {
  const lookupParts: string[] = [];
  const displayParts: string[] = [];
  let dirtyCount = 0;

  for (const col of keyColumns) {
    const raw = Object.hasOwn(row, col) ? row[col] : null;
    const norm = normalizeScalar(raw, options);
    if (norm.wasDirty) dirtyCount++;
    const keyToken =
      options.normalizeNumericStrings && norm.canonicalNum !== null
        ? norm.canonicalNum
        : norm.comparable;
    lookupParts.push(keyToken);
    displayParts.push(formatCellForDisplay(raw).trim() || '(empty)');
  }

  return {
    lookupKey: lookupParts.join('\u001F'),
    displayKey: displayParts.join(' | '),
    dirtyCount,
  };
}

/**
 * Pure, deterministic table reconciliation engine supporting single/composite keys,
 * row-by-row fallback, duplicate key tracking, invisible CHAR(160)/zero-width cleanup,
 * and leading-zero/numeric string normalization.
 */
export function diffTables(
  tableA: SimpleTableInput,
  tableB: SimpleTableInput,
  partialOptions?: Partial<TableDiffOptions>
): TableDiffResult {
  const options: TableDiffOptions = {
    ...DEFAULT_TABLE_DIFF_OPTIONS,
    ...partialOptions,
  };

  const aColSet = new Set(tableA.columns);
  const bColSet = new Set(tableB.columns);

  const sharedColumns = tableA.columns.filter((c) => bColSet.has(c));
  const removedColumns = tableA.columns.filter((c) => !bColSet.has(c));
  const addedColumns = tableB.columns.filter((c) => !aColSet.has(c));
  const allColumns = [...tableA.columns, ...addedColumns];

  const validKeyColumns = options.keyColumns.filter(
    (col) => aColSet.has(col) && bColSet.has(col)
  );
  const keyColSet = new Set(validKeyColumns);
  const baseCompareColumns = sharedColumns.filter((c) => !keyColSet.has(c));
  // If Table A and Table B have ZERO shared columns at all, automatically include
  // added/removed columns so completely unrelated tables never silently claim 0 diffs!
  const effectiveIncludeExtra =
    Boolean(options.includeAddedRemovedColumns) ||
    (sharedColumns.length === 0 && (removedColumns.length > 0 || addedColumns.length > 0));
  const compareColumns = effectiveIncludeExtra
    ? [...baseCompareColumns, ...removedColumns, ...addedColumns]
    : baseCompareColumns;

  const results: DiffRowResult[] = [];
  let unchangedCount = 0;
  let modifiedCount = 0;
  let onlyInACount = 0;
  let onlyInBCount = 0;
  let changedCellCount = 0;
  let duplicateKeysACount = 0;
  let duplicateKeysBCount = 0;
  let dirtyCellsCleaned = 0;
  let normalizedNumericMatches = 0;
  let extraColumnValueCount = 0;
  let emptyKeyRowCount = 0;

  if (addedColumns.length > 0 || removedColumns.length > 0) {
    for (const row of tableB.rows) {
      for (const col of addedColumns) {
        const val = Object.hasOwn(row, col) ? row[col] : null;
        if (val !== null && val !== undefined && String(val).trim() !== '') {
          extraColumnValueCount++;
        }
      }
    }
    for (const row of tableA.rows) {
      for (const col of removedColumns) {
        const val = Object.hasOwn(row, col) ? row[col] : null;
        if (val !== null && val !== undefined && String(val).trim() !== '') {
          extraColumnValueCount++;
        }
      }
    }
  }

  if (validKeyColumns.length > 0) {
    const countEmptyKeys = (rows: Record<string, unknown>[]) => {
      for (const row of rows) {
        const allEmpty = validKeyColumns.every((col) => {
          const val = Object.hasOwn(row, col) ? row[col] : null;
          return formatCellForDisplay(val).trim() === '';
        });
        if (allEmpty) emptyKeyRowCount++;
      }
    };
    countEmptyKeys(tableA.rows);
    countEmptyKeys(tableB.rows);
  }

  const compareRowPair = (
    id: string,
    keyDisplay: string,
    rowIndexA: number,
    rowA: Record<string, unknown>,
    rowIndexB: number,
    rowB: Record<string, unknown>,
    duplicateInA: boolean,
    duplicateInB: boolean
  ): DiffRowResult => {
    const changedCells: CellDiffDetail[] = [];

    for (const col of compareColumns) {
      const valA = Object.hasOwn(rowA, col) ? rowA[col] : null;
      const valB = Object.hasOwn(rowB, col) ? rowB[col] : null;
      const cmp = compareCells(valA, valB, options);
      dirtyCellsCleaned += cmp.dirtyCount;
      if (cmp.matchedByNumericNormalization) {
        normalizedNumericMatches++;
      }
      if (!cmp.equal) {
        changedCells.push({
          column: col,
          valueA: valA,
          valueB: valB,
          displayA: formatCellForDisplay(valA),
          displayB: formatCellForDisplay(valB),
        });
      }
    }

    if (changedCells.length === 0) {
      unchangedCount++;
      return {
        id,
        keyDisplay,
        status: 'unchanged',
        rowIndexA,
        rowIndexB,
        duplicateInA,
        duplicateInB,
        rowA,
        rowB,
        changedCells: [],
      };
    }

    modifiedCount++;
    changedCellCount += changedCells.length;
    return {
      id,
      keyDisplay,
      status: 'modified',
      rowIndexA,
      rowIndexB,
      duplicateInA,
      duplicateInB,
      rowA,
      rowB,
      changedCells,
    };
  };

  if (validKeyColumns.length === 0) {
    // Row-by-row positional comparison
    const maxLen = Math.max(tableA.rows.length, tableB.rows.length);
    for (let i = 0; i < maxLen; i++) {
      const rowA = i < tableA.rows.length ? tableA.rows[i] : null;
      const rowB = i < tableB.rows.length ? tableB.rows[i] : null;
      const rowNum = i + 1;
      const keyDisplay = `Row #${rowNum}`;

      if (rowA && rowB) {
        results.push(
          compareRowPair(
            `row-${rowNum}`,
            keyDisplay,
            rowNum,
            rowA,
            rowNum,
            rowB,
            false,
            false
          )
        );
      } else if (rowA) {
        onlyInACount++;
        results.push({
          id: `only-a-${rowNum}`,
          keyDisplay,
          status: 'only_in_a',
          rowIndexA: rowNum,
          rowIndexB: null,
          duplicateInA: false,
          duplicateInB: false,
          rowA,
          rowB: null,
          changedCells: [],
        });
      } else if (rowB) {
        onlyInBCount++;
        results.push({
          id: `only-b-${rowNum}`,
          keyDisplay,
          status: 'only_in_b',
          rowIndexA: null,
          rowIndexB: rowNum,
          duplicateInA: false,
          duplicateInB: false,
          rowA: null,
          rowB,
          changedCells: [],
        });
      }
    }
  } else {
    // Key / Composite Key reconciliation
    interface IndexedRow {
      rowIndex: number;
      row: Record<string, unknown>;
      displayKey: string;
    }

    const mapA = new Map<string, IndexedRow[]>();
    const mapB = new Map<string, IndexedRow[]>();
    const orderedKeys: string[] = [];
    const seenKeys = new Set<string>();

    for (let i = 0; i < tableA.rows.length; i++) {
      const row = tableA.rows[i];
      const { lookupKey, displayKey, dirtyCount } = buildCompositeKey(
        row,
        validKeyColumns,
        options
      );
      dirtyCellsCleaned += dirtyCount;
      const existing = mapA.get(lookupKey);
      if (existing) {
        existing.push({ rowIndex: i + 1, row, displayKey });
        duplicateKeysACount++;
      } else {
        mapA.set(lookupKey, [{ rowIndex: i + 1, row, displayKey }]);
      }
      if (!seenKeys.has(lookupKey)) {
        seenKeys.add(lookupKey);
        orderedKeys.push(lookupKey);
      }
    }

    for (let i = 0; i < tableB.rows.length; i++) {
      const row = tableB.rows[i];
      const { lookupKey, displayKey, dirtyCount } = buildCompositeKey(
        row,
        validKeyColumns,
        options
      );
      dirtyCellsCleaned += dirtyCount;
      const existing = mapB.get(lookupKey);
      if (existing) {
        existing.push({ rowIndex: i + 1, row, displayKey });
        duplicateKeysBCount++;
      } else {
        mapB.set(lookupKey, [{ rowIndex: i + 1, row, displayKey }]);
      }
      if (!seenKeys.has(lookupKey)) {
        seenKeys.add(lookupKey);
        orderedKeys.push(lookupKey);
      }
    }

    let seq = 0;
    for (const lookupKey of orderedKeys) {
      const listA = mapA.get(lookupKey) ?? [];
      const listB = mapB.get(lookupKey) ?? [];
      const dupA = listA.length > 1;
      const dupB = listB.length > 1;
      const pairCount = Math.max(listA.length, listB.length);

      for (let idx = 0; idx < pairCount; idx++) {
        seq++;
        const itemA = idx < listA.length ? listA[idx] : null;
        const itemB = idx < listB.length ? listB[idx] : null;
        const keyDisplay = itemA?.displayKey ?? itemB?.displayKey ?? lookupKey;

        if (itemA && itemB) {
          results.push(
            compareRowPair(
              `k-${seq}`,
              keyDisplay,
              itemA.rowIndex,
              itemA.row,
              itemB.rowIndex,
              itemB.row,
              dupA,
              dupB
            )
          );
        } else if (itemA) {
          onlyInACount++;
          results.push({
            id: `k-${seq}`,
            keyDisplay,
            status: 'only_in_a',
            rowIndexA: itemA.rowIndex,
            rowIndexB: null,
            duplicateInA: dupA,
            duplicateInB: dupB,
            rowA: itemA.row,
            rowB: null,
            changedCells: [],
          });
        } else if (itemB) {
          onlyInBCount++;
          results.push({
            id: `k-${seq}`,
            keyDisplay,
            status: 'only_in_b',
            rowIndexA: null,
            rowIndexB: itemB.rowIndex,
            duplicateInA: dupA,
            duplicateInB: dupB,
            rowA: null,
            rowB: itemB.row,
            changedCells: [],
          });
        }
      }
    }
  }

  return {
    summary: {
      totalRowsA: tableA.rows.length,
      totalRowsB: tableB.rows.length,
      unchangedCount,
      modifiedCount,
      onlyInACount,
      onlyInBCount,
      changedCellCount,
      duplicateKeysACount,
      duplicateKeysBCount,
      dirtyCellsCleaned,
      normalizedNumericMatches,
      sharedColumns,
      addedColumns,
      removedColumns,
      allColumns,
      usedKeyColumns: validKeyColumns,
      extraColumnValueCount,
      emptyKeyRowCount,
    },
    rows: results,
  };
}

function buildDuplicateLabel(row: DiffRowResult): string {
  if (row.duplicateInA && row.duplicateInB) return 'dup_A_and_B';
  if (row.duplicateInA) return 'dup_in_A';
  if (row.duplicateInB) return 'dup_in_B';
  return '';
}

export function buildDiffAuditSheets(
  result: TableDiffResult,
  labelA = 'Table A (Baseline)',
  labelB = 'Table B (Target)'
): Array<{ name: string; preview: TablePreviewData }> {
  const { summary, rows } = result;

  // Sheet 1: Summary
  const summaryRows: Array<Record<string, string | number | boolean | null>> = [
    { metric: 'Baseline (Table A)', value: labelA },
    { metric: 'Target (Table B)', value: labelB },
    {
      metric: 'Match Mode',
      value:
        summary.usedKeyColumns.length > 0
          ? `Key: ${summary.usedKeyColumns.join(' + ')}`
          : 'Row-by-Row Index',
    },
    { metric: 'Rows in Table A', value: summary.totalRowsA },
    { metric: 'Rows in Table B', value: summary.totalRowsB },
    { metric: 'Unchanged Rows', value: summary.unchangedCount },
    { metric: 'Modified Rows', value: summary.modifiedCount },
    { metric: 'Changed Cells Total', value: summary.changedCellCount },
    { metric: 'Only in Table A (Removed/Missing)', value: summary.onlyInACount },
    { metric: 'Only in Table B (Added/Extra)', value: summary.onlyInBCount },
    { metric: 'Duplicate Keys in Table A', value: summary.duplicateKeysACount },
    { metric: 'Duplicate Keys in Table B', value: summary.duplicateKeysBCount },
    {
      metric: 'Dirty Cells Cleaned (CHAR(160)/Spaces)',
      value: summary.dirtyCellsCleaned,
    },
    {
      metric: 'Leading-Zero / Numeric Format Matches',
      value: summary.normalizedNumericMatches,
    },
    {
      metric: 'Added Columns in B',
      value: summary.addedColumns.join(', ') || '(none)',
    },
    {
      metric: 'Removed Columns from A',
      value: summary.removedColumns.join(', ') || '(none)',
    },
  ];

  // Sheet 2: Changes (cell-level audit trail)
  const changeCols = [
    'key',
    'row_in_a',
    'row_in_b',
    'column',
    'value_in_a',
    'value_in_b',
    'duplicate_flag',
  ];
  const changeRows: Array<Record<string, string | number | boolean | null>> = [];
  for (const row of rows) {
    if (row.status !== 'modified') continue;
    const dup = buildDuplicateLabel(row);
    for (const cell of row.changedCells) {
      changeRows.push({
        key: row.keyDisplay,
        row_in_a: row.rowIndexA,
        row_in_b: row.rowIndexB,
        column: cell.column,
        value_in_a: toExportPrimitive(cell.valueA),
        value_in_b: toExportPrimitive(cell.valueB),
        duplicate_flag: dup || null,
      });
    }
  }

  // Sheet 3: Only_in_A
  const aCols = ['_key', '_row_in_a', '_duplicate_flag', ...summary.sharedColumns, ...summary.removedColumns];
  const onlyARows: Array<Record<string, string | number | boolean | null>> = [];
  for (const row of rows) {
    if (row.status !== 'only_in_a' || !row.rowA) continue;
    const out: Record<string, string | number | boolean | null> = {};
    setOwn(out, '_key', row.keyDisplay);
    setOwn(out, '_row_in_a', row.rowIndexA);
    setOwn(out, '_duplicate_flag', buildDuplicateLabel(row) || null);
    for (const col of [...summary.sharedColumns, ...summary.removedColumns]) {
      setOwn(out, col, Object.hasOwn(row.rowA, col) ? toExportPrimitive(row.rowA[col]) : null);
    }
    onlyARows.push(out);
  }

  // Sheet 4: Only_in_B
  const bCols = ['_key', '_row_in_b', '_duplicate_flag', ...summary.sharedColumns, ...summary.addedColumns];
  const onlyBRows: Array<Record<string, string | number | boolean | null>> = [];
  for (const row of rows) {
    if (row.status !== 'only_in_b' || !row.rowB) continue;
    const out: Record<string, string | number | boolean | null> = {};
    setOwn(out, '_key', row.keyDisplay);
    setOwn(out, '_row_in_b', row.rowIndexB);
    setOwn(out, '_duplicate_flag', buildDuplicateLabel(row) || null);
    for (const col of [...summary.sharedColumns, ...summary.addedColumns]) {
      setOwn(out, col, Object.hasOwn(row.rowB, col) ? toExportPrimitive(row.rowB[col]) : null);
    }
    onlyBRows.push(out);
  }

  return [
    {
      name: 'Summary',
      preview: {
        columns: ['metric', 'value'],
        rows: summaryRows,
        rawRowCount: summaryRows.length,
      },
    },
    {
      name: 'Changes',
      preview: {
        columns: changeCols,
        rows: changeRows,
        rawRowCount: changeRows.length,
      },
    },
    {
      name: 'Only_in_A',
      preview: {
        columns: aCols,
        rows: onlyARows,
        rawRowCount: onlyARows.length,
      },
    },
    {
      name: 'Only_in_B',
      preview: {
        columns: bCols,
        rows: onlyBRows,
        rawRowCount: onlyBRows.length,
      },
    },
  ];
}

export function buildDiffAuditWorkbookBuffer(
  result: TableDiffResult,
  labelA?: string,
  labelB?: string
): ArrayBuffer {
  return buildMultiSheetXlsxArrayBuffer(buildDiffAuditSheets(result, labelA, labelB));
}

export function exportDiffAuditWorkbook(
  result: TableDiffResult,
  rawFilename = 'reconciliation-audit',
  labelA?: string,
  labelB?: string
): string {
  return exportMultiSheetXlsx(buildDiffAuditSheets(result, labelA, labelB), rawFilename);
}

/**
 * Builds a unified UTF-8 BOM CSV containing every modified cell, missing row (Only in A),
 * and added row (Only in B) for quick spreadsheet auditing or ticket attachment.
 */
export function buildDiffChangesCsv(result: TableDiffResult): string {
  const columns = [
    'diff_type',
    'key',
    'row_in_a',
    'row_in_b',
    'column',
    'value_in_a',
    'value_in_b',
    'duplicate_flag',
  ];
  const rows: Array<Record<string, string | number | boolean | null>> = [];

  for (const row of result.rows) {
    const dup = buildDuplicateLabel(row) || null;
    if (row.status === 'modified') {
      for (const cell of row.changedCells) {
        rows.push({
          diff_type: 'modified_cell',
          key: row.keyDisplay,
          row_in_a: row.rowIndexA,
          row_in_b: row.rowIndexB,
          column: cell.column,
          value_in_a: toExportPrimitive(cell.valueA),
          value_in_b: toExportPrimitive(cell.valueB),
          duplicate_flag: dup,
        });
      }
    } else if (row.status === 'only_in_a') {
      rows.push({
        diff_type: 'only_in_a',
        key: row.keyDisplay,
        row_in_a: row.rowIndexA,
        row_in_b: null,
        column: '(entire row)',
        value_in_a: row.rowA ? JSON.stringify(row.rowA) : null,
        value_in_b: null,
        duplicate_flag: dup,
      });
    } else if (row.status === 'only_in_b') {
      rows.push({
        diff_type: 'only_in_b',
        key: row.keyDisplay,
        row_in_a: null,
        row_in_b: row.rowIndexB,
        column: '(entire row)',
        value_in_a: null,
        value_in_b: row.rowB ? JSON.stringify(row.rowB) : null,
        duplicate_flag: dup,
      });
    }
  }

  return buildCsvContent({ columns, rows, rawRowCount: rows.length });
}

export function exportDiffChangesCsv(
  result: TableDiffResult,
  rawFilename = 'reconciliation-changes'
): string {
  const baseName = sanitizeBaseFilename(rawFilename, 'reconciliation-changes');
  const finalName = `${baseName}.csv`;
  downloadTextFile(buildDiffChangesCsv(result), finalName, 'text/csv;charset=utf-8');
  return finalName;
}

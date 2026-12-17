import * as XLSX from 'xlsx';
import type {
  ParseErrorInfo,
  ParsedWorkbook,
  ParsedWorkbookSheet,
  TablePreviewData,
} from '../types';
import {
  detectUnsafePrecisionNumbers,
  stringifyUnsafePrecisionNumbers,
} from './bigIntGuard.ts';
import { downloadTextFile, sanitizeBaseFilename, triggerBlobDownload } from './fileHelpers.ts';
import { parseJsonWithDiagnostics } from './yamlJson.ts';

export const SAMPLE_EXCEL_JSON = `[
  {
    "id": "USR-1001",
    "name": "林知远",
    "role": "Staff Engineer",
    "active": true,
    "score": 98.5,
    "profile": {
      "department": "Platform",
      "location": {
        "city": "上海",
        "country": "CN"
      }
    },
    "tags": ["typescript", "rust", "k8s"]
  },
  {
    "id": "USR-1002",
    "name": "陈思琪",
    "role": "Product Designer",
    "active": true,
    "score": 94.0,
    "profile": {
      "department": "Design Systems",
      "location": {
        "city": "杭州",
        "country": "CN"
      }
    },
    "tags": ["figma", "tokens"]
  },
  {
    "id": "USR-1003",
    "name": "Alex Rivera",
    "role": "SRE Lead",
    "active": false,
    "score": 89.2,
    "profile": {
      "department": "Infrastructure",
      "location": {
        "city": "Singapore",
        "country": "SG"
      }
    },
    "tags": ["terraform", "observability"]
  },
  {
    "id": "USR-1004",
    "name": "周明轩",
    "role": "Data Engineer",
    "active": true,
    "score": 91.8,
    "profile": {
      "department": "Analytics",
      "location": {
        "city": "北京",
        "country": "CN"
      }
    },
    "tags": ["spark", "sql", "python"]
  }
]`;

type CellValue = string | number | boolean | null;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    !(value instanceof Date)
  );
}

function normalizeCellValue(value: unknown): CellValue {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  return JSON.stringify(value);
}

function setOwnCell(
  target: Record<string, CellValue>,
  key: string,
  value: CellValue
): void {
  Object.defineProperty(target, key, {
    value,
    enumerable: true,
    writable: true,
    configurable: true,
  });
}

function setUniqueOwnCell(
  target: Record<string, CellValue>,
  preferredKey: string,
  value: CellValue
): boolean {
  if (!Object.hasOwn(target, preferredKey)) {
    setOwnCell(target, preferredKey, value);
    return false;
  }
  let idx = 2;
  while (Object.hasOwn(target, `${preferredKey} [${idx}]`)) {
    idx++;
  }
  setOwnCell(target, `${preferredKey} [${idx}]`, value);
  return true;
}

interface FlattenedLeafEntry {
  pathId: string;
  displayKey: string;
  value: CellValue;
}

function extractLeafEntries(
  input: Record<string, unknown>,
  segments: string[] = [],
  out: FlattenedLeafEntry[] = []
): FlattenedLeafEntry[] {
  const keys = Object.keys(input);
  if (keys.length === 0 && segments.length > 0) {
    out.push({
      pathId: JSON.stringify(segments),
      displayKey: segments.join('.'),
      value: '{}',
    });
    return out;
  }

  for (const key of keys) {
    const nextSegments = [...segments, key];
    const val = input[key];
    if (isPlainObject(val)) {
      extractLeafEntries(val, nextSegments, out);
    } else {
      out.push({
        pathId: JSON.stringify(nextSegments),
        displayKey: nextSegments.join('.'),
        value: normalizeCellValue(val),
      });
    }
  }
  return out;
}

export function flattenObject(
  input: Record<string, unknown>,
  prefix = '',
  target: Record<string, CellValue> = {}
): Record<string, CellValue> {
  const initialSegments = prefix ? [prefix] : [];
  const entries = extractLeafEntries(input, initialSegments);
  for (const entry of entries) {
    setUniqueOwnCell(target, entry.displayKey, entry.value);
  }
  return target;
}

/**
 * Detects whether flattened rows have dotted-key collisions across distinct structural paths
 * (e.g. literal `"a.b"` alongside nested `{ a: { b: ... } }`) that are auto-preserved
 * under a disambiguated column such as `a.b [2]`.
 */
export function countFlattenKeyCollisions(rawItems: unknown[]): number {
  let rowCollisions = 0;
  const pathsByDisplayKey = new Map<string, Set<string>>();

  for (const item of rawItems) {
    if (!isPlainObject(item)) continue;
    const entries = extractLeafEntries(item);
    const seenInRow = new Set<string>();
    for (const entry of entries) {
      if (seenInRow.has(entry.displayKey)) {
        rowCollisions++;
      } else {
        seenInRow.add(entry.displayKey);
      }

      let pathSet = pathsByDisplayKey.get(entry.displayKey);
      if (!pathSet) {
        pathSet = new Set<string>();
        pathsByDisplayKey.set(entry.displayKey, pathSet);
      }
      pathSet.add(entry.pathId);
    }
  }

  let tableCollisions = 0;
  for (const pathSet of pathsByDisplayKey.values()) {
    if (pathSet.size > 1) {
      tableCollisions += pathSet.size - 1;
    }
  }
  return Math.max(rowCollisions, tableCollisions);
}

function shallowSerializeObject(input: Record<string, unknown>): Record<string, CellValue> {
  const result: Record<string, CellValue> = {};
  for (const key of Object.keys(input)) {
    setOwnCell(result, key, normalizeCellValue(input[key]));
  }
  return result;
}

export function recordsToTablePreview(
  rawItems: unknown[],
  flattenNested: boolean
): TablePreviewData {
  const columnSet = new Set<string>();
  const rows: Record<string, CellValue>[] = [];

  if (flattenNested) {
    // Table-wide structural path -> column name mapping ensures literal `"a.b"` (`["a.b"]`)
    // and nested `{ a: { b } }` (`["a","b"]`) NEVER swap columns across rows with different key order.
    const pathIdToColumn = new Map<string, string>();
    const usedColumns = new Set<string>();

    const resolveColumnName = (pathId: string, displayKey: string): string => {
      const existing = pathIdToColumn.get(pathId);
      if (existing !== undefined) return existing;

      let chosen = displayKey;
      if (usedColumns.has(chosen)) {
        let idx = 2;
        while (usedColumns.has(`${displayKey} [${idx}]`)) {
          idx++;
        }
        chosen = `${displayKey} [${idx}]`;
      }
      pathIdToColumn.set(pathId, chosen);
      usedColumns.add(chosen);
      columnSet.add(chosen);
      return chosen;
    };

    for (const item of rawItems) {
      const row: Record<string, CellValue> = {};
      if (isPlainObject(item)) {
        const entries = extractLeafEntries(item);
        for (const entry of entries) {
          const colName = resolveColumnName(entry.pathId, entry.displayKey);
          setOwnCell(row, colName, entry.value);
        }
      } else {
        const colName = resolveColumnName('["value"]', 'value');
        setOwnCell(row, colName, normalizeCellValue(item));
      }
      rows.push(row);
    }
  } else {
    for (const item of rawItems) {
      const row = isPlainObject(item)
        ? shallowSerializeObject(item)
        : { value: normalizeCellValue(item) };
      for (const col of Object.keys(row)) {
        columnSet.add(col);
      }
      rows.push(row);
    }
  }

  const columns = Array.from(columnSet);
  const normalizedRows = rows.map((row) => {
    const fullRow: Record<string, CellValue> = {};
    for (const col of columns) {
      setOwnCell(fullRow, col, Object.hasOwn(row, col) ? row[col] : null);
    }
    return fullRow;
  });

  return {
    columns,
    rows: normalizedRows,
    rawRowCount: normalizedRows.length,
  };
}

export function jsonToTableData(
  jsonText: string,
  flattenNested: boolean
): { preview: TablePreviewData; error: ParseErrorInfo | null } {
  const trimmed = jsonText.trim();
  if (!trimmed) {
    return {
      preview: { columns: [], rows: [], rawRowCount: 0 },
      error: null,
    };
  }

  // Automatically preserve >15-digit integers & high-precision decimals verbatim as strings
  // during table parsing so direct Preview / CSV / XLSX export never silently rounds them.
  const hasUnsafePrecision = detectUnsafePrecisionNumbers(jsonText, 1).length > 0;
  const candidateText = hasUnsafePrecision
    ? stringifyUnsafePrecisionNumbers(jsonText).output
    : jsonText;

  const parsed = parseJsonWithDiagnostics(candidateText);
  if (parsed.error) {
    const origParsed = hasUnsafePrecision ? parseJsonWithDiagnostics(jsonText) : parsed;
    return {
      preview: { columns: [], rows: [], rawRowCount: 0 },
      error: origParsed.error ?? parsed.error,
    };
  }

  const rawItems: unknown[] = Array.isArray(parsed.data)
    ? parsed.data
    : [parsed.data];

  return {
    preview: recordsToTablePreview(rawItems, flattenNested),
    error: null,
  };
}

export const EXCEL_MAX_CELL_CHARS = 32767;
const TRUNCATION_SUFFIX = '...[truncated]';

export function countExcelTruncatedCells(preview: TablePreviewData): {
  cellCount: number;
  maxLength: number;
} {
  let cellCount = 0;
  let maxLength = 0;
  for (const row of preview.rows) {
    for (const col of preview.columns) {
      const val = Object.hasOwn(row, col) ? row[col] : null;
      if (typeof val === 'string' && val.length > EXCEL_MAX_CELL_CHARS) {
        cellCount++;
        if (val.length > maxLength) maxLength = val.length;
      }
    }
  }
  return { cellCount, maxLength };
}

export function truncateExcelCellString(value: CellValue): CellValue {
  if (typeof value === 'string' && value.length > EXCEL_MAX_CELL_CHARS) {
    return value.slice(0, EXCEL_MAX_CELL_CHARS - TRUNCATION_SUFFIX.length) + TRUNCATION_SUFFIX;
  }
  return value;
}

export function buildWorksheetFromPreview(
  preview: TablePreviewData,
  options?: { enforceExcelCellLimit?: boolean }
): XLSX.WorkSheet {
  const enforceLimit = options?.enforceExcelCellLimit ?? false;
  const exportRows = preview.rows.map((row) => {
    const out: Record<string, string | number | boolean | null> = {};
    for (const col of preview.columns) {
      const rawVal = Object.hasOwn(row, col) ? row[col] : null;
      const normalized = rawVal === undefined ? null : rawVal;
      setOwnCell(out, col, enforceLimit ? truncateExcelCellString(normalized) : normalized);
    }
    return out;
  });

  const worksheet = XLSX.utils.json_to_sheet(exportRows, {
    header: preview.columns,
  });

  // Auto-fit column widths for readable spreadsheets
  worksheet['!cols'] = preview.columns.map((col) => {
    let maxLen = col.length;
    const sampleLimit = Math.min(exportRows.length, 200);
    for (let i = 0; i < sampleLimit; i++) {
      const cell = exportRows[i]?.[col];
      const val = cell === null || cell === undefined ? '' : String(cell);
      if (val.length > maxLen) {
        maxLen = val.length;
      }
    }
    return { wch: Math.min(Math.max(maxLen + 3, 10), 48) };
  });

  return worksheet;
}

function escapeCsvCell(value: CellValue | undefined, delimiter: ',' | ';' | '\t'): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (
    str.includes(delimiter) ||
    str.includes('"') ||
    str.includes('\n') ||
    str.includes('\r')
  ) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvContent(
  preview: TablePreviewData,
  delimiter: ',' | ';' | '\t' = ','
): string {
  // Direct RFC-4180 serialization avoids SheetJS General-format scientific notation
  // (e.g. 1.23457E+14), preserves >32,767 char cells, and runs faster on 50k+ rows.
  if (preview.columns.length === 0) {
    return '\uFEFF';
  }
  const lines: string[] = [
    preview.columns.map((col) => escapeCsvCell(col, delimiter)).join(delimiter),
  ];
  for (const row of preview.rows) {
    const cells = preview.columns.map((col) =>
      escapeCsvCell(Object.hasOwn(row, col) ? row[col] : null, delimiter)
    );
    lines.push(cells.join(delimiter));
  }
  // Prepend UTF-8 BOM for proper Chinese rendering in Microsoft Excel
  return '\uFEFF' + lines.join('\n');
}

export function buildXlsxArrayBuffer(preview: TablePreviewData): ArrayBuffer {
  const worksheet = buildWorksheetFromPreview(preview, { enforceExcelCellLimit: true });
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');
  return XLSX.write(workbook, {
    bookType: 'xlsx',
    type: 'array',
  }) as ArrayBuffer;
}

function sanitizeSheetName(raw: string, used: Set<string>, fallbackIndex: number): string {
  const cleaned = raw
    .replace(/[:\\/?*[\]]/g, '_')
    .trim()
    .slice(0, 31);
  const base = cleaned || `Sheet${fallbackIndex}`;
  if (!used.has(base)) {
    used.add(base);
    return base;
  }
  for (let n = 2; n < 1000; n++) {
    const suffix = `_${n}`;
    const candidate = base.slice(0, 31 - suffix.length) + suffix;
    if (!used.has(candidate)) {
      used.add(candidate);
      return candidate;
    }
  }
  const fallback = `Sheet${fallbackIndex}_${Date.now() % 1000}`;
  used.add(fallback);
  return fallback;
}

export function buildMultiSheetXlsxArrayBuffer(
  sheets: Array<{ name: string; preview: TablePreviewData }>
): ArrayBuffer {
  const workbook = XLSX.utils.book_new();
  const usedNames = new Set<string>();

  sheets.forEach((sheet, idx) => {
    const safeName = sanitizeSheetName(sheet.name, usedNames, idx + 1);
    const worksheet = buildWorksheetFromPreview(sheet.preview, {
      enforceExcelCellLimit: true,
    });
    XLSX.utils.book_append_sheet(workbook, worksheet, safeName);
  });

  return XLSX.write(workbook, {
    bookType: 'xlsx',
    type: 'array',
  }) as ArrayBuffer;
}

export function exportMultiSheetXlsx(
  sheets: Array<{ name: string; preview: TablePreviewData }>,
  rawFilename: string
): string {
  const baseName = sanitizeBaseFilename(rawFilename, 'snapkitlab-workbook');
  const finalName = `${baseName}.xlsx`;
  const arrayBuffer = buildMultiSheetXlsxArrayBuffer(sheets);
  const blob = new Blob([arrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerBlobDownload(blob, finalName);
  return finalName;
}

export function exportTableToFile(
  preview: TablePreviewData,
  format: 'xlsx' | 'csv',
  rawFilename: string
): void {
  const baseName = sanitizeBaseFilename(rawFilename, 'snapkitlab-export');

  if (format === 'csv') {
    downloadTextFile(buildCsvContent(preview), `${baseName}.csv`, 'text/csv;charset=utf-8');
    return;
  }

  const arrayBuffer = buildXlsxArrayBuffer(preview);
  const blob = new Blob([arrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerBlobDownload(blob, `${baseName}.xlsx`);
}

function isEmptyCellVal(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === 'string' && val.trim() === '') return true;
  return false;
}

function getNonEmptyCellCountInRow(
  worksheet: XLSX.WorkSheet,
  rowIndex: number,
  startCol: number,
  endCol: number
): number {
  let count = 0;
  for (let c = startCol; c <= endCol; c++) {
    const cell = worksheet[XLSX.utils.encode_cell({ r: rowIndex, c })];
    if (cell && !isEmptyCellVal(cell.v)) {
      count++;
    }
  }
  return count;
}

function prepareWorksheetForParsing(worksheet: XLSX.WorkSheet): number {
  const ref = worksheet['!ref'];
  if (!ref) return 0;

  const sheetRange = XLSX.utils.decode_range(ref);
  const merges = worksheet['!merges'] ?? [];

  // 1. Skip leading completely blank rows (common in WPS exports)
  let headerRow = sheetRange.s.r;
  const maxScanRow = Math.min(sheetRange.s.r + 10, sheetRange.e.r);
  while (
    headerRow < maxScanRow &&
    getNonEmptyCellCountInRow(worksheet, headerRow, sheetRange.s.c, sheetRange.e.c) === 0
  ) {
    headerRow++;
  }

  // 2. Skip a top merged title banner row (e.g. A1:D1 = "2026 Report") when the next row has real headers
  if (headerRow < sheetRange.e.r) {
    const firstRowCount = getNonEmptyCellCountInRow(
      worksheet,
      headerRow,
      sheetRange.s.c,
      sheetRange.e.c
    );
    const hasTopHorizontalMerge = merges.some(
      (m) => m.s.r === headerRow && m.e.c > m.s.c
    );
    if (firstRowCount === 1 && hasTopHorizontalMerge) {
      let nextRow = headerRow + 1;
      while (
        nextRow <= sheetRange.e.r &&
        getNonEmptyCellCountInRow(worksheet, nextRow, sheetRange.s.c, sheetRange.e.c) === 0
      ) {
        nextRow++;
      }
      if (
        nextRow <= sheetRange.e.r &&
        getNonEmptyCellCountInRow(worksheet, nextRow, sheetRange.s.c, sheetRange.e.c) >= 2
      ) {
        headerRow = nextRow;
      }
    }
  }

  // 3. Propagate merged cell values into empty merged slots so rows don't turn into null holes
  for (const merge of merges) {
    if (merge.e.r < headerRow) continue;
    const anchorAddr = XLSX.utils.encode_cell(merge.s);
    const anchorCell = worksheet[anchorAddr];
    if (!anchorCell || isEmptyCellVal(anchorCell.v)) continue;

    const rStart = Math.max(merge.s.r, headerRow);
    const rEnd = Math.min(merge.e.r, sheetRange.e.r);
    const cStart = Math.max(merge.s.c, sheetRange.s.c);
    const cEnd = Math.min(merge.e.c, sheetRange.e.c);

    for (let r = rStart; r <= rEnd; r++) {
      for (let c = cStart; c <= cEnd; c++) {
        if (r === merge.s.r && c === merge.s.c) continue;
        const addr = XLSX.utils.encode_cell({ r, c });
        const existing = worksheet[addr];
        if (!existing || isEmptyCellVal(existing.v)) {
          worksheet[addr] = { ...anchorCell };
        }
      }
    }
  }

  return headerRow;
}

export interface DetectedArrayField {
  path: string;
  count: number;
  items: unknown[];
}

/**
 * Detects nested arrays of objects inside a single JSON API envelope
 * (e.g. { "code": 200, "data": [...] } or { "result": { "items": [...] } })
 * so users can unwrap them to table rows in one click.
 */
export function detectEnvelopeArrayFields(jsonText: string): DetectedArrayField[] {
  const parsed = parseJsonWithDiagnostics(jsonText);
  if (parsed.error || !isPlainObject(parsed.data)) {
    return [];
  }

  const found: DetectedArrayField[] = [];
  const scan = (obj: Record<string, unknown>, prefix: string, depth: number) => {
    if (depth > 2) return;
    for (const key of Object.keys(obj)) {
      const val = obj[key];
      const path = prefix ? `${prefix}.${key}` : key;
      if (Array.isArray(val) && val.length > 0 && val.some((el) => isPlainObject(el))) {
        found.push({ path, count: val.length, items: val });
      } else if (isPlainObject(val) && depth < 2) {
        scan(val, path, depth + 1);
      }
    }
  };

  scan(parsed.data, '', 0);
  return found;
}

function decodeCsvBytesWithFallback(bytes: Uint8Array): string {
  // 1. Detect explicit UTF-16LE (FF FE) and UTF-16BE (FE FF) BOMs first
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    const decoded = new TextDecoder('utf-16le').decode(bytes);
    return decoded.charCodeAt(0) === 0xfeff ? decoded.slice(1) : decoded;
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    const decoded = new TextDecoder('utf-16be').decode(bytes);
    return decoded.charCodeAt(0) === 0xfeff ? decoded.slice(1) : decoded;
  }

  // 2. Try strict UTF-8 next (handles UTF-8 & UTF-8 BOM cleanly)
  try {
    const utf8 = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return utf8.charCodeAt(0) === 0xfeff ? utf8.slice(1) : utf8;
  } catch {
    // 3. Fallback to GB18030 (superset of GBK/GB2312 used by Windows Excel / WPS / Chinese ERPs)
    try {
      const gb = new TextDecoder('gb18030').decode(bytes);
      return gb.charCodeAt(0) === 0xfeff ? gb.slice(1) : gb;
    } catch {
      return new TextDecoder('utf-8').decode(bytes);
    }
  }
}

function hasPrefix(bytes: Uint8Array, sig: number[]): boolean {
  if (bytes.length < sig.length) return false;
  for (let i = 0; i < sig.length; i++) {
    if (bytes[i] !== sig[i]) return false;
  }
  return true;
}

function assertValidSpreadsheetBytes(
  bytes: Uint8Array,
  isCsvLike: boolean,
  fileName: string
): void {
  if (bytes.length === 0) {
    throw new Error(`File "${fileName}" is empty.`);
  }

  // Reject well-known non-spreadsheet binary formats regardless of file extension
  const isPng = hasPrefix(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const isJpeg = hasPrefix(bytes, [0xff, 0xd8, 0xff]);
  const isGif = hasPrefix(bytes, [0x47, 0x49, 0x46, 0x38]);
  const isPdf = hasPrefix(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d]);
  const isWebp =
    bytes.length >= 12 &&
    hasPrefix(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50;
  const isElf = hasPrefix(bytes, [0x7f, 0x45, 0x4c, 0x46]);
  const isExe = hasPrefix(bytes, [0x4d, 0x5a]) && bytes.includes(0x00);

  if (isPng || isJpeg || isGif || isPdf || isWebp || isElf || isExe) {
    throw new Error(
      `Invalid spreadsheet file "${fileName}": detected binary non-spreadsheet content.`
    );
  }

  const isZip =
    hasPrefix(bytes, [0x50, 0x4b, 0x03, 0x04]) ||
    hasPrefix(bytes, [0x50, 0x4b, 0x05, 0x06]);
  const isOle2 = hasPrefix(bytes, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
  const hasUtf16Bom =
    bytes.length >= 2 &&
    ((bytes[0] === 0xff && bytes[1] === 0xfe) ||
      (bytes[0] === 0xfe && bytes[1] === 0xff));

  if (isCsvLike) {
    if (isZip || isOle2) {
      throw new Error(
        `Invalid CSV/TSV file "${fileName}": detected binary Excel/ZIP container. Rename to .xlsx/.xls to import.`
      );
    }
    if (!hasUtf16Bom) {
      const scanLimit = Math.min(bytes.length, 8192);
      for (let i = 0; i < scanLimit; i++) {
        if (bytes[i] === 0x00) {
          throw new Error(
            `Invalid CSV/TSV file "${fileName}": contains binary NUL bytes.`
          );
        }
      }
    }
    return;
  }

  // Non-CSV binary spreadsheet (.xlsx / .xls / .ods / XML SpreadsheetML)
  const isLegacyBiff =
    hasPrefix(bytes, [0x09, 0x00]) ||
    hasPrefix(bytes, [0x09, 0x02]) ||
    hasPrefix(bytes, [0x09, 0x04]) ||
    hasPrefix(bytes, [0x09, 0x08]);

  // Allow XML/HTML SpreadsheetML (e.g. `<?xml ...>` or `<table>`)
  let firstNonWs = 0;
  if (hasPrefix(bytes, [0xef, 0xbb, 0xbf])) firstNonWs = 3;
  while (
    firstNonWs < Math.min(bytes.length, 64) &&
    (bytes[firstNonWs] === 0x20 ||
      bytes[firstNonWs] === 0x09 ||
      bytes[firstNonWs] === 0x0a ||
      bytes[firstNonWs] === 0x0d)
  ) {
    firstNonWs++;
  }
  const isXmlOrHtml = bytes[firstNonWs] === 0x3c; // '<'

  if (!isZip && !isOle2 && !isLegacyBiff && !isXmlOrHtml) {
    throw new Error(
      `Invalid or corrupted Excel file "${fileName}": unrecognized spreadsheet header.`
    );
  }
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Formats Excel Date values using local calendar components instead of .toISOString()
 * so dates like 2026-12-14 never drift backward to 2026-12-13T16:00:00.000Z in UTC+8.
 * Also snaps Excel's sub-minute serial float rounding (e.g. 23:59:59.999 -> next day 00:00:00).
 */
export function formatExcelDateValue(date: Date): string {
  if (Number.isNaN(date.getTime())) return '';
  // Round to nearest second to eliminate SheetJS millisecond jitter (e.g. 23:59:59.999)
  const rounded = new Date(Math.round(date.getTime() / 1000) * 1000);
  const y = rounded.getFullYear();
  const m = pad2(rounded.getMonth() + 1);
  const d = pad2(rounded.getDate());
  const hh = rounded.getHours();
  const mm = rounded.getMinutes();
  const ss = rounded.getSeconds();

  if (hh === 0 && mm === 0 && ss === 0) {
    return `${y}-${m}-${d}`;
  }
  return `${y}-${m}-${d} ${pad2(hh)}:${pad2(mm)}:${pad2(ss)}`;
}

/**
 * Auto-detects comma, semicolon (European Excel CSV), or tab (Ctrl+C from Excel/Sheets)
 * by counting delimiter occurrences outside quotes on the first non-empty lines.
 */
export function detectDelimitedSeparator(text: string): ',' | ';' | '\t' {
  const sampleLines = text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((l) => l.trim().length > 0)
    .slice(0, 5);

  const counts = { ',': 0, ';': 0, '\t': 0 };
  for (const line of sampleLines) {
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (!inQuotes) {
        if (ch === '\t') counts['\t']++;
        else if (ch === ';') counts[';']++;
        else if (ch === ',') counts[',']++;
      }
    }
  }

  if (counts['\t'] > counts[','] && counts['\t'] >= counts[';'] && counts['\t'] > 0) {
    return '\t';
  }
  if (counts[';'] > counts[','] && counts[';'] > 0) {
    return ';';
  }
  return ',';
}

export interface CsvQuoteDiagnostic {
  hasUnclosedQuote: boolean;
  firstMalformedLine: number | null;
}

/**
 * Validates RFC-4180 double-quote balancing on raw CSV/TSV text so malformed unclosed
 * quotes (which silently merge following rows) trigger an explicit warning, while
 * valid multiline quoted fields (`"line1\nline2"`) pass cleanly with zero false positives.
 */
export function detectMalformedCsvQuotes(
  rawText: string,
  delimiter?: ',' | ';' | '\t'
): CsvQuoteDiagnostic {
  const text = rawText.charCodeAt(0) === 0xfeff ? rawText.slice(1) : rawText;
  if (!text.trim()) {
    return { hasUnclosedQuote: false, firstMalformedLine: null };
  }
  const sep = delimiter ?? detectDelimitedSeparator(text);

  let inQuotes = false;
  let atFieldStart = true;
  let currentLine = 1;
  let openQuoteLine: number | null = null;
  let firstMalformedLine: number | null = null;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        const next = i + 1 < text.length ? text[i + 1] : '';
        if (next === '"') {
          // Escaped quote "" inside quoted field
          i++;
          continue;
        }
        if (next === '' || next === sep || next === '\n' || next === '\r') {
          inQuotes = false;
          openQuoteLine = null;
          atFieldStart = false;
        } else if (firstMalformedLine === null) {
          // Unexpected character immediately after closing quote
          firstMalformedLine = currentLine;
        }
      } else if (ch === '\n') {
        currentLine++;
      }
      continue;
    }

    if (ch === '"' && atFieldStart) {
      inQuotes = true;
      openQuoteLine = currentLine;
      atFieldStart = false;
    } else if (ch === sep) {
      atFieldStart = true;
    } else if (ch === '\n') {
      currentLine++;
      atFieldStart = true;
    } else if (ch !== '\r') {
      atFieldStart = false;
    }
  }

  if (inQuotes) {
    return {
      hasUnclosedQuote: true,
      firstMalformedLine: openQuoteLine ?? firstMalformedLine ?? currentLine,
    };
  }
  if (firstMalformedLine !== null) {
    return {
      hasUnclosedQuote: true,
      firstMalformedLine,
    };
  }
  return { hasUnclosedQuote: false, firstMalformedLine: null };
}

function coerceDelimitedCell(val: unknown): unknown {
  if (typeof val !== 'string') return val;
  const trimmed = val.trim();
  if (trimmed === '') return val;
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  // Only coerce strict JS numbers with <=15 total significant digits so 16+ digit
  // Snowflake IDs AND high-precision financial decimals (e.g. 99999999999999.99)
  // never suffer silent IEEE-754 rounding.
  if (/^-?(?:0|[1-9]\d{0,14})(?:\.\d+)?$/.test(trimmed)) {
    const unsigned = trimmed.startsWith('-') ? trimmed.slice(1) : trimmed;
    const [intPart, fracPart = ''] = unsigned.split('.');
    const normFrac = fracPart.replace(/0+$/, '');
    const sigDigits = intPart === '0' ? normFrac.replace(/^0+/, '') : intPart + normFrac;
    if (sigDigits.length <= 15) {
      const num = Number(trimmed);
      if (Number.isFinite(num)) return num;
    }
  }
  return val;
}

function buildParsedWorkbook(
  workbook: XLSX.WorkBook,
  fileName: string,
  fileSize: number,
  coerceRawStrings = false,
  quoteWarning: CsvQuoteDiagnostic | null = null
): ParsedWorkbook {
  const sheets: ParsedWorkbookSheet[] = workbook.SheetNames.map((sheetName) => {
    const worksheet = workbook.Sheets[sheetName];
    const headerRow = prepareWorksheetForParsing(worksheet);

    // Use header: 1 (2D array) + Map deduplication instead of SheetJS's plain-object
    // sheet_to_json header deduplicator, which turns `toString` -> `toString_NaN` and
    // `valueOf` -> `valueOf_NaN` by colliding with Object.prototype methods.
    const aoaRows = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
      header: 1,
      defval: null,
      range: headerRow,
    });

    if (aoaRows.length === 0) {
      return { name: sheetName, rows: [], columns: [] };
    }

    const headerCells = aoaRows[0] ?? [];
    let maxCols = headerCells.length;
    for (let r = 1; r < aoaRows.length; r++) {
      if (aoaRows[r].length > maxCols) {
        maxCols = aoaRows[r].length;
      }
    }

    const usedHeaderNames = new Set<string>();
    const dupCounters = new Map<string, number>();
    let emptyHeaderIndex = 0;
    const rawColumns: string[] = [];

    for (let c = 0; c < maxCols; c++) {
      const rawH = headerCells[c];
      let base: string;
      if (rawH === null || rawH === undefined || String(rawH) === '') {
        base = emptyHeaderIndex === 0 ? '__EMPTY' : `__EMPTY_${emptyHeaderIndex}`;
        emptyHeaderIndex++;
      } else if (rawH instanceof Date) {
        base = formatExcelDateValue(rawH);
      } else {
        base = String(rawH);
      }

      let finalName = base;
      if (usedHeaderNames.has(finalName)) {
        let nextIdx = (dupCounters.get(base) ?? 0) + 1;
        while (usedHeaderNames.has(`${base}_${nextIdx}`)) {
          nextIdx++;
        }
        dupCounters.set(base, nextIdx);
        finalName = `${base}_${nextIdx}`;
      }
      usedHeaderNames.add(finalName);
      rawColumns.push(finalName);
    }

    // Drop completely blank ghost rows (frequent in WPS styled sheets)
    const nonEmptyDataRows = aoaRows
      .slice(1)
      .filter((rowArr) => rowArr.some((val) => !isEmptyCellVal(val)));

    // Drop phantom __EMPTY or blank-header columns that hold no real data across all rows
    const keptColIndices: number[] = [];
    const columns: string[] = [];
    if (nonEmptyDataRows.length > 0) {
      for (let c = 0; c < rawColumns.length; c++) {
        const col = rawColumns[c];
        const isPhantomHeader = col.trim() === '' || /^__EMPTY(?:_\d+)?$/.test(col);
        if (
          !isPhantomHeader ||
          nonEmptyDataRows.some((rowArr) => !isEmptyCellVal(rowArr[c]))
        ) {
          keptColIndices.push(c);
          columns.push(col);
        }
      }
    }

    const rows = nonEmptyDataRows.map((rowArr) => {
      const normalized: Record<string, unknown> = {};
      for (let i = 0; i < keptColIndices.length; i++) {
        const colIdx = keptColIndices[i];
        const key = columns[i];
        const rawVal = colIdx < rowArr.length ? rowArr[colIdx] : null;
        const val =
          rawVal instanceof Date
            ? formatExcelDateValue(rawVal)
            : coerceRawStrings
              ? coerceDelimitedCell(rawVal)
              : rawVal;
        Object.defineProperty(normalized, key, {
          value: val,
          enumerable: true,
          writable: true,
          configurable: true,
        });
      }
      return normalized;
    });

    return {
      name: sheetName,
      rows,
      columns,
    };
  });

  return {
    fileName,
    fileSize,
    sheets,
    quoteWarning,
  };
}

export function parseDelimitedTextToWorkbook(
  rawText: string,
  delimiter: 'auto' | ',' | ';' | '\t' = 'auto',
  fileName = 'pasted-table.csv'
): ParsedWorkbook {
  const cleaned = rawText.charCodeAt(0) === 0xfeff ? rawText.slice(1) : rawText;
  if (!cleaned.trim()) {
    return {
      fileName,
      fileSize: 0,
      sheets: [],
      quoteWarning: null,
    };
  }
  const fs = delimiter === 'auto' ? detectDelimitedSeparator(cleaned) : delimiter;
  const quoteDiag = detectMalformedCsvQuotes(cleaned, fs);
  const workbook = XLSX.read(cleaned, {
    type: 'string',
    raw: true,
    FS: fs,
  });
  return buildParsedWorkbook(
    workbook,
    fileName,
    new TextEncoder().encode(cleaned).byteLength,
    true,
    quoteDiag.hasUnclosedQuote ? quoteDiag : null
  );
}

export function parseWorkbookArrayBuffer(
  buffer: ArrayBuffer | Uint8Array,
  fileName = 'workbook.xlsx',
  fileSize?: number
): ParsedWorkbook {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const isCsvLike = /\.(csv|tsv)$/i.test(fileName);

  assertValidSpreadsheetBytes(bytes, isCsvLike, fileName);

  if (isCsvLike) {
    const text = decodeCsvBytesWithFallback(bytes);
    const fs = detectDelimitedSeparator(text);
    const quoteDiag = detectMalformedCsvQuotes(text, fs);
    const workbook = XLSX.read(text, {
      type: 'string',
      raw: true,
      FS: fs,
    });
    return buildParsedWorkbook(
      workbook,
      fileName,
      fileSize ?? bytes.byteLength,
      true,
      quoteDiag.hasUnclosedQuote ? quoteDiag : null
    );
  }

  const workbook = XLSX.read(bytes, {
    type: 'array',
    cellDates: true,
  });
  return buildParsedWorkbook(workbook, fileName, fileSize ?? bytes.byteLength);
}

export async function parseWorkbookFile(file: File): Promise<ParsedWorkbook> {
  const buffer = await file.arrayBuffer();
  return parseWorkbookArrayBuffer(buffer, file.name, file.size);
}

const FORBIDDEN_PROTO_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function restoreSerializedJsonValue(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
    (trimmed.startsWith('[') && trimmed.endsWith(']'))
  ) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (parsed !== null && typeof parsed === 'object') {
        return parsed;
      }
    } catch {
      // Keep original string if not valid JSON
    }
  }
  return value;
}

function setSafeObjectProp(
  target: Record<string, unknown>,
  key: string,
  value: unknown
): void {
  Object.defineProperty(target, key, {
    value,
    enumerable: true,
    writable: true,
    configurable: true,
  });
}

/**
 * Finds dotted-key prefix conflicts where a record has BOTH a non-null scalar value
 * at path `k` (e.g. `user = "Tom"`) AND a descendant key `k.*` (e.g. `user.id = 1`).
 */
export function detectUnflattenPathConflicts(
  rows: Record<string, unknown>[]
): string[] {
  const conflicts = new Set<string>();
  const sampleLimit = Math.min(rows.length, 500);
  for (let i = 0; i < sampleLimit; i++) {
    const rec = rows[i];
    const keys = Object.keys(rec);
    for (const key of keys) {
      const val = rec[key];
      if (val === null || val === undefined || val === '') continue;
      const prefix = `${key}.`;
      if (keys.some((other) => other.startsWith(prefix))) {
        conflicts.add(key);
      }
    }
  }
  return Array.from(conflicts);
}

export function unflattenRecord(record: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  const entries = Object.entries(record);

  // Pre-detect scalar-vs-object prefix conflicts (e.g. `user: "Tom"` AND `user.id: 1`)
  // so BOTH values are preserved losslessly regardless of column order!
  const conflictedPrefixes = new Set<string>();
  const allKeys = entries.map(([k]) => k);
  for (const [k, rawV] of entries) {
    const restored = restoreSerializedJsonValue(rawV);
    if (restored === null || restored === undefined || restored === '') continue;
    if (isPlainObject(restored)) continue;
    const prefix = `${k}.`;
    if (allKeys.some((other) => other.startsWith(prefix))) {
      conflictedPrefixes.add(k);
    }
  }

  for (const [flatKey, rawValue] of entries) {
    const value = restoreSerializedJsonValue(rawValue);

    // If this key is part of a scalar-vs-nested conflict, keep it verbatim as a literal key
    let hitsConflict = conflictedPrefixes.has(flatKey);
    if (!hitsConflict && conflictedPrefixes.size > 0) {
      for (const prefix of conflictedPrefixes) {
        if (flatKey.startsWith(`${prefix}.`)) {
          hitsConflict = true;
          break;
        }
      }
    }
    if (hitsConflict) {
      if (!FORBIDDEN_PROTO_KEYS.has(flatKey)) {
        setSafeObjectProp(result, flatKey, value);
      }
      continue;
    }

    const parts = flatKey.split('.');
    if (parts.length === 1) {
      if (!FORBIDDEN_PROTO_KEYS.has(flatKey)) {
        if (value === null && Object.hasOwn(result, flatKey) && isPlainObject(result[flatKey])) {
          continue;
        }
        setSafeObjectProp(result, flatKey, value);
      }
      continue;
    }

    let cursor: Record<string, unknown> = result;
    let blocked = false;
    for (let i = 0; i < parts.length - 1; i++) {
      const segment = parts[i];
      if (FORBIDDEN_PROTO_KEYS.has(segment)) {
        blocked = true;
        break;
      }
      if (!Object.hasOwn(cursor, segment) || !isPlainObject(cursor[segment])) {
        setSafeObjectProp(cursor, segment, {});
      }
      cursor = cursor[segment] as Record<string, unknown>;
    }
    const leafKey = parts[parts.length - 1];
    if (!blocked && !FORBIDDEN_PROTO_KEYS.has(leafKey)) {
      if (value === null && Object.hasOwn(cursor, leafKey) && isPlainObject(cursor[leafKey])) {
        continue;
      }
      setSafeObjectProp(cursor, leafKey, value);
    }
  }

  return result;
}

export function workbookToJsonString(
  workbook: ParsedWorkbook,
  selectedSheet: string,
  options: {
    pretty: boolean;
    indent: 2 | 4;
    unflatten: boolean;
  }
): string {
  const transformRows = (rows: Record<string, unknown>[]) =>
    options.unflatten ? rows.map(unflattenRecord) : rows;

  let payload: unknown;
  if (selectedSheet === '__ALL__') {
    const map: Record<string, Record<string, unknown>[]> = {};
    for (const sheet of workbook.sheets) {
      map[sheet.name] = transformRows(sheet.rows);
    }
    payload = map;
  } else {
    const sheet = workbook.sheets.find((s) => s.name === selectedSheet) ?? workbook.sheets[0];
    payload = sheet ? transformRows(sheet.rows) : [];
  }

  return options.pretty
    ? JSON.stringify(payload, null, options.indent)
    : JSON.stringify(payload);
}

import {
  AlertTriangle,
  ArrowLeftRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronsLeft,
  ChevronsRight,
  ClipboardPaste,
  Download,
  FileSpreadsheet,
  FileUp,
  GitCompareArrows,
  KeyRound,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { Translations } from '../i18n/translations';
import type { ParsedWorkbook } from '../types';
import {
  detectMalformedCsvQuotes,
  parseDelimitedTextToWorkbook,
  parseWorkbookFile,
} from '../utils/excelJson';
import { formatBytes } from '../utils/fileHelpers';
import {
  DEFAULT_TABLE_DIFF_OPTIONS,
  SAMPLE_DIFF_A_CSV,
  SAMPLE_DIFF_B_CSV,
  diffTables,
  exportDiffAuditWorkbook,
  exportDiffChangesCsv,
  formatCellForDisplay,
  suggestKeyColumns,
  type DiffRowResult,
  type SimpleTableInput,
  type TableDiffOptions,
} from '../utils/tableDiff';

interface ExcelDiffToolProps {
  t: Translations;
  onToast: (message: string, type?: 'info' | 'error') => void;
}

type FilterTab = 'all' | 'diffs' | 'modified' | 'only_in_a' | 'only_in_b' | 'duplicates' | 'unchanged';

interface SideSourceState {
  mode: 'file' | 'paste';
  pasteText: string;
  workbook: ParsedWorkbook | null;
  selectedSheet: string;
  label: string;
  error?: string | null;
}

function createInitialSide(csvText: string, label: string): SideSourceState {
  const wb = parseDelimitedTextToWorkbook(csvText, 'auto', label);
  return {
    mode: 'paste',
    pasteText: csvText,
    workbook: wb,
    selectedSheet: wb.sheets[0]?.name ?? '',
    label,
    error: null,
  };
}

function getActiveTable(side: SideSourceState): SimpleTableInput {
  if (!side.workbook || side.workbook.sheets.length === 0) {
    return { columns: [], rows: [] };
  }
  const sheet =
    side.workbook.sheets.find((s) => s.name === side.selectedSheet) ??
    side.workbook.sheets[0];
  return sheet ? { columns: sheet.columns, rows: sheet.rows } : { columns: [], rows: [] };
}

export function ExcelDiffTool({ t, onToast }: ExcelDiffToolProps) {
  const [sideA, setSideA] = useState<SideSourceState>(() =>
    createInitialSide(SAMPLE_DIFF_A_CSV, 'erp-baseline.csv')
  );
  const [sideB, setSideB] = useState<SideSourceState>(() =>
    createInitialSide(SAMPLE_DIFF_B_CSV, 'warehouse-export.csv')
  );

  const tableA = useMemo(() => getActiveTable(sideA), [sideA]);
  const tableB = useMemo(() => getActiveTable(sideB), [sideB]);

  const sharedColumns = useMemo(() => {
    const bSet = new Set(tableB.columns);
    return tableA.columns.filter((c) => bSet.has(c));
  }, [tableA.columns, tableB.columns]);

  // Explicit user key override; null means auto-suggest based on shared columns
  const [customKeyColumns, setCustomKeyColumns] = useState<string[] | null>(null);
  const [trimWhitespace, setTrimWhitespace] = useState<boolean>(
    DEFAULT_TABLE_DIFF_OPTIONS.trimWhitespace
  );
  const [ignoreCase, setIgnoreCase] = useState<boolean>(
    DEFAULT_TABLE_DIFF_OPTIONS.ignoreCase
  );
  const [normalizeNumericStrings, setNormalizeNumericStrings] = useState<boolean>(
    DEFAULT_TABLE_DIFF_OPTIONS.normalizeNumericStrings
  );
  const [ignoreEmptyVsNull, setIgnoreEmptyVsNull] = useState<boolean>(
    DEFAULT_TABLE_DIFF_OPTIONS.ignoreEmptyVsNull
  );
  const [includeAddedRemovedColumns, setIncludeAddedRemovedColumns] = useState<boolean>(false);

  const quoteWarningA = useMemo(() => {
    if (sideA.mode === 'paste' && sideA.pasteText.trim()) {
      return detectMalformedCsvQuotes(sideA.pasteText);
    }
    return (
      sideA.workbook?.quoteWarning ?? {
        hasUnclosedQuote: false,
        firstMalformedLine: null,
      }
    );
  }, [sideA.mode, sideA.pasteText, sideA.workbook]);

  const quoteWarningB = useMemo(() => {
    if (sideB.mode === 'paste' && sideB.pasteText.trim()) {
      return detectMalformedCsvQuotes(sideB.pasteText);
    }
    return (
      sideB.workbook?.quoteWarning ?? {
        hasUnclosedQuote: false,
        firstMalformedLine: null,
      }
    );
  }, [sideB.mode, sideB.pasteText, sideB.workbook]);

  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(50);
  const [showInputs, setShowInputs] = useState<boolean>(true);
  const [dragSide, setDragSide] = useState<'a' | 'b' | null>(null);

  const fileInputARef = useRef<HTMLInputElement | null>(null);
  const fileInputBRef = useRef<HTMLInputElement | null>(null);

  const effectiveKeyColumns = useMemo(() => {
    if (customKeyColumns !== null) {
      return customKeyColumns.filter((col) => sharedColumns.includes(col));
    }
    return suggestKeyColumns(tableA, tableB);
  }, [customKeyColumns, sharedColumns, tableA, tableB]);

  const diffOptions: TableDiffOptions = useMemo(
    () => ({
      keyColumns: effectiveKeyColumns,
      trimWhitespace,
      ignoreCase,
      normalizeNumericStrings,
      ignoreEmptyVsNull,
      includeAddedRemovedColumns,
    }),
    [
      effectiveKeyColumns,
      trimWhitespace,
      ignoreCase,
      normalizeNumericStrings,
      ignoreEmptyVsNull,
      includeAddedRemovedColumns,
    ]
  );

  const hasSideLoadError = Boolean(sideA.error || sideB.error);

  const diffResult = useMemo(
    () =>
      hasSideLoadError
        ? diffTables({ columns: [], rows: [] }, { columns: [], rows: [] }, diffOptions)
        : diffTables(tableA, tableB, diffOptions),
    [hasSideLoadError, tableA, tableB, diffOptions]
  );

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return diffResult.rows.filter((row) => {
      if (filterTab === 'diffs' && row.status === 'unchanged' && !row.duplicateInA && !row.duplicateInB) {
        return false;
      }
      if (filterTab === 'modified' && row.status !== 'modified') return false;
      if (filterTab === 'only_in_a' && row.status !== 'only_in_a') return false;
      if (filterTab === 'only_in_b' && row.status !== 'only_in_b') return false;
      if (filterTab === 'unchanged' && row.status !== 'unchanged') return false;
      if (filterTab === 'duplicates' && !row.duplicateInA && !row.duplicateInB) return false;

      if (!q) return true;
      if (row.keyDisplay.toLowerCase().includes(q)) return true;
      for (const cell of row.changedCells) {
        if (
          cell.column.toLowerCase().includes(q) ||
          cell.displayA.toLowerCase().includes(q) ||
          cell.displayB.toLowerCase().includes(q)
        ) {
          return true;
        }
      }
      const inspectRow = row.rowA ?? row.rowB;
      if (inspectRow) {
        for (const val of Object.values(inspectRow)) {
          if (formatCellForDisplay(val).toLowerCase().includes(q)) return true;
        }
      }
      return false;
    });
  }, [diffResult.rows, filterTab, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);

  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredRows.slice(start, start + pageSize);
  }, [filteredRows, safePage, pageSize]);

  const handleUploadFile = async (side: 'a' | 'b', file: File) => {
    const setSideError = (msg: string) => {
      const failedState: SideSourceState = {
        mode: 'file',
        pasteText: '',
        workbook: null,
        selectedSheet: '',
        label: file.name,
        error: msg,
      };
      if (side === 'a') setSideA(failedState);
      else setSideB(failedState);
      setCustomKeyColumns(null);
      setPage(1);
      onToast(msg, 'error');
    };

    if (!/\.(xlsx|xls|csv|tsv)$/i.test(file.name)) {
      setSideError(t.toastInvalidSpreadsheetExt);
      return;
    }
    try {
      const parsed = await parseWorkbookFile(file);
      if (parsed.sheets.length === 0) {
        setSideError(t.toastNoValidSheets);
        return;
      }
      const nextState: SideSourceState = {
        mode: 'file',
        pasteText: '',
        workbook: parsed,
        selectedSheet: parsed.sheets[0].name,
        label: file.name,
        error: null,
      };
      if (side === 'a') setSideA(nextState);
      else setSideB(nextState);
      setCustomKeyColumns(null);
      setPage(1);
      onToast(t.toastParsedWorkbook(parsed.fileName, parsed.sheets.length), 'info');
    } catch (err) {
      setSideError(
        t.toastParseWorkbookFailed(err instanceof Error ? err.message : undefined)
      );
    }
  };

  const handlePasteChange = (side: 'a' | 'b', text: string) => {
    const label = side === 'a' ? 'pasted-table-a.csv' : 'pasted-table-b.csv';
    const wb = text.trim() ? parseDelimitedTextToWorkbook(text, 'auto', label) : null;
    const nextState: SideSourceState = {
      mode: 'paste',
      pasteText: text,
      workbook: wb,
      selectedSheet: wb?.sheets[0]?.name ?? '',
      label,
      error: null,
    };
    if (side === 'a') setSideA(nextState);
    else setSideB(nextState);
    setCustomKeyColumns(null);
    setPage(1);
  };

  const handleToggleKeyColumn = (col: string) => {
    const current = effectiveKeyColumns;
    const next = current.includes(col)
      ? current.filter((c) => c !== col)
      : [...current, col];
    setCustomKeyColumns(next);
    setPage(1);
  };

  const handleLoadDemo = () => {
    setSideA(createInitialSide(SAMPLE_DIFF_A_CSV, 'erp-baseline.csv'));
    setSideB(createInitialSide(SAMPLE_DIFF_B_CSV, 'warehouse-export.csv'));
    setCustomKeyColumns(null);
    setTrimWhitespace(true);
    setIgnoreCase(false);
    setNormalizeNumericStrings(true);
    setIgnoreEmptyVsNull(true);
    setFilterTab('all');
    setSearchQuery('');
    setPage(1);
    onToast(t.diffDemoLoaded, 'info');
  };

  const handleSwapSides = () => {
    setSideA(sideB);
    setSideB(sideA);
    setPage(1);
  };

  const handleClearBoth = () => {
    const empty: SideSourceState = {
      mode: 'paste',
      pasteText: '',
      workbook: null,
      selectedSheet: '',
      label: '',
      error: null,
    };
    setSideA(empty);
    setSideB(empty);
    setCustomKeyColumns(null);
    setSearchQuery('');
    setPage(1);
  };

  const handleExportXlsx = () => {
    if (hasSideLoadError || diffResult.rows.length === 0) {
      onToast(t.toastNoTableData, 'error');
      return;
    }
    const filename = exportDiffAuditWorkbook(
      diffResult,
      'snapkitlab-reconciliation-audit',
      sideA.label || 'Table A',
      sideB.label || 'Table B'
    );
    onToast(t.toastExported(filename), 'info');
  };

  const handleExportCsv = () => {
    if (hasSideLoadError || diffResult.rows.length === 0) {
      onToast(t.toastNoTableData, 'error');
      return;
    }
    const filename = exportDiffChangesCsv(diffResult, 'snapkitlab-reconciliation-changes');
    onToast(t.toastExported(filename), 'info');
  };

  const { summary } = diffResult;
  const totalDiffCount =
    summary.modifiedCount + summary.onlyInACount + summary.onlyInBCount;
  const duplicateRowCount = useMemo(
    () => diffResult.rows.filter((r) => r.duplicateInA || r.duplicateInB).length,
    [diffResult.rows]
  );
  const addedColSet = useMemo(() => new Set(summary.addedColumns), [summary.addedColumns]);
  const removedColSet = useMemo(() => new Set(summary.removedColumns), [summary.removedColumns]);

  const renderStatusBadge = (row: DiffRowResult) => {
    const baseStyle =
      row.status === 'modified'
        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
        : row.status === 'only_in_a'
          ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
          : row.status === 'only_in_b'
            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
            : 'bg-slate-200/70 text-slate-600 dark:bg-white/10 dark:text-slate-400';

    const label =
      row.status === 'modified'
        ? t.diffStatusModified
        : row.status === 'only_in_a'
          ? t.diffStatusOnlyA
          : row.status === 'only_in_b'
            ? t.diffStatusOnlyB
            : t.diffStatusUnchanged;

    return (
      <div className="flex flex-wrap items-center gap-1">
        <span className={`inline-flex rounded px-1.5 py-0.5 text-[10px] font-semibold ${baseStyle}`}>
          {label}
        </span>
        {(row.duplicateInA || row.duplicateInB) && (
          <span
            className="inline-flex rounded bg-violet-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-violet-700 dark:text-violet-300"
            title={t.diffDuplicateTooltip}
          >
            DUP
          </span>
        )}
      </div>
    );
  };

  const renderCell = (row: DiffRowResult, col: string) => {
    const changed = row.changedCells.find((c) => c.column === col);
    if (changed) {
      return (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded bg-rose-500/12 px-1 py-0.5 text-rose-700 line-through dark:text-rose-300">
            {changed.displayA || '∅'}
          </span>
          <span className="text-slate-400">→</span>
          <span className="rounded bg-emerald-500/15 px-1 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300">
            {changed.displayB || '∅'}
          </span>
        </div>
      );
    }

    const raw =
      row.status === 'only_in_a'
        ? row.rowA && Object.hasOwn(row.rowA, col)
          ? row.rowA[col]
          : null
        : row.status === 'only_in_b'
          ? row.rowB && Object.hasOwn(row.rowB, col)
            ? row.rowB[col]
            : null
          : addedColSet.has(col)
            ? row.rowB && Object.hasOwn(row.rowB, col)
              ? row.rowB[col]
              : null
            : row.rowA && Object.hasOwn(row.rowA, col)
              ? row.rowA[col]
              : null;

    if (raw === null || raw === undefined || raw === '') {
      return <span className="text-slate-400 italic dark:text-slate-600">∅</span>;
    }
    return <span className="text-slate-700 dark:text-slate-300">{formatCellForDisplay(raw)}</span>;
  };

  const renderInputCard = (side: 'a' | 'b', state: SideSourceState, table: SimpleTableInput) => {
    const isA = side === 'a';
    const accentBadge = isA
      ? 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/25'
      : 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25';
    const fileRef = isA ? fileInputARef : fileInputBRef;

    return (
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragSide(side);
        }}
        onDragLeave={() => setDragSide((prev) => (prev === side ? null : prev))}
        onDrop={(e) => {
          e.preventDefault();
          setDragSide(null);
          const file = e.dataTransfer.files?.[0];
          if (file) void handleUploadFile(side, file);
        }}
        className={`flex flex-col rounded-xl border bg-[var(--bg-surface)] shadow-xs transition-colors ${
          dragSide === side
            ? 'border-indigo-500 bg-indigo-500/5'
            : 'border-[var(--border-subtle)]'
        }`}
      >
        <input
          ref={fileRef}
          type="file"
          accept=".xlsx,.xls,.csv,.tsv"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleUploadFile(side, file);
            e.target.value = '';
          }}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-slate-50/80 px-3 py-2 dark:bg-[#0e1117]">
          <div className="flex min-w-0 items-center gap-2">
            <span className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold ${accentBadge}`}>
              {isA ? t.diffTableALabel : t.diffTableBLabel}
            </span>
            <span className="truncate font-mono text-xs font-medium text-slate-700 dark:text-slate-200">
              {state.label || (isA ? 'baseline.xlsx' : 'target.xlsx')}
            </span>
            {table.rows.length > 0 && (
              <span className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-[10px] text-slate-600 dark:bg-white/10 dark:text-slate-300">
                {t.rowsUnit(table.rows.length)} · {t.colsUnit(table.columns.length)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {state.workbook && state.workbook.sheets.length > 1 && (
              <select
                value={state.selectedSheet}
                onChange={(e) => {
                  const sheetName = e.target.value;
                  if (isA) setSideA((prev) => ({ ...prev, selectedSheet: sheetName }));
                  else setSideB((prev) => ({ ...prev, selectedSheet: sheetName }));
                  setCustomKeyColumns(null);
                  setPage(1);
                }}
                aria-label="Sheet"
                className="rounded-md border border-[var(--border-subtle)] bg-white px-2 py-0.5 font-mono text-[11px] text-slate-700 dark:bg-[#161a23] dark:text-slate-200"
              >
                {state.workbook.sheets.map((sh) => (
                  <option key={sh.name} value={sh.name}>
                    {sh.name} ({sh.rows.length})
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:border-indigo-400/50 hover:text-indigo-600 dark:bg-white/[0.04] dark:text-slate-200 dark:hover:text-indigo-300"
            >
              <FileUp className="h-3 w-3" />
              <span>{t.diffUploadBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (isA) setSideA((prev) => ({ ...prev, mode: prev.mode === 'paste' ? 'file' : 'paste' }));
                else setSideB((prev) => ({ ...prev, mode: prev.mode === 'paste' ? 'file' : 'paste' }));
              }}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                state.mode === 'paste'
                  ? 'border-indigo-500/40 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                  : 'border-[var(--border-subtle)] bg-white text-slate-600 hover:text-slate-900 dark:bg-white/[0.04] dark:text-slate-300'
              }`}
            >
              <ClipboardPaste className="h-3 w-3" />
              <span>{t.diffPasteBtn}</span>
            </button>
          </div>
        </div>

        <div className="p-2.5">
          {state.mode === 'paste' ? (
            <textarea
              value={state.pasteText}
              onChange={(e) => handlePasteChange(side, e.target.value)}
              rows={4}
              placeholder={t.diffPastePlaceholder}
              spellCheck={false}
              className="w-full resize-y rounded-lg border border-[var(--border-subtle)] bg-slate-50/70 p-2 font-mono text-[11px] leading-relaxed text-slate-800 outline-none focus:border-indigo-500 dark:bg-[#0b0e14] dark:text-slate-200"
            />
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-[var(--border-subtle)] bg-slate-50/60 px-4 py-5 text-center transition-colors hover:border-indigo-500/50 dark:bg-black/20"
            >
              <FileSpreadsheet className="h-6 w-6 text-emerald-500" />
              {state.workbook ? (
                <>
                  <span className="font-mono text-xs font-semibold text-slate-800 dark:text-slate-100">
                    {state.workbook.fileName} ({formatBytes(state.workbook.fileSize)})
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t.diffDropReplaceHint}
                  </span>
                </>
              ) : (
                <>
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                    {t.diffDropZoneTitle}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t.diffDropZoneHint}
                  </span>
                </>
              )}
            </button>
          )}
          {state.error && (
            <div
              role="alert"
              className="mt-2 flex items-start gap-2 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-1.5 text-xs text-rose-700 dark:text-rose-300"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{state.error}</span>
            </div>
          )}
          {(isA ? quoteWarningA : quoteWarningB).hasUnclosedQuote && (
            <div
              role="status"
              className="mt-2 flex items-start gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 text-xs font-medium text-amber-800 dark:text-amber-300"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                {t.csvMalformedQuoteWarningForSide(
                  isA ? t.diffTableALabel : t.diffTableBLabel,
                  (isA ? quoteWarningA : quoteWarningB).firstMalformedLine
                )}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Top Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <GitCompareArrows className="h-3.5 w-3.5" />
            <span>{t.diffWorkbenchTitle}</span>
          </div>

          <button
            type="button"
            onClick={handleLoadDemo}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-indigo-500/30 bg-indigo-500/8 px-2.5 py-1 text-[11px] font-medium text-indigo-700 transition-colors hover:bg-indigo-500/15 dark:text-indigo-300"
          >
            <Sparkles className="h-3 w-3" />
            <span>{t.diffLoadDemoBtn}</span>
          </button>

          <button
            type="button"
            onClick={handleSwapSides}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-slate-50/70 px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
          >
            <ArrowLeftRight className="h-3 w-3" />
            <span>{t.diffSwapBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowInputs((prev) => !prev)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-slate-50/70 px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
          >
            {showInputs ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            <span>{showInputs ? t.diffHideInputs : t.diffShowInputs}</span>
          </button>

          <button
            type="button"
            onClick={handleClearBoth}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-slate-50/70 px-2 py-1 text-[11px] font-medium text-slate-500 transition-colors hover:text-rose-600 dark:bg-white/[0.03] dark:text-slate-400 dark:hover:text-rose-400"
          >
            <Trash2 className="h-3 w-3" />
            <span>{t.actionClear}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportXlsx}
            disabled={hasSideLoadError || diffResult.rows.length === 0}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>{t.diffExportAuditXlsx}</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={hasSideLoadError || diffResult.rows.length === 0}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/[0.12]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t.diffExportChangesCsv}</span>
          </button>
        </div>
      </div>

      {/* Dual Table Input Cards */}
      {showInputs && (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {renderInputCard('a', sideA, tableA)}
          {renderInputCard('b', sideB, tableB)}
        </div>
      )}

      {/* Key Columns + Dirty-Data Normalization Rules */}
      <div className="flex flex-col gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <KeyRound className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
            <span>{t.diffKeyLabel}</span>
          </span>

          <button
            type="button"
            onClick={() => {
              setCustomKeyColumns([]);
              setPage(1);
            }}
            className={`cursor-pointer rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium transition-colors ${
              effectiveKeyColumns.length === 0
                ? 'border-indigo-500/50 bg-indigo-500/15 text-indigo-700 dark:text-indigo-200'
                : 'border-[var(--border-subtle)] bg-slate-50/70 text-slate-600 hover:text-slate-900 dark:bg-white/[0.03] dark:text-slate-400'
            }`}
          >
            {t.diffRowIndexMode}
          </button>

          {sharedColumns.map((col) => {
            const active = effectiveKeyColumns.includes(col);
            return (
              <button
                key={col}
                type="button"
                onClick={() => handleToggleKeyColumn(col)}
                className={`cursor-pointer rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium transition-colors ${
                  active
                    ? 'border-indigo-500/50 bg-indigo-500/15 text-indigo-700 dark:text-indigo-200'
                    : 'border-[var(--border-subtle)] bg-slate-50/70 text-slate-600 hover:border-indigo-400/40 hover:text-slate-900 dark:bg-white/[0.03] dark:text-slate-300'
                }`}
              >
                {active ? `✓ ${col}` : col}
              </button>
            );
          })}

          {sharedColumns.length === 0 && (tableA.columns.length > 0 || tableB.columns.length > 0) && (
            <span className="text-[11px] text-amber-600 dark:text-amber-400">
              {t.diffNoSharedCols}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {t.diffDirtyRulesLabel}
          </span>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-slate-50/70 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:bg-white/[0.03] dark:text-slate-300">
            <input
              type="checkbox"
              checked={trimWhitespace}
              onChange={(e) => {
                setTrimWhitespace(e.target.checked);
                setPage(1);
              }}
              className="h-3.5 w-3.5 rounded accent-indigo-500"
            />
            <span>{t.diffRuleTrimNbsp}</span>
          </label>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-slate-50/70 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:bg-white/[0.03] dark:text-slate-300">
            <input
              type="checkbox"
              checked={normalizeNumericStrings}
              onChange={(e) => {
                setNormalizeNumericStrings(e.target.checked);
                setPage(1);
              }}
              className="h-3.5 w-3.5 rounded accent-indigo-500"
            />
            <span>{t.diffRuleNumericStrings}</span>
          </label>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-slate-50/70 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:bg-white/[0.03] dark:text-slate-300">
            <input
              type="checkbox"
              checked={ignoreCase}
              onChange={(e) => {
                setIgnoreCase(e.target.checked);
                setPage(1);
              }}
              className="h-3.5 w-3.5 rounded accent-indigo-500"
            />
            <span>{t.diffRuleIgnoreCase}</span>
          </label>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-slate-50/70 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:bg-white/[0.03] dark:text-slate-300">
            <input
              type="checkbox"
              checked={ignoreEmptyVsNull}
              onChange={(e) => {
                setIgnoreEmptyVsNull(e.target.checked);
                setPage(1);
              }}
              className="h-3.5 w-3.5 rounded accent-indigo-500"
            />
            <span>{t.diffRuleEmptyNull}</span>
          </label>

          {(summary.addedColumns.length > 0 || summary.removedColumns.length > 0) && (
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-800 dark:text-amber-300">
              <input
                type="checkbox"
                checked={includeAddedRemovedColumns || sharedColumns.length === 0}
                disabled={sharedColumns.length === 0}
                onChange={(e) => {
                  setIncludeAddedRemovedColumns(e.target.checked);
                  setPage(1);
                }}
                className="h-3.5 w-3.5 rounded accent-amber-500"
              />
              <span>{t.diffRuleIncludeExtraCols}</span>
            </label>
          )}
        </div>
      </div>

      {/* Results Table Section */}
      <section className="flex flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-sm">
        {/* Filter Tabs + Search */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-slate-50/80 px-3 py-2 dark:bg-[#0e1117]">
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
            {(
              [
                { id: 'all', label: t.diffFilterAll, count: diffResult.rows.length, activeCls: 'bg-slate-800 text-white dark:bg-white dark:text-slate-900' },
                { id: 'diffs', label: t.diffFilterOnlyDiffs, count: totalDiffCount, activeCls: 'bg-indigo-600 text-white' },
                { id: 'modified', label: t.diffStatusModified, count: summary.modifiedCount, activeCls: 'bg-amber-600 text-white' },
                { id: 'only_in_a', label: t.diffStatusOnlyA, count: summary.onlyInACount, activeCls: 'bg-rose-600 text-white' },
                { id: 'only_in_b', label: t.diffStatusOnlyB, count: summary.onlyInBCount, activeCls: 'bg-emerald-600 text-white' },
                { id: 'duplicates', label: t.diffFilterDuplicates, count: duplicateRowCount, activeCls: 'bg-violet-600 text-white' },
                { id: 'unchanged', label: t.diffStatusUnchanged, count: summary.unchangedCount, activeCls: 'bg-slate-600 text-white' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setFilterTab(tab.id);
                  setPage(1);
                }}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 font-medium transition-colors ${
                  filterTab === tab.id
                    ? tab.activeCls
                    : 'bg-slate-200/70 text-slate-700 hover:bg-slate-200 dark:bg-white/[0.06] dark:text-slate-300 dark:hover:bg-white/[0.12]'
                }`}
              >
                <span>{tab.label}</span>
                <span className="opacity-80">{tab.count}</span>
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder={t.diffSearchPlaceholder}
              className="w-52 rounded-lg border border-[var(--border-subtle)] bg-white py-1 pr-2.5 pl-8 text-xs text-slate-800 outline-none focus:border-indigo-500 dark:bg-[#161a23] dark:text-slate-100"
            />
          </div>
        </div>

        {/* Dirty-Data & Schema Diagnostics Ribbon */}
        {(summary.dirtyCellsCleaned > 0 ||
          summary.normalizedNumericMatches > 0 ||
          summary.duplicateKeysACount + summary.duplicateKeysBCount > 0 ||
          summary.addedColumns.length > 0 ||
          summary.removedColumns.length > 0 ||
          summary.emptyKeyRowCount > 0 ||
          (sharedColumns.length === 0 && tableA.columns.length > 0 && tableB.columns.length > 0) ||
          quoteWarningA.hasUnclosedQuote ||
          quoteWarningB.hasUnclosedQuote) && (
          <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-subtle)] bg-indigo-500/[0.04] px-3 py-1.5 font-mono text-[11px]">
            {sharedColumns.length === 0 && tableA.columns.length > 0 && tableB.columns.length > 0 && (
              <span
                role="status"
                className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-2 py-0.5 font-sans text-xs font-semibold text-amber-800 dark:text-amber-300"
              >
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                {t.diffNoSharedColsBanner}
              </span>
            )}
            {summary.emptyKeyRowCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-700 dark:text-amber-300">
                <AlertTriangle className="h-3 w-3" />
                {t.diffEmptyKeyWarning(summary.emptyKeyRowCount)}
              </span>
            )}
            {quoteWarningA.hasUnclosedQuote && (
              <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-800 dark:text-amber-300">
                <AlertTriangle className="h-3 w-3 shrink-0" />
                {t.csvMalformedQuoteWarningForSide(
                  t.diffTableALabel,
                  quoteWarningA.firstMalformedLine
                )}
              </span>
            )}
            {quoteWarningB.hasUnclosedQuote && (
              <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-800 dark:text-amber-300">
                <AlertTriangle className="h-3 w-3 shrink-0" />
                {t.csvMalformedQuoteWarningForSide(
                  t.diffTableBLabel,
                  quoteWarningB.firstMalformedLine
                )}
              </span>
            )}
            {summary.dirtyCellsCleaned > 0 && (
              <span className="inline-flex items-center gap-1 rounded bg-teal-500/15 px-2 py-0.5 font-semibold text-teal-700 dark:text-teal-300">
                <Sparkles className="h-3 w-3" />
                {t.diffStatDirtyCleaned(summary.dirtyCellsCleaned)}
              </span>
            )}
            {summary.normalizedNumericMatches > 0 && (
              <span className="rounded bg-indigo-500/15 px-2 py-0.5 font-semibold text-indigo-700 dark:text-indigo-300">
                {t.diffStatNumericMatched(summary.normalizedNumericMatches)}
              </span>
            )}
            {summary.duplicateKeysACount + summary.duplicateKeysBCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded bg-violet-500/15 px-2 py-0.5 font-semibold text-violet-700 dark:text-violet-300">
                <AlertTriangle className="h-3 w-3" />
                {t.diffStatDuplicates(
                  summary.duplicateKeysACount,
                  summary.duplicateKeysBCount
                )}
              </span>
            )}
            {summary.addedColumns.length > 0 && (
              <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-emerald-700 dark:text-emerald-300">
                {t.diffStatAddedCols(summary.addedColumns.join(', '))}
              </span>
            )}
            {summary.removedColumns.length > 0 && (
              <span className="rounded bg-rose-500/15 px-2 py-0.5 text-rose-700 dark:text-rose-300">
                {t.diffStatRemovedCols(summary.removedColumns.join(', '))}
              </span>
            )}
            {summary.extraColumnValueCount > 0 && !includeAddedRemovedColumns && sharedColumns.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setIncludeAddedRemovedColumns(true);
                  setPage(1);
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-800 underline decoration-dotted hover:bg-amber-500/25 dark:text-amber-300"
              >
                <AlertTriangle className="h-3 w-3" />
                {t.diffStatExtraColValues(summary.extraColumnValueCount)}
              </button>
            )}
          </div>
        )}

        {/* Diff Data Table */}
        <div className="max-h-[520px] min-h-[280px] overflow-auto">
          {diffResult.rows.length === 0 ? (
            <div className="flex min-h-[240px] flex-col items-center justify-center gap-2 p-6 text-center text-slate-400 dark:text-slate-500">
              <GitCompareArrows className="h-8 w-8 opacity-40" />
              <p className="text-xs">{t.diffEmptyHint}</p>
            </div>
          ) : pagedRows.length === 0 ? (
            <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 p-6 text-center text-slate-400 dark:text-slate-500">
              <p className="text-xs">{t.diffNoMatchFilter}</p>
            </div>
          ) : (
            <table className="w-full border-collapse text-left font-mono text-xs">
              <thead className="sticky top-0 z-10 bg-slate-100 text-slate-700 dark:bg-[#171b24] dark:text-slate-200">
                <tr>
                  <th className="border-b border-r border-[var(--border-subtle)] px-3 py-2 font-semibold whitespace-nowrap">
                    {t.diffColStatus}
                  </th>
                  <th className="border-b border-r border-[var(--border-subtle)] px-3 py-2 font-semibold whitespace-nowrap">
                    {effectiveKeyColumns.length > 0
                      ? effectiveKeyColumns.join(' + ')
                      : t.diffColRow}
                  </th>
                  <th className="border-b border-r border-[var(--border-subtle)] px-2.5 py-2 text-center font-medium whitespace-nowrap text-slate-500">
                    A / B
                  </th>
                  {summary.allColumns.map((col) => {
                    const isAdded = addedColSet.has(col);
                    const isRemoved = removedColSet.has(col);
                    return (
                      <th
                        key={col}
                        className="max-w-[260px] truncate border-b border-r border-[var(--border-subtle)] px-3 py-2 font-semibold whitespace-nowrap"
                        title={col}
                      >
                        <span>{col}</span>
                        {isAdded && (
                          <span className="ml-1.5 rounded bg-emerald-500/15 px-1 py-0.2 text-[9px] text-emerald-700 dark:text-emerald-300">
                            {t.diffColOnlyBBadge}
                          </span>
                        )}
                        {isRemoved && (
                          <span className="ml-1.5 rounded bg-rose-500/15 px-1 py-0.2 text-[9px] text-rose-700 dark:text-rose-300">
                            {t.diffColOnlyABadge}
                          </span>
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {pagedRows.map((row) => {
                  const rowBg =
                    row.status === 'only_in_a'
                      ? 'bg-rose-500/[0.04]'
                      : row.status === 'only_in_b'
                        ? 'bg-emerald-500/[0.04]'
                        : row.status === 'modified'
                          ? 'bg-amber-500/[0.03]'
                          : '';
                  return (
                    <tr
                      key={row.id}
                      className={`${rowBg} hover:bg-indigo-500/[0.05]`}
                    >
                      <td className="border-r border-[var(--border-subtle)] px-3 py-2 whitespace-nowrap">
                        {renderStatusBadge(row)}
                      </td>
                      <td className="border-r border-[var(--border-subtle)] px-3 py-2 font-semibold whitespace-nowrap text-slate-900 dark:text-slate-100">
                        {row.keyDisplay}
                      </td>
                      <td className="border-r border-[var(--border-subtle)] px-2.5 py-2 text-center whitespace-nowrap text-[11px] text-slate-500">
                        {row.rowIndexA ?? '—'} / {row.rowIndexB ?? '—'}
                      </td>
                      {summary.allColumns.map((col) => (
                        <td
                          key={col}
                          className="max-w-[300px] border-r border-[var(--border-subtle)] px-3 py-2 align-top break-words"
                        >
                          {renderCell(row, col)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination Footer */}
        {filteredRows.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-slate-50/80 px-3 py-2 text-xs text-slate-600 dark:bg-[#0e1117] dark:text-slate-400">
            <div className="flex items-center gap-2">
              <span className="font-mono">
                {t.showingRange(
                  (safePage - 1) * pageSize + 1,
                  Math.min(safePage * pageSize, filteredRows.length),
                  filteredRows.length
                )}
              </span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                aria-label={t.perPage}
                className="rounded border border-[var(--border-subtle)] bg-white px-1.5 py-0.5 font-mono text-[11px] text-slate-700 dark:bg-[#161a23] dark:text-slate-200"
              >
                <option value={25}>{t.perPageOption(25)}</option>
                <option value={50}>{t.perPageOption(50)}</option>
                <option value={100}>{t.perPageOption(100)}</option>
              </select>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage(1)}
                aria-label={t.firstPage}
                title={t.firstPage}
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-[var(--border-subtle)] bg-white text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white/[0.04] dark:text-slate-300"
              >
                <ChevronsLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label={t.prevPage}
                title={t.prevPage}
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-[var(--border-subtle)] bg-white text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white/[0.04] dark:text-slate-300"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="px-2 font-mono text-[11px]">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label={t.nextPage}
                title={t.nextPage}
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-[var(--border-subtle)] bg-white text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white/[0.04] dark:text-slate-300"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage(totalPages)}
                aria-label={t.lastPage}
                title={t.lastPage}
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-[var(--border-subtle)] bg-white text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white/[0.04] dark:text-slate-300"
              >
                <ChevronsRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

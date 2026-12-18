import {
  AlertTriangle,
  Braces,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ClipboardPaste,
  Cpu,
  FileSpreadsheet,
  FileUp,
  Layers,
  Minimize2,
  Sparkles,
  Table2,
  Wand2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Translations } from '../i18n/translations';
import type { ParseErrorInfo, ParsedWorkbook, TablePreviewData, ThemeMode } from '../types';
import {
  classifyUnsafePrecisionNumbers,
  detectUnsafePrecisionNumbers,
  stringifyUnsafePrecisionNumbers,
} from '../utils/bigIntGuard';
import {
  SAMPLE_EXCEL_JSON,
  countExcelTruncatedCells,
  countFlattenKeyCollisions,
  detectDelimitedSeparator,
  detectEnvelopeArrayFields,
  detectMalformedCsvQuotes,
  detectUnflattenPathConflicts,
  exportMultiSheetXlsx,
  jsonToTableData,
  parseDelimitedTextToWorkbook,
  parseWorkbookFile,
  recordsToTablePreview,
  workbookToJsonString,
} from '../utils/excelJson';
import {
  downloadTextFile,
  formatBytes,
  sanitizeBaseFilename,
} from '../utils/fileHelpers';
import { detectDuplicateJsonKeys, repairLenientJson } from '../utils/jsonRepair';
import {
  LARGE_FILE_EDITOR_THRESHOLD_BYTES,
  WORKER_OFFLOAD_THRESHOLD_BYTES,
  exportTableOffThread,
  filterPreviewColumns,
  parseJsonTableAsync,
} from '../utils/workerClient';
import { formatJsonString } from '../utils/yamlJson';
import { CodeEditor } from './CodeEditor';
import { ColumnSelector } from './ColumnSelector';
import { PaneToolbar } from './PaneToolbar';

interface JsonExcelConverterProps {
  theme: ThemeMode;
  t: Translations;
  onToast: (message: string, type?: 'info' | 'error') => void;
  initialMode?: 'json-to-excel' | 'excel-to-json';
  primaryExportFormat?: 'xlsx' | 'csv';
}

type ExcelMode = 'json-to-excel' | 'excel-to-json';

const EMPTY_PREVIEW: TablePreviewData = { columns: [], rows: [], rawRowCount: 0 };
const SAMPLE_PASTED_TSV = `id\tname\tuser.city\tactive\n1\tAlice\tTokyo\ttrue\n2\tBob\tBerlin\tfalse\n3\tCharlie\tShanghai\ttrue`;

export function JsonExcelConverter({
  theme,
  t,
  onToast,
  initialMode = 'json-to-excel',
  primaryExportFormat = 'xlsx',
}: JsonExcelConverterProps) {
  const [mode, setMode] = useState<ExcelMode>(initialMode);

  // --- JSON -> Excel state ---
  const [jsonInput, setJsonInput] = useState<string>(SAMPLE_EXCEL_JSON);
  const [largeFileMeta, setLargeFileMeta] = useState<{
    name: string;
    size: number;
    lineCount: number;
    previewLines: string;
  } | null>(null);
  const [flattenNested, setFlattenNested] = useState<boolean>(true);
  const [exportFilename, setExportFilename] = useState<string>('users-export');
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(50);
  const [selectedColumns, setSelectedColumns] = useState<string[] | null>(null);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  const [asyncJsonTable, setAsyncJsonTable] = useState<{
    key: string;
    preview: TablePreviewData;
    error: ParseErrorInfo | null;
  } | null>(null);

  const isLargePayload = jsonInput.length >= WORKER_OFFLOAD_THRESHOLD_BYTES;
  const parseRequestKey = isLargePayload
    ? `${jsonInput.length}:${jsonInput.slice(0, 48)}:${jsonInput.slice(-48)}:${flattenNested}`
    : '';

  const syncTable = useMemo(() => {
    if (isLargePayload) return null;
    return jsonToTableData(jsonInput, flattenNested);
  }, [jsonInput, flattenNested, isLargePayload]);

  useEffect(() => {
    if (!isLargePayload) return;
    let cancelled = false;
    void parseJsonTableAsync(jsonInput, flattenNested).then((res) => {
      if (cancelled) return;
      setAsyncJsonTable({
        key: parseRequestKey,
        preview: res.preview,
        error: res.error,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [jsonInput, flattenNested, isLargePayload, parseRequestKey]);

  const preview: TablePreviewData =
    syncTable?.preview ?? asyncJsonTable?.preview ?? EMPTY_PREVIEW;
  const jsonError: ParseErrorInfo | null =
    syncTable ? syncTable.error : asyncJsonTable?.error ?? null;
  const isWorkerParsing =
    isLargePayload && asyncJsonTable?.key !== parseRequestKey;

  const envelopeArrays = useMemo(() => {
    if (jsonError || preview.rawRowCount !== 1 || isLargePayload) return [];
    return detectEnvelopeArrayFields(jsonInput);
  }, [jsonInput, jsonError, preview.rawRowCount, isLargePayload]);

  const unsafeLongInts = useMemo(() => {
    if (jsonError || isLargePayload) return [];
    return detectUnsafePrecisionNumbers(jsonInput, 10);
  }, [jsonInput, jsonError, isLargePayload]);

  const unsafePrecisionBreakdown = useMemo(
    () => classifyUnsafePrecisionNumbers(unsafeLongInts),
    [unsafeLongInts]
  );

  const duplicateJsonKeys = useMemo(() => {
    if (jsonError || isLargePayload) return [];
    return detectDuplicateJsonKeys(jsonInput, 5);
  }, [jsonInput, jsonError, isLargePayload]);

  const flattenCollisionCount = useMemo(() => {
    if (!flattenNested || jsonError || isLargePayload || preview.rawRowCount === 0) return 0;
    try {
      const parsed: unknown = JSON.parse(
        jsonInput.charCodeAt(0) === 0xfeff ? jsonInput.slice(1) : jsonInput
      );
      const items = Array.isArray(parsed) ? parsed : [parsed];
      return countFlattenKeyCollisions(items);
    } catch {
      return 0;
    }
  }, [flattenNested, jsonError, isLargePayload, jsonInput, preview.rawRowCount]);

  const activeColumns = useMemo(() => {
    if (!selectedColumns) return preview.columns;
    const valid = selectedColumns.filter((c) => preview.columns.includes(c));
    return valid.length > 0 ? valid : preview.columns;
  }, [preview.columns, selectedColumns]);

  const visiblePreview = useMemo(
    () => filterPreviewColumns(preview, activeColumns),
    [preview, activeColumns]
  );

  const excelTruncationInfo = useMemo(
    () => countExcelTruncatedCells(visiblePreview),
    [visiblePreview]
  );

  const totalPages = Math.max(1, Math.ceil(visiblePreview.rawRowCount / pageSize));
  const safePage = Math.min(page, totalPages);

  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return visiblePreview.rows.slice(start, start + pageSize);
  }, [visiblePreview.rows, safePage, pageSize]);

  // --- Excel -> JSON state ---
  const [excelInputSource, setExcelInputSource] = useState<'file' | 'paste'>('file');
  const [pastedDelimitedText, setPastedDelimitedText] = useState<string>('');
  const [workbook, setWorkbook] = useState<ParsedWorkbook | null>(null);
  const [workbookError, setWorkbookError] = useState<string | null>(null);
  const [selectedSheet, setSelectedSheet] = useState<string>('');
  const [excelPretty, setExcelPretty] = useState<boolean>(true);
  const [unflattenKeys, setUnflattenKeys] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isParsingFile, setIsParsingFile] = useState<boolean>(false);
  const excelFileInputRef = useRef<HTMLInputElement | null>(null);

  const pastedDetectedDelimiter = useMemo(
    () => (pastedDelimitedText.trim() ? detectDelimitedSeparator(pastedDelimitedText) : null),
    [pastedDelimitedText]
  );

  const pastedCsvQuoteDiag = useMemo(
    () =>
      pastedDelimitedText.trim()
        ? detectMalformedCsvQuotes(pastedDelimitedText, pastedDetectedDelimiter ?? undefined)
        : { hasUnclosedQuote: false, firstMalformedLine: null },
    [pastedDelimitedText, pastedDetectedDelimiter]
  );

  const pastedWorkbook = useMemo(() => {
    if (!pastedDelimitedText.trim()) return null;
    try {
      const parsed = parseDelimitedTextToWorkbook(pastedDelimitedText, 'auto', 'pasted-table.csv');
      return parsed.sheets.length > 0 ? parsed : null;
    } catch {
      return null;
    }
  }, [pastedDelimitedText]);

  const activeWorkbook = excelInputSource === 'paste' ? pastedWorkbook : workbook;
  const activeSheetName =
    excelInputSource === 'paste' ? (pastedWorkbook?.sheets[0]?.name ?? '') : selectedSheet;

  const unflattenConflicts = useMemo(() => {
    if (!unflattenKeys || !activeWorkbook) return [];
    const targetSheets =
      activeSheetName === '__ALL__'
        ? activeWorkbook.sheets
        : activeWorkbook.sheets.filter((s) => s.name === activeSheetName);
    const all = new Set<string>();
    for (const sh of targetSheets) {
      for (const key of detectUnflattenPathConflicts(sh.rows)) {
        all.add(key);
      }
    }
    return Array.from(all);
  }, [unflattenKeys, activeWorkbook, activeSheetName]);

  const excelJsonOutput = useMemo(() => {
    if (!activeWorkbook) return '';
    return workbookToJsonString(activeWorkbook, activeSheetName, {
      pretty: excelPretty,
      indent: 2,
      unflatten: unflattenKeys,
    });
  }, [activeWorkbook, activeSheetName, excelPretty, unflattenKeys]);

  const handleLoadJsonContent = (content: string, fileName?: string) => {
    setJsonInput(content);
    setSelectedColumns(null);
    setPage(1);
    if (fileName) {
      setExportFilename(sanitizeBaseFilename(fileName, 'users-export'));
    }
    if (content.length >= LARGE_FILE_EDITOR_THRESHOLD_BYTES) {
      const lines = content.split('\n');
      setLargeFileMeta({
        name: fileName || 'large-input.json',
        size: new Blob([content]).size,
        lineCount: lines.length,
        previewLines: lines.slice(0, 18).join('\n'),
      });
    } else {
      setLargeFileMeta(null);
    }
  };

  const handleProtectLongIds = () => {
    const res = stringifyUnsafePrecisionNumbers(jsonInput);
    if (res.count === 0) return;
    setJsonInput(res.output);
    onToast(t.toastLongIdsProtected(res.count), 'info');
  };

  const handleFormatJsonInput = () => {
    const res = formatJsonString(jsonInput, 2);
    if (res.error) {
      onToast(t.toastJsonSyntaxFormat, 'error');
      return;
    }
    setJsonInput(res.output);
    onToast(t.toastJsonFormatted, 'info');
  };

  const handleAutoFixJsonInput = () => {
    const res = repairLenientJson(jsonInput, 2);
    if (res.error || !res.changed) {
      onToast(t.toastJsonRepairFailed, 'error');
      return;
    }
    setJsonInput(res.repaired);
    setPage(1);
    onToast(t.toastJsonRepaired, 'info');
  };

  const handleExport = async (format: 'xlsx' | 'csv') => {
    if (jsonError) {
      onToast(t.toastFixJsonBeforeExport, 'error');
      return;
    }
    if (visiblePreview.rawRowCount === 0 || visiblePreview.columns.length === 0) {
      onToast(t.toastNoTableData, 'error');
      return;
    }
    setIsExporting(true);
    try {
      const exportedName = await exportTableOffThread(
        visiblePreview,
        format,
        exportFilename,
        activeColumns
      );
      onToast(t.toastExported(exportedName), 'info');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportMultiSheet = () => {
    if (envelopeArrays.length < 2) return;
    const sheets = envelopeArrays.map((field) => ({
      name: field.path,
      preview: recordsToTablePreview(field.items, flattenNested),
    }));
    const exportedName = exportMultiSheetXlsx(sheets, exportFilename);
    onToast(t.toastMultiSheetExported(exportedName, sheets.length), 'info');
  };

  const handleWorkbookUpload = async (file: File) => {
    setWorkbookError(null);
    if (!/\.(xlsx|xls|csv|tsv)$/i.test(file.name)) {
      setWorkbook(null);
      setSelectedSheet('');
      setWorkbookError(t.toastInvalidSpreadsheetExt);
      onToast(t.toastInvalidSpreadsheetExt, 'error');
      return;
    }
    setIsParsingFile(true);
    try {
      const parsed = await parseWorkbookFile(file);
      if (parsed.sheets.length === 0) {
        setWorkbook(null);
        setSelectedSheet('');
        setWorkbookError(t.toastNoValidSheets);
        onToast(t.toastNoValidSheets, 'error');
        return;
      }
      setWorkbook(parsed);
      setSelectedSheet(parsed.sheets[0].name);
      setWorkbookError(null);
      onToast(t.toastParsedWorkbook(parsed.fileName, parsed.sheets.length), 'info');
    } catch (err) {
      const msg = t.toastParseWorkbookFailed(err instanceof Error ? err.message : undefined);
      setWorkbook(null);
      setSelectedSheet('');
      setWorkbookError(msg);
      onToast(msg, 'error');
    } finally {
      setIsParsingFile(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleWorkbookUpload(file);
    }
  };

  const renderCell = (val: string | number | boolean | null) => {
    if (val === null || val === undefined) {
      return <span className="text-slate-400 italic dark:text-slate-600">null</span>;
    }
    if (typeof val === 'boolean') {
      return (
        <span
          className={`inline-flex rounded px-1.5 py-0.5 text-[11px] font-medium ${
            val
              ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
          }`}
        >
          {String(val)}
        </span>
      );
    }
    if (typeof val === 'number') {
      return <span className="text-amber-600 dark:text-amber-300">{val}</span>;
    }
    return <span>{val}</span>;
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {/* Sub-mode switcher bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 shadow-sm">
        <div className="inline-flex rounded-lg bg-slate-100 p-0.5 dark:bg-black/35">
          <button
            type="button"
            onClick={() => setMode('json-to-excel')}
            className={`flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
              mode === 'json-to-excel'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-[#232836] dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Table2 className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
            <span>{t.modeJsonToExcel}</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('excel-to-json')}
            className={`flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
              mode === 'excel-to-json'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-[#232836] dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" />
            <span>{t.modeExcelToJson}</span>
          </button>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400">
          {mode === 'json-to-excel' ? t.subtitleJsonToExcel : t.subtitleExcelToJson}
        </div>
      </div>

      {mode === 'json-to-excel' ? (
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-[minmax(340px,42%)_1fr]">
          {/* Left: JSON Editor */}
          <section className="flex min-h-[360px] flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-sm lg:min-h-0">
            <PaneToolbar
              title={t.jsonDataSource}
              badgeText={largeFileMeta ? t.largeFileBadge : t.badgeInput}
              badgeColor={largeFileMeta ? 'amber' : 'indigo'}
              value={jsonInput}
              t={t}
              acceptFileTypes=".json"
              onLoadSample={() => {
                handleLoadJsonContent(SAMPLE_EXCEL_JSON, 'users-export');
                onToast(t.toastTableSampleLoaded, 'info');
              }}
              onPasteValue={(text) => handleLoadJsonContent(text)}
              onUploadFile={(content, fileName) => handleLoadJsonContent(content, fileName)}
              onDownload={() => {
                const name = `${sanitizeBaseFilename(exportFilename, 'data')}.json`;
                downloadTextFile(jsonInput, name, 'application/json;charset=utf-8');
                onToast(t.toastDownloaded(name), 'info');
              }}
              onClear={() => {
                setJsonInput('');
                setLargeFileMeta(null);
                setSelectedColumns(null);
                setPage(1);
              }}
              onToast={onToast}
              extraActions={
                <div className="flex items-center gap-0.5">
                  {jsonError && (
                    <button
                      type="button"
                      onClick={handleAutoFixJsonInput}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-amber-500/15 px-2 py-1 text-xs font-semibold text-amber-700 transition-colors hover:bg-amber-500/25 dark:text-amber-300"
                      title={t.actionAutoFixTitle}
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                      <span>{t.actionAutoFix}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleFormatJsonInput}
                    disabled={!jsonInput.trim()}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
                    title={t.actionFormatTitle}
                  >
                    <Braces className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{t.actionFormat}</span>
                  </button>
                </div>
              }
            />
            <div className="min-h-0 flex-1">
              {largeFileMeta ? (
                <div className="flex h-full flex-col gap-3 overflow-auto p-4">
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/8 p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-semibold text-amber-700 dark:text-amber-300">
                        <Cpu className="h-4 w-4" />
                        <span className="truncate font-mono">{largeFileMeta.name}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setLargeFileMeta(null)}
                        className="cursor-pointer rounded-md border border-amber-500/30 px-2 py-0.5 text-[11px] font-medium text-amber-700 hover:bg-amber-500/15 dark:text-amber-200"
                      >
                        {t.largeFileLoadEditor}
                      </button>
                    </div>
                    <p className="mt-1.5 text-slate-600 dark:text-slate-300">
                      {t.largeFileDesc(formatBytes(largeFileMeta.size), largeFileMeta.lineCount)}
                    </p>
                  </div>

                  <pre className="min-h-0 flex-1 overflow-auto rounded-lg border border-[var(--border-subtle)] bg-slate-950/90 p-3 font-mono text-[11px] leading-relaxed text-slate-300">
                    <code>{largeFileMeta.previewLines}</code>
                  </pre>
                </div>
              ) : (
                <CodeEditor
                  value={jsonInput}
                  onChange={(val) => {
                    setJsonInput(val);
                    setPage(1);
                  }}
                  language="json"
                  theme={theme}
                  t={t}
                  placeholder={t.excelJsonPlaceholder}
                  error={jsonError}
                />
              )}
            </div>
            {unsafeLongInts.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-800 dark:text-amber-300">
                <span className="inline-flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {unsafePrecisionBreakdown.intCount > 0 &&
                    unsafePrecisionBreakdown.decimalCount > 0
                      ? t.unsafeMixedPrecisionWarning(
                          unsafePrecisionBreakdown.intCount,
                          unsafePrecisionBreakdown.decimalCount
                        )
                      : unsafePrecisionBreakdown.decimalCount > 0
                        ? t.unsafeDecimalWarning(unsafePrecisionBreakdown.decimalCount)
                        : t.unsafeIntWarning(unsafePrecisionBreakdown.intCount)}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={handleProtectLongIds}
                  className="cursor-pointer rounded-md bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-900 transition-colors hover:bg-amber-500/30 dark:text-amber-200"
                >
                  {t.protectLongIdsBtn}
                </button>
              </div>
            )}
            {duplicateJsonKeys.length > 0 && (
              <div
                role="status"
                className="flex items-center gap-1.5 border-t border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-800 dark:text-amber-300"
              >
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>{t.duplicateJsonKeyWarning(duplicateJsonKeys.join(', '))}</span>
              </div>
            )}
          </section>

          {/* Right: Table Preview & Export Controls */}
          <section className="flex min-h-[380px] flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-sm lg:min-h-0">
            {/* Export & Structure Controls Header */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border-subtle)] bg-slate-50/80 px-3.5 py-2.5 dark:bg-[#0e1117]">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5 dark:bg-black/40">
                  <button
                    type="button"
                    onClick={() => setFlattenNested(true)}
                    className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      flattenNested
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-[#232836] dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    {t.flattenNested}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFlattenNested(false)}
                    className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      !flattenNested
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-[#232836] dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    {t.keepJsonStrings}
                  </button>
                </div>

                <div className="flex items-center gap-1.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                  <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-slate-700 dark:bg-white/10 dark:text-slate-200">
                    {t.rowsUnit(visiblePreview.rawRowCount)}
                  </span>
                  <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-slate-700 dark:bg-white/10 dark:text-slate-200">
                    {t.colsUnit(visiblePreview.columns.length)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <ColumnSelector
                  allColumns={preview.columns}
                  selectedColumns={activeColumns}
                  onChange={setSelectedColumns}
                  labelPrefix={t.columnsLabel}
                  selectAllLabel={t.columnsSelectAll}
                  clearAllLabel={t.columnsKeepFirst}
                />
                <input
                  type="text"
                  value={exportFilename}
                  onChange={(e) => setExportFilename(e.target.value)}
                  placeholder={t.filenamePlaceholder}
                  aria-label={t.filenameAria}
                  className="w-36 rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-1.5 font-mono text-xs text-slate-800 outline-none focus:border-indigo-500 dark:bg-[#161a23] dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => void handleExport('xlsx')}
                  disabled={!!jsonError || visiblePreview.rawRowCount === 0 || isExporting}
                  className={
                    primaryExportFormat === 'xlsx'
                      ? 'inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-45'
                      : 'inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/[0.12]'
                  }
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span>{t.exportXlsx}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleExport('csv')}
                  disabled={!!jsonError || visiblePreview.rawRowCount === 0 || isExporting}
                  className={
                    primaryExportFormat === 'csv'
                      ? 'inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-45'
                      : 'inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/[0.12]'
                  }
                >
                  <span>{t.exportCsv}</span>
                </button>
              </div>
            </div>

            {/* Smart API Envelope Array Unwrap & Worker Status Bar */}
            {(envelopeArrays.length > 0 || isWorkerParsing) && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-indigo-500/[0.06] px-3.5 py-1.5 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  {envelopeArrays.slice(0, 3).map((field) => (
                    <div key={field.path} className="inline-flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-indigo-700 dark:text-indigo-200">
                        <Sparkles className="h-3.5 w-3.5 shrink-0" />
                        <span>{t.envelopeDetected(field.path, field.count)}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setJsonInput(JSON.stringify(field.items, null, 2));
                          setSelectedColumns(null);
                          setPage(1);
                          onToast(t.toastEnvelopeUnwrapped(field.path, field.count), 'info');
                        }}
                        className="cursor-pointer rounded-md bg-indigo-600 px-2.5 py-0.5 text-[11px] font-semibold text-white transition-colors hover:bg-indigo-500"
                      >
                        {t.envelopeUnwrapBtn}
                      </button>
                    </div>
                  ))}
                  {envelopeArrays.length >= 2 && (
                    <button
                      type="button"
                      onClick={handleExportMultiSheet}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-0.5 text-[11px] font-semibold text-white transition-colors hover:bg-emerald-500"
                    >
                      <Layers className="h-3 w-3" />
                      <span>{t.exportMultiSheetXlsx(envelopeArrays.length)}</span>
                    </button>
                  )}
                </div>
                {isWorkerParsing && (
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-indigo-600 dark:text-indigo-300">
                    <Cpu className="h-3.5 w-3.5 animate-pulse" />
                    {t.processingInWorker}
                  </span>
                )}
              </div>
            )}

            {/* Pre-Export Data Integrity Warnings (Excel 32,767-char truncation & dotted-key collision) */}
            {(excelTruncationInfo.cellCount > 0 || flattenCollisionCount > 0) && (
              <div className="flex flex-col gap-1 border-b border-amber-500/25 bg-amber-500/10 px-3.5 py-1.5 text-xs text-amber-700 dark:text-amber-300">
                {excelTruncationInfo.cellCount > 0 && (
                  <div className="flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {t.excelTruncationWarning(
                        excelTruncationInfo.cellCount,
                        excelTruncationInfo.maxLength
                      )}
                    </span>
                  </div>
                )}
                {flattenCollisionCount > 0 && (
                  <div className="flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>{t.flattenCollisionNotice(flattenCollisionCount)}</span>
                  </div>
                )}
              </div>
            )}

            {/* Table Content */}
            <div className="min-h-0 flex-1 overflow-auto">
              {visiblePreview.columns.length === 0 || visiblePreview.rawRowCount === 0 ? (
                <div className="flex h-full min-h-[240px] flex-col items-center justify-center gap-2 p-6 text-center text-slate-400 dark:text-slate-500">
                  <Table2 className="h-8 w-8 opacity-40" />
                  <p className="text-xs">
                    {jsonError ? t.emptyTableError : t.emptyTableHint}
                  </p>
                </div>
              ) : (
                <table className="w-full border-collapse text-left font-mono text-xs">
                  <thead className="sticky top-0 z-10 bg-slate-100 text-slate-700 dark:bg-[#171b24] dark:text-slate-200">
                    <tr>
                      <th className="w-12 border-b border-r border-[var(--border-subtle)] px-3 py-2 text-center font-medium text-slate-400 dark:text-slate-500">
                        #
                      </th>
                      {visiblePreview.columns.map((col) => (
                        <th
                          key={col}
                          className="max-w-[260px] truncate border-b border-r border-[var(--border-subtle)] px-3 py-2 font-semibold whitespace-nowrap"
                          title={col}
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {pagedRows.map((row, idx) => {
                      const rowNumber = (safePage - 1) * pageSize + idx + 1;
                      return (
                        <tr
                          key={rowNumber}
                          className="transition-colors hover:bg-indigo-500/[0.05] dark:hover:bg-white/[0.03]"
                        >
                          <td className="border-r border-[var(--border-subtle)] px-3 py-2 text-center text-slate-400 dark:text-slate-500">
                            {rowNumber}
                          </td>
                          {visiblePreview.columns.map((col) => {
                            const cell = row[col];
                            return (
                              <td
                                key={col}
                                className="max-w-[280px] truncate border-r border-[var(--border-subtle)] px-3 py-2 text-slate-700 whitespace-nowrap dark:text-slate-300"
                                title={cell === null ? 'null' : String(cell)}
                              >
                                {renderCell(cell)}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            {/* Pagination Footer */}
            {preview.rawRowCount > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-slate-50/80 px-3.5 py-2 text-xs text-slate-600 dark:bg-[#0e1117] dark:text-slate-400">
                <div className="flex items-center gap-2">
                  <span>{t.perPage}</span>
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPage(1);
                    }}
                    className="rounded border border-[var(--border-subtle)] bg-white px-1.5 py-0.5 text-xs text-slate-700 outline-none dark:bg-[#161a23] dark:text-slate-200"
                  >
                    {[20, 50, 100, 200].map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                  <span>
                    ·{' '}
                    {t.showingRange(
                      (safePage - 1) * pageSize + 1,
                      Math.min(safePage * pageSize, preview.rawRowCount),
                      preview.rawRowCount
                    )}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPage(1)}
                    disabled={safePage <= 1}
                    className="cursor-pointer rounded p-1 hover:bg-slate-200/70 disabled:cursor-not-allowed disabled:opacity-35 dark:hover:bg-white/10"
                    title={t.firstPage}
                  >
                    <ChevronsLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={safePage <= 1}
                    className="cursor-pointer rounded p-1 hover:bg-slate-200/70 disabled:cursor-not-allowed disabled:opacity-35 dark:hover:bg-white/10"
                    title={t.prevPage}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span className="px-2 font-mono text-[11px]">
                    {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safePage >= totalPages}
                    className="cursor-pointer rounded p-1 hover:bg-slate-200/70 disabled:cursor-not-allowed disabled:opacity-35 dark:hover:bg-white/10"
                    title={t.nextPage}
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage(totalPages)}
                    disabled={safePage >= totalPages}
                    className="cursor-pointer rounded p-1 hover:bg-slate-200/70 disabled:cursor-not-allowed disabled:opacity-35 dark:hover:bg-white/10"
                    title={t.lastPage}
                  >
                    <ChevronsRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      ) : (
        /* Excel / CSV -> JSON mode */
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-[minmax(320px,40%)_1fr]">
          {/* Left: Upload or Paste CSV/TSV & Sheet Config */}
          <section className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
            {/* Input Source Switcher: Upload File vs Paste CSV/TSV */}
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-black/35">
              <button
                type="button"
                onClick={() => setExcelInputSource('file')}
                className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-all ${
                  excelInputSource === 'file'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-[#232836] dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <FileUp className="h-3.5 w-3.5" />
                <span>{t.excelInputUploadTab}</span>
              </button>
              <button
                type="button"
                onClick={() => setExcelInputSource('paste')}
                className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-all ${
                  excelInputSource === 'paste'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-[#232836] dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <ClipboardPaste className="h-3.5 w-3.5" />
                <span>{t.excelInputPasteTab}</span>
              </button>
            </div>

            {excelInputSource === 'file' ? (
              <>
                <input
                  ref={excelFileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv,.tsv"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleWorkbookUpload(file);
                    e.target.value = '';
                  }}
                  className="hidden"
                />

                {/* Drag & Drop Zone */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => excelFileInputRef.current?.click()}
                  className={`flex cursor-pointer flex-col items-center justify-center gap-2.5 rounded-xl border-2 border-dashed p-6 text-center transition-all ${
                    isDragging
                      ? 'border-indigo-500 bg-indigo-500/10'
                      : 'border-slate-300/80 bg-slate-50/60 hover:border-indigo-400 hover:bg-indigo-500/[0.04] dark:border-white/15 dark:bg-white/[0.02] dark:hover:border-indigo-400/60'
                  }`}
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-500/12 text-indigo-500 dark:text-indigo-400">
                    <FileUp className="h-5 w-5" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                      {isParsingFile ? t.parsingWorkbook : t.dropzoneTitle}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {t.dropzoneHintPrefix} <span className="font-mono">.xlsx</span> /{' '}
                      <span className="font-mono">.xls</span> /{' '}
                      <span className="font-mono">.csv</span> /{' '}
                      <span className="font-mono">.tsv</span>
                    </p>
                  </div>
                </div>

                {workbookError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300"
                  >
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{workbookError}</span>
                  </div>
                )}

                {workbook ? (
                  <div className="flex flex-1 flex-col justify-between gap-4">
                    <div className="space-y-3.5">
                      {/* Loaded file pill */}
                      <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">
                              {workbook.fileName}
                            </p>
                            <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                              {formatBytes(workbook.fileSize)} ·{' '}
                              {t.sheetCountLabel(workbook.sheets.length)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setWorkbook(null);
                            setWorkbookError(null);
                            setSelectedSheet('');
                          }}
                          className="cursor-pointer rounded p-1 text-slate-500 hover:bg-black/10 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
                          title={t.clearUploadedFile}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {workbook.quoteWarning?.hasUnclosedQuote && (
                        <div
                          role="status"
                          className="flex items-start gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300"
                        >
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>
                            {t.csvMalformedQuoteWarning(workbook.quoteWarning.firstMalformedLine)}
                          </span>
                        </div>
                      )}

                      {unflattenConflicts.length > 0 && (
                        <div className="flex items-start gap-2 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-xs text-indigo-700 dark:text-indigo-300">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>{t.unflattenConflictNotice(unflattenConflicts.join(', '))}</span>
                        </div>
                      )}

                      {/* Sheet Selector */}
                      <div className="space-y-1.5">
                        <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                          <Layers className="h-3.5 w-3.5 text-indigo-500" />
                          <span>{t.selectSheet}</span>
                        </label>
                        <select
                          value={selectedSheet}
                          onChange={(e) => setSelectedSheet(e.target.value)}
                          className="w-full rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-indigo-500 dark:bg-[#161a23] dark:text-slate-100"
                        >
                          {workbook.sheets.length > 1 && (
                            <option value="__ALL__">
                              {t.allSheetsOption(workbook.sheets.length)}
                            </option>
                          )}
                          {workbook.sheets.map((sheet) => (
                            <option key={sheet.name} value={sheet.name}>
                              {t.sheetOption(sheet.name, sheet.rows.length, sheet.columns.length)}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* JSON Output Options */}
                      <div className="space-y-2">
                        <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                          {t.outputOptions}
                        </span>

                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => setExcelPretty(true)}
                            className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border py-1.5 text-xs font-medium transition-colors ${
                              excelPretty
                                ? 'border-indigo-500/40 bg-indigo-500/12 text-indigo-600 dark:border-indigo-400/40 dark:text-indigo-300'
                                : 'border-[var(--border-subtle)] text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/[0.04]'
                            }`}
                          >
                            <Braces className="h-3.5 w-3.5" />
                            <span>{t.formattedJson}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setExcelPretty(false)}
                            className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border py-1.5 text-xs font-medium transition-colors ${
                              !excelPretty
                                ? 'border-indigo-500/40 bg-indigo-500/12 text-indigo-600 dark:border-indigo-400/40 dark:text-indigo-300'
                                : 'border-[var(--border-subtle)] text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/[0.04]'
                            }`}
                          >
                            <Minimize2 className="h-3.5 w-3.5" />
                            <span>{t.minifiedJson}</span>
                          </button>
                        </div>

                        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs text-slate-700 transition-colors hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/[0.03]">
                          <div>
                            <p className="font-medium">{t.unflattenTitle}</p>
                            <p className="text-[11px] text-slate-400 dark:text-slate-500">
                              {t.unflattenDesc}
                            </p>
                          </div>
                          <input
                            type="checkbox"
                            checked={unflattenKeys}
                            onChange={(e) => setUnflattenKeys(e.target.checked)}
                            className="h-3.5 w-3.5 rounded accent-indigo-500"
                          />
                        </label>
                      </div>
                    </div>

                    {/* Sheet Columns Summary */}
                    <div className="rounded-lg border border-[var(--border-subtle)] bg-slate-50/70 p-3 dark:bg-white/[0.02]">
                      <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        {t.workbookOverview}
                      </p>
                      <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
                        {workbook.sheets.map((s) => (
                          <button
                            key={s.name}
                            type="button"
                            onClick={() => setSelectedSheet(s.name)}
                            className={`cursor-pointer rounded border px-2 py-1 font-mono text-[11px] transition-colors ${
                              selectedSheet === s.name || selectedSheet === '__ALL__'
                                ? 'border-indigo-500/35 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300'
                                : 'border-[var(--border-subtle)] text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/5'
                            }`}
                          >
                            {t.sheetPill(s.name, s.rows.length)}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-slate-50/40 p-6 text-center dark:bg-white/[0.01]">
                    <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {t.localProcessingNoteLine1}
                      <br />
                      {t.localProcessingNoteLine2}
                    </p>
                  </div>
                )}
              </>
            ) : (
              <div className="flex flex-1 flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {pastedDetectedDelimiter && (
                      <span className="rounded bg-indigo-500/12 px-2 py-0.5 font-mono text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
                        {pastedDetectedDelimiter === '\t'
                          ? 'TSV (Tab)'
                          : pastedDetectedDelimiter === ';'
                            ? 'CSV (;)'
                            : 'CSV (,)'}
                      </span>
                    )}
                    {pastedWorkbook?.sheets[0] && (
                      <span className="rounded bg-emerald-500/12 px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                        {t.pasteDelimitedRowsPill(
                          pastedWorkbook.sheets[0].rows.length,
                          pastedWorkbook.sheets[0].columns.length
                        )}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPastedDelimitedText(SAMPLE_PASTED_TSV)}
                      className="cursor-pointer rounded-md border border-[var(--border-subtle)] px-2 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
                    >
                      {t.actionSample}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPastedDelimitedText('')}
                      disabled={!pastedDelimitedText}
                      className="cursor-pointer rounded-md border border-[var(--border-subtle)] px-2 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-white/10"
                    >
                      {t.actionClear}
                    </button>
                  </div>
                </div>

                <textarea
                  value={pastedDelimitedText}
                  onChange={(e) => setPastedDelimitedText(e.target.value)}
                  placeholder={t.pasteDelimitedPlaceholder}
                  spellCheck={false}
                  className="min-h-[190px] flex-1 resize-none rounded-xl border border-[var(--border-subtle)] bg-slate-50/70 p-3 font-mono text-xs leading-relaxed text-slate-800 outline-none transition-colors focus:border-indigo-500 dark:bg-[#0e1117] dark:text-slate-100"
                />

                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t.pasteDelimitedHint}
                </p>

                {pastedCsvQuoteDiag.hasUnclosedQuote && (
                  <div className="flex items-start gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{t.csvMalformedQuoteWarning(pastedCsvQuoteDiag.firstMalformedLine)}</span>
                  </div>
                )}

                {unflattenConflicts.length > 0 && (
                  <div className="flex items-start gap-2 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-xs text-indigo-700 dark:text-indigo-300">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{t.unflattenConflictNotice(unflattenConflicts.join(', '))}</span>
                  </div>
                )}

                {/* Shared JSON Output Options */}
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setExcelPretty(true)}
                      className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border py-1.5 text-xs font-medium transition-colors ${
                        excelPretty
                          ? 'border-indigo-500/40 bg-indigo-500/12 text-indigo-600 dark:border-indigo-400/40 dark:text-indigo-300'
                          : 'border-[var(--border-subtle)] text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/[0.04]'
                      }`}
                    >
                      <Braces className="h-3.5 w-3.5" />
                      <span>{t.formattedJson}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setExcelPretty(false)}
                      className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border py-1.5 text-xs font-medium transition-colors ${
                        !excelPretty
                          ? 'border-indigo-500/40 bg-indigo-500/12 text-indigo-600 dark:border-indigo-400/40 dark:text-indigo-300'
                          : 'border-[var(--border-subtle)] text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/[0.04]'
                      }`}
                    >
                      <Minimize2 className="h-3.5 w-3.5" />
                      <span>{t.minifiedJson}</span>
                    </button>
                  </div>

                  <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs text-slate-700 transition-colors hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/[0.03]">
                    <div>
                      <p className="font-medium">{t.unflattenTitle}</p>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500">
                        {t.unflattenDesc}
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={unflattenKeys}
                      onChange={(e) => setUnflattenKeys(e.target.checked)}
                      className="h-3.5 w-3.5 rounded accent-indigo-500"
                    />
                  </label>
                </div>
              </div>
            )}
          </section>

          {/* Right: Generated JSON Output */}
          <section className="flex min-h-[380px] flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-sm lg:min-h-0">
            <PaneToolbar
              title={t.jsonOutputTitle}
              badgeText={activeWorkbook ? t.badgeConverted : t.badgeWaitingUpload}
              badgeColor={activeWorkbook ? 'emerald' : 'amber'}
              value={excelJsonOutput}
              t={t}
              hideSample
              hidePaste
              hideUpload
              onDownload={() => {
                const base = activeWorkbook
                  ? sanitizeBaseFilename(activeWorkbook.fileName, 'sheet')
                  : 'sheet';
                downloadTextFile(
                  excelJsonOutput,
                  `${base}.json`,
                  'application/json;charset=utf-8'
                );
                onToast(t.toastDownloaded(`${base}.json`), 'info');
              }}
              onClear={() => {
                if (excelInputSource === 'paste') {
                  setPastedDelimitedText('');
                } else {
                  setWorkbook(null);
                  setSelectedSheet('');
                }
              }}
              onToast={onToast}
            />
            <div className="min-h-0 flex-1">
              <CodeEditor
                value={excelJsonOutput}
                language="json"
                theme={theme}
                t={t}
                readOnly
                placeholder={t.excelOutputPlaceholder}
              />
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

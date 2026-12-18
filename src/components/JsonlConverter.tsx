import {
  AlertTriangle,
  Bot,
  Braces,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Cpu,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileUp,
  Layers,
  Link2,
  ListTree,
  Minimize2,
  Sparkles,
  Table2,
  Wand2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Translations } from '../i18n/translations';
import type { ParsedWorkbook, ThemeMode } from '../types';
import {
  SAMPLE_FINETUNE_JSONL,
  SAMPLE_OPENAI_BATCH_JSONL,
  SAMPLE_OPENAI_BATCH_REQUEST_JSONL,
} from '../utils/aiBatchJsonl';
import {
  classifyUnsafePrecisionNumbers,
  detectUnsafePrecisionNumbers,
  stringifyUnsafePrecisionNumbers,
} from '../utils/bigIntGuard';
import { countExcelTruncatedCells, parseWorkbookFile } from '../utils/excelJson';
import {
  downloadTextFile,
  formatBytes,
  sanitizeBaseFilename,
} from '../utils/fileHelpers';
import { repairLenientJson } from '../utils/jsonRepair';
import {
  SAMPLE_JSONL,
  SAMPLE_JSON_FOR_JSONL,
  convertJsonToJsonl,
  convertJsonlToJson,
  workbookToJsonlString,
} from '../utils/jsonl';
import {
  LARGE_FILE_EDITOR_THRESHOLD_BYTES,
  WORKER_OFFLOAD_THRESHOLD_BYTES,
  exportTableOffThread,
  filterPreviewColumns,
  parseJsonlTableAsync,
  parseJsonlTableSync,
  type JsonlTableParseOutput,
} from '../utils/workerClient';
import { formatJsonString } from '../utils/yamlJson';
import { CodeEditor } from './CodeEditor';
import { ColumnSelector } from './ColumnSelector';
import { PaneToolbar } from './PaneToolbar';

export type JsonlMode =
  | 'jsonl-to-table'
  | 'jsonl-to-json'
  | 'json-to-jsonl'
  | 'excel-to-jsonl';

interface JsonlConverterProps {
  theme: ThemeMode;
  t: Translations;
  onToast: (message: string, type?: 'info' | 'error') => void;
  initialMode?: JsonlMode;
  primaryExportFormat?: 'xlsx' | 'csv';
  initialPreset?: 'default' | 'openai-batch';
}

interface LargeFileMeta {
  name: string;
  size: number;
  lineCount: number;
  previewLines: string;
}

export function JsonlConverter({
  theme,
  t,
  onToast,
  initialMode = 'jsonl-to-table',
  primaryExportFormat = 'xlsx',
  initialPreset = 'default',
}: JsonlConverterProps) {
  const [mode, setMode] = useState<JsonlMode>(initialMode);

  // Shared JSONL input state
  const [jsonlInput, setJsonlInput] = useState<string>(() =>
    initialPreset === 'openai-batch' ? SAMPLE_OPENAI_BATCH_JSONL : SAMPLE_JSONL
  );
  const [largeFileMeta, setLargeFileMeta] = useState<LargeFileMeta | null>(null);
  const [flattenNested, setFlattenNested] = useState<boolean>(true);
  const [aiCleanExtract, setAiCleanExtract] = useState<boolean>(true);
  const [skipInvalidLines, setSkipInvalidLines] = useState<boolean>(false);
  const [exportFilename, setExportFilename] = useState<string>(() =>
    initialPreset === 'openai-batch' ? 'openai-batch-results' : 'batch-export'
  );
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(50);
  const [selectedColumns, setSelectedColumns] = useState<string[] | null>(null);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  // Optional Batch Request (input.jsonl) & Separate Error (error.jsonl) reconciliation state
  const [requestJsonl, setRequestJsonl] = useState<string>('');
  const [requestFileName, setRequestFileName] = useState<string>('');
  const [errorJsonl, setErrorJsonl] = useState<string>('');
  const [errorFileName, setErrorFileName] = useState<string>('');
  const [showAuxPaste, setShowAuxPaste] = useState<boolean>(false);
  const reqFileInputRef = useRef<HTMLInputElement | null>(null);
  const errFileInputRef = useRef<HTMLInputElement | null>(null);

  // Worker-backed async parse result for large payloads
  const [asyncTableState, setAsyncTableState] = useState<{
    key: string;
    result: JsonlTableParseOutput;
  } | null>(null);

  const combinedPayloadLength =
    jsonlInput.length + requestJsonl.length + errorJsonl.length;
  const isLargePayload = combinedPayloadLength >= WORKER_OFFLOAD_THRESHOLD_BYTES;
  const parseRequestKey = isLargePayload
    ? `${jsonlInput.length}:${jsonlInput.slice(0, 32)}:${jsonlInput.slice(-32)}|${requestJsonl.length}:${requestJsonl.slice(0, 24)}|${errorJsonl.length}:${errorJsonl.slice(0, 24)}:${flattenNested}:${skipInvalidLines}:${aiCleanExtract}`
    : '';

  // Synchronous parse for snappy small/medium inputs (and SSR)
  const syncTableResult = useMemo<JsonlTableParseOutput | null>(() => {
    if (isLargePayload) return null;
    return parseJsonlTableSync(jsonlInput, {
      requestText: requestJsonl,
      errorText: errorJsonl,
      flattenNested,
      skipInvalidLines,
      aiCleanExtract,
    });
  }, [
    jsonlInput,
    requestJsonl,
    errorJsonl,
    flattenNested,
    skipInvalidLines,
    aiCleanExtract,
    isLargePayload,
  ]);

  // Background Web Worker parse for large payloads (>= 150 KB)
  useEffect(() => {
    if (!isLargePayload) return;
    let cancelled = false;

    void parseJsonlTableAsync(jsonlInput, {
      requestText: requestJsonl,
      errorText: errorJsonl,
      flattenNested,
      skipInvalidLines,
      aiCleanExtract,
    }).then((result) => {
      if (cancelled) return;
      setAsyncTableState({ key: parseRequestKey, result });
    });

    return () => {
      cancelled = true;
    };
  }, [
    jsonlInput,
    requestJsonl,
    errorJsonl,
    flattenNested,
    skipInvalidLines,
    aiCleanExtract,
    isLargePayload,
    parseRequestKey,
  ]);

  const tableResult: JsonlTableParseOutput =
    syncTableResult ??
    asyncTableState?.result ?? {
      preview: { columns: [], rows: [], rawRowCount: 0 },
      summary: {
        detectedFormat: 'generic',
        totalRecords: 0,
        successCount: 0,
        needsReviewCount: 0,
        errorCount: 0,
        silentDropCount: 0,
        totalPromptTokens: 0,
        totalCompletionTokens: 0,
        totalTokens: 0,
        estimatedCostUsd: 0,
        isEstimatedTokens: false,
        schemaIssueCount: 0,
      },
      retryJsonl: '',
      error: null,
      skippedLines: [],
    };

  const isWorkerParsing =
    isLargePayload && asyncTableState?.key !== parseRequestKey;

  // Derive effective visible columns safely even when schema changes
  const activeColumns = useMemo(() => {
    const allCols = tableResult.preview.columns;
    if (!selectedColumns) return allCols;
    const valid = selectedColumns.filter((c) => allCols.includes(c));
    return valid.length > 0 ? valid : allCols;
  }, [tableResult.preview.columns, selectedColumns]);

  const visiblePreview = useMemo(
    () => filterPreviewColumns(tableResult.preview, activeColumns),
    [tableResult.preview, activeColumns]
  );

  const excelTruncationInfo = useMemo(
    () => countExcelTruncatedCells(visiblePreview),
    [visiblePreview]
  );

  // JSONL -> JSON options
  const [jsonPretty, setJsonPretty] = useState<boolean>(true);
  const [jsonIndent, setJsonIndent] = useState<2 | 4>(2);

  // JSON -> JSONL state
  const [jsonSource, setJsonSource] = useState<string>(SAMPLE_JSON_FOR_JSONL);

  // Excel/CSV -> JSONL state
  const [workbook, setWorkbook] = useState<ParsedWorkbook | null>(null);
  const [selectedSheet, setSelectedSheet] = useState<string>('');
  const [unflattenKeys, setUnflattenKeys] = useState<boolean>(true);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isParsingFile, setIsParsingFile] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const totalPages = Math.max(1, Math.ceil(visiblePreview.rawRowCount / pageSize));
  const safePage = Math.min(page, totalPages);

  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return visiblePreview.rows.slice(start, start + pageSize);
  }, [visiblePreview.rows, safePage, pageSize]);

  const jsonlToJsonResult = useMemo(
    () =>
      mode === 'jsonl-to-json'
        ? convertJsonlToJson(jsonlInput, {
            pretty: jsonPretty,
            indent: jsonIndent,
            skipInvalidLines,
          })
        : { output: '', error: null, count: 0, skippedLines: [] },
    [mode, jsonlInput, jsonPretty, jsonIndent, skipInvalidLines]
  );

  const jsonToJsonlResult = useMemo(
    () =>
      mode === 'json-to-jsonl'
        ? convertJsonToJsonl(jsonSource)
        : { output: '', error: null, count: 0 },
    [mode, jsonSource]
  );

  const unsafeJsonlPrecisionNums = useMemo(
    () =>
      mode === 'jsonl-to-json' &&
      !jsonlToJsonResult.error &&
      jsonlInput.length < WORKER_OFFLOAD_THRESHOLD_BYTES
        ? detectUnsafePrecisionNumbers(jsonlInput, 10)
        : [],
    [mode, jsonlInput, jsonlToJsonResult.error]
  );

  const unsafeJsonSourcePrecisionNums = useMemo(
    () =>
      mode === 'json-to-jsonl' &&
      !jsonToJsonlResult.error &&
      jsonSource.length < WORKER_OFFLOAD_THRESHOLD_BYTES
        ? detectUnsafePrecisionNumbers(jsonSource, 10)
        : [],
    [mode, jsonSource, jsonToJsonlResult.error]
  );

  const unsafeJsonlPrecisionBreakdown = useMemo(
    () => classifyUnsafePrecisionNumbers(unsafeJsonlPrecisionNums),
    [unsafeJsonlPrecisionNums]
  );

  const unsafeJsonSourcePrecisionBreakdown = useMemo(
    () => classifyUnsafePrecisionNumbers(unsafeJsonSourcePrecisionNums),
    [unsafeJsonSourcePrecisionNums]
  );

  const formatPrecisionWarning = (intCount: number, decimalCount: number) => {
    if (intCount > 0 && decimalCount > 0) {
      return t.unsafeMixedPrecisionWarning(intCount, decimalCount);
    }
    if (decimalCount > 0) {
      return t.unsafeDecimalWarning(decimalCount);
    }
    return t.unsafeIntWarning(intCount);
  };

  const handleProtectJsonlPrecision = () => {
    const res = stringifyUnsafePrecisionNumbers(jsonlInput);
    if (res.count === 0) return;
    setJsonlInput(res.output);
    onToast(t.toastLongIdsProtected(res.count), 'info');
  };

  const handleProtectJsonSourcePrecision = () => {
    const res = stringifyUnsafePrecisionNumbers(jsonSource);
    if (res.count === 0) return;
    setJsonSource(res.output);
    onToast(t.toastLongIdsProtected(res.count), 'info');
  };

  const workbookJsonlResult = useMemo(() => {
    if (!workbook) return { output: '', count: 0 };
    return workbookToJsonlString(workbook, selectedSheet, {
      unflatten: unflattenKeys,
    });
  }, [workbook, selectedSheet, unflattenKeys]);

  const handleLoadJsonlContent = (content: string, fileName?: string) => {
    setJsonlInput(content);
    setSelectedColumns(null);
    setPage(1);
    if (fileName) {
      setExportFilename(sanitizeBaseFilename(fileName, 'batch-export'));
    }
    if (content.length >= LARGE_FILE_EDITOR_THRESHOLD_BYTES) {
      const lines = content.split('\n');
      setLargeFileMeta({
        name: fileName || 'large-input.jsonl',
        size: new Blob([content]).size,
        lineCount: lines.filter((l) => l.trim().length > 0).length,
        previewLines: lines.slice(0, 18).join('\n'),
      });
    } else {
      setLargeFileMeta(null);
    }
  };

  const handleExportTable = async (format: 'xlsx' | 'csv') => {
    if (tableResult.error) {
      onToast(t.jsonlFixBeforeExport, 'error');
      return;
    }
    if (visiblePreview.rawRowCount === 0 || visiblePreview.columns.length === 0) {
      onToast(t.toastNoTableData, 'error');
      return;
    }
    setIsExporting(true);
    try {
      const filename = await exportTableOffThread(
        visiblePreview,
        format,
        exportFilename,
        activeColumns
      );
      onToast(t.toastExported(filename), 'info');
    } finally {
      setIsExporting(false);
    }
  };

  const handleFormatJsonSource = () => {
    const res = formatJsonString(jsonSource, 2);
    if (res.error) {
      onToast(t.toastJsonSyntaxFormat, 'error');
      return;
    }
    setJsonSource(res.output);
    onToast(t.toastJsonFormatted, 'info');
  };

  const handleAutoFixJsonSource = () => {
    const res = repairLenientJson(jsonSource, 2);
    if (res.error || !res.changed) {
      onToast(t.toastJsonRepairFailed, 'error');
      return;
    }
    setJsonSource(res.repaired);
    onToast(t.toastJsonRepaired, 'info');
  };

  const handleWorkbookUpload = async (file: File) => {
    if (!/\.(xlsx|xls|csv|tsv)$/i.test(file.name)) {
      setWorkbook(null);
      setSelectedSheet('');
      onToast(t.toastInvalidSpreadsheetExt, 'error');
      return;
    }
    setIsParsingFile(true);
    try {
      const parsed = await parseWorkbookFile(file);
      if (parsed.sheets.length === 0) {
        setWorkbook(null);
        setSelectedSheet('');
        onToast(t.toastNoValidSheets, 'error');
        return;
      }
      setWorkbook(parsed);
      setSelectedSheet(parsed.sheets[0].name);
      onToast(t.toastParsedWorkbook(parsed.fileName, parsed.sheets.length), 'info');
    } catch (err) {
      setWorkbook(null);
      setSelectedSheet('');
      onToast(
        t.toastParseWorkbookFailed(err instanceof Error ? err.message : undefined),
        'error'
      );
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

  const handleAuxFileRead = async (file: File, target: 'request' | 'error') => {
    try {
      const content = await file.text();
      if (target === 'request') {
        setRequestJsonl(content);
        setRequestFileName(file.name);
      } else {
        setErrorJsonl(content);
        setErrorFileName(file.name);
      }
      setAiCleanExtract(true);
      setSelectedColumns(null);
      setPage(1);
      onToast(t.toastFileLoaded(file.name), 'info');
    } catch {
      onToast(t.toastFileReadFailed, 'error');
    }
  };

  const handleLoadMatchedPairSample = () => {
    handleLoadJsonlContent(SAMPLE_OPENAI_BATCH_JSONL, 'openai-batch-reconciled');
    setRequestJsonl(SAMPLE_OPENAI_BATCH_REQUEST_JSONL);
    setRequestFileName('sample-input.jsonl');
    setErrorJsonl('');
    setErrorFileName('');
    setAiCleanExtract(true);
    setSelectedColumns(null);
    setPage(1);
    onToast(t.batchPairSampleLoaded, 'info');
  };

  const handleExportRetryJsonl = () => {
    const count = tableResult.summary.reconciliation?.retryableCount ?? 0;
    if (!tableResult.retryJsonl || count === 0) return;
    const filename = `${sanitizeBaseFilename(exportFilename, 'batch')}-retry.jsonl`;
    downloadTextFile(tableResult.retryJsonl, filename, 'application/x-ndjson;charset=utf-8');
    onToast(t.batchRetryExported(filename, count), 'info');
  };

  const renderCell = (col: string, val: string | number | boolean | null) => {
    if (val === null || val === undefined) {
      return <span className="text-slate-400 italic dark:text-slate-600">null</span>;
    }
    if (col === 'match_status' && typeof val === 'string') {
      const style =
        val === 'ok'
          ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
          : val === 'failed'
            ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
            : val === 'missing_response'
              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
              : 'bg-violet-500/15 text-violet-700 dark:text-violet-300';
      return (
        <span className={`inline-flex rounded px-1.5 py-0.5 text-[11px] font-semibold ${style}`}>
          {val}
        </span>
      );
    }
    if (col === 'duplicate_flag' && typeof val === 'string') {
      return (
        <span className="inline-flex rounded bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
          {val}
        </span>
      );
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

  const activeSkippedLines =
    mode === 'jsonl-to-table' ? tableResult.skippedLines : jsonlToJsonResult.skippedLines;

  const skippedSummaryText =
    activeSkippedLines.length > 0
      ? t.jsonlSkippedNotice(
          activeSkippedLines.length,
          activeSkippedLines
            .slice(0, 5)
            .map((item) => item.line)
            .join(', ') + (activeSkippedLines.length > 5 ? '...' : '')
        )
      : '';

  const aiFormatLabel =
    tableResult.summary.detectedFormat === 'openai-batch'
      ? t.aiDetectedOpenAi
      : tableResult.summary.detectedFormat === 'anthropic-batch'
        ? t.aiDetectedAnthropic
        : tableResult.summary.detectedFormat === 'gemini-batch'
          ? t.aiDetectedGemini
          : tableResult.summary.detectedFormat === 'finetune-messages'
            ? t.aiDetectedFinetune
            : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {/* Mode bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 shadow-sm">
        <div className="inline-flex flex-wrap rounded-lg bg-slate-100 p-0.5 dark:bg-black/35">
          {(
            [
              { id: 'jsonl-to-table', label: t.jsonlModeToTable, icon: Table2 },
              { id: 'jsonl-to-json', label: t.jsonlModeToJson, icon: Braces },
              { id: 'json-to-jsonl', label: t.jsonlModeFromJson, icon: ListTree },
              { id: 'excel-to-jsonl', label: t.jsonlModeFromExcel, icon: FileSpreadsheet },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                className={`flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-all ${
                  mode === item.id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-[#232836] dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {(mode === 'jsonl-to-table' || mode === 'jsonl-to-json') && (
          <div className="flex flex-wrap items-center gap-2">
            {mode === 'jsonl-to-table' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    handleLoadJsonlContent(SAMPLE_OPENAI_BATCH_JSONL, 'openai-batch-results');
                    setRequestJsonl('');
                    setRequestFileName('');
                    setErrorJsonl('');
                    setErrorFileName('');
                    setAiCleanExtract(true);
                    onToast(t.jsonlSampleLoaded, 'info');
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-indigo-500/30 bg-indigo-500/8 px-2.5 py-1 text-[11px] font-medium text-indigo-700 transition-colors hover:bg-indigo-500/15 dark:text-indigo-300"
                >
                  <Bot className="h-3.5 w-3.5" />
                  <span>{t.aiSampleBatch}</span>
                </button>
                <button
                  type="button"
                  onClick={handleLoadMatchedPairSample}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/8 px-2.5 py-1 text-[11px] font-medium text-emerald-700 transition-colors hover:bg-emerald-500/15 dark:text-emerald-300"
                >
                  <Link2 className="h-3 w-3" />
                  <span>{t.batchLoadPairSampleBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleLoadJsonlContent(SAMPLE_FINETUNE_JSONL, 'finetune-dataset');
                    setRequestJsonl('');
                    setRequestFileName('');
                    setErrorJsonl('');
                    setErrorFileName('');
                    setAiCleanExtract(true);
                    onToast(t.jsonlSampleLoaded, 'info');
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-slate-50/70 px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
                >
                  <Sparkles className="h-3 w-3 text-amber-500" />
                  <span>{t.aiSampleFinetune}</span>
                </button>
              </>
            )}

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-slate-50/70 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]">
              <input
                type="checkbox"
                checked={skipInvalidLines}
                onChange={(e) => {
                  setSkipInvalidLines(e.target.checked);
                  setPage(1);
                }}
                className="h-3.5 w-3.5 rounded accent-indigo-500"
              />
              <span>{t.jsonlSkipInvalid}</span>
            </label>
          </div>
        )}
      </div>

      {/* Mode 1: JSONL -> Excel / CSV */}
      {mode === 'jsonl-to-table' && (
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-[minmax(340px,42%)_1fr]">
          <section className="flex min-h-[360px] flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-sm lg:min-h-0">
            <PaneToolbar
              title={t.jsonlSourceTitle}
              badgeText={largeFileMeta ? t.largeFileBadge : t.badgeInput}
              badgeColor={largeFileMeta ? 'amber' : 'indigo'}
              value={jsonlInput}
              t={t}
              acceptFileTypes=".jsonl,.ndjson,.json,.log,.txt"
              onLoadSample={() => {
                handleLoadJsonlContent(
                  initialPreset === 'openai-batch' ? SAMPLE_OPENAI_BATCH_JSONL : SAMPLE_JSONL,
                  initialPreset === 'openai-batch' ? 'openai-batch-results' : 'batch-export'
                );
                onToast(t.jsonlSampleLoaded, 'info');
              }}
              onPasteValue={(text) => handleLoadJsonlContent(text)}
              onUploadFile={(content, fileName) => handleLoadJsonlContent(content, fileName)}
              onDownload={() => {
                const name = `${sanitizeBaseFilename(exportFilename, 'data')}.jsonl`;
                downloadTextFile(jsonlInput, name, 'application/x-ndjson;charset=utf-8');
                onToast(t.toastDownloaded(name), 'info');
              }}
              onClear={() => {
                setJsonlInput('');
                setLargeFileMeta(null);
                setSelectedColumns(null);
                setPage(1);
              }}
              onToast={onToast}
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
                  value={jsonlInput}
                  onChange={(val) => {
                    setJsonlInput(val);
                    setPage(1);
                  }}
                  language="json"
                  theme={theme}
                  t={t}
                  placeholder={t.jsonlPlaceholder}
                  error={tableResult.error}
                />
              )}
            </div>
            {skippedSummaryText && (
              <div className="flex items-center gap-2 border-t border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>{skippedSummaryText}</span>
              </div>
            )}

            {/* Optional Batch Request (input.jsonl) & Separate Error (error.jsonl) Reconciliation Bar */}
            <div className="border-t border-[var(--border-subtle)] bg-slate-50/75 px-3 py-2 dark:bg-[#0e1117]">
              <input
                ref={reqFileInputRef}
                type="file"
                accept=".jsonl,.ndjson,.json,.txt"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleAuxFileRead(file, 'request');
                  e.target.value = '';
                }}
              />
              <input
                ref={errFileInputRef}
                type="file"
                accept=".jsonl,.ndjson,.json,.txt"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleAuxFileRead(file, 'error');
                  e.target.value = '';
                }}
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  className="flex min-w-0 items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300"
                  title={t.batchJoinHint}
                >
                  <Link2 className="h-3.5 w-3.5 shrink-0 text-indigo-500 dark:text-indigo-400" />
                  <span className="truncate">{t.batchJoinTitle}</span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {requestJsonl.trim() ? (
                    <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] text-emerald-700 dark:text-emerald-300">
                      <span className="max-w-[110px] truncate">
                        {requestFileName || 'input.jsonl'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setRequestJsonl('');
                          setRequestFileName('');
                          setSelectedColumns(null);
                          setPage(1);
                        }}
                        aria-label={t.batchClearAux}
                        className="cursor-pointer rounded hover:bg-emerald-500/20"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => reqFileInputRef.current?.click()}
                      className="cursor-pointer rounded-md border border-[var(--border-subtle)] bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700 transition-colors hover:border-indigo-400/50 hover:text-indigo-600 dark:bg-white/[0.04] dark:text-slate-200 dark:hover:text-indigo-300"
                    >
                      {t.batchUploadInputBtn}
                    </button>
                  )}

                  {errorJsonl.trim() ? (
                    <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] text-amber-700 dark:text-amber-300">
                      <span className="max-w-[110px] truncate">
                        {errorFileName || 'error.jsonl'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setErrorJsonl('');
                          setErrorFileName('');
                          setSelectedColumns(null);
                          setPage(1);
                        }}
                        aria-label={t.batchClearAux}
                        className="cursor-pointer rounded hover:bg-amber-500/20"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => errFileInputRef.current?.click()}
                      className="cursor-pointer rounded-md border border-[var(--border-subtle)] bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700 transition-colors hover:border-amber-400/50 hover:text-amber-600 dark:bg-white/[0.04] dark:text-slate-200 dark:hover:text-amber-300"
                    >
                      {t.batchUploadErrorBtn}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowAuxPaste((prev) => !prev)}
                    className={`cursor-pointer rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                      showAuxPaste
                        ? 'border-indigo-500/40 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                        : 'border-[var(--border-subtle)] bg-white text-slate-600 hover:text-slate-900 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    {t.batchPasteInputBtn}
                  </button>
                </div>
              </div>

              {showAuxPaste && (
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <textarea
                    value={requestJsonl}
                    onChange={(e) => {
                      setRequestJsonl(e.target.value);
                      if (!e.target.value.trim()) setRequestFileName('');
                      setSelectedColumns(null);
                      setPage(1);
                    }}
                    rows={3}
                    placeholder={t.batchInputPlaceholder}
                    className="w-full resize-none rounded-lg border border-[var(--border-subtle)] bg-white p-2 font-mono text-[11px] text-slate-800 outline-none focus:border-indigo-500 dark:bg-[#161a23] dark:text-slate-200"
                  />
                  <textarea
                    value={errorJsonl}
                    onChange={(e) => {
                      setErrorJsonl(e.target.value);
                      if (!e.target.value.trim()) setErrorFileName('');
                      setSelectedColumns(null);
                      setPage(1);
                    }}
                    rows={3}
                    placeholder={t.batchErrorPlaceholder}
                    className="w-full resize-none rounded-lg border border-[var(--border-subtle)] bg-white p-2 font-mono text-[11px] text-slate-800 outline-none focus:border-amber-500 dark:bg-[#161a23] dark:text-slate-200"
                  />
                </div>
              )}

              {tableResult.summary.reconciliation?.requestError && (
                <p className="mt-1.5 font-mono text-[11px] text-rose-600 dark:text-rose-400">
                  {t.batchRequestErrorPrefix(
                    tableResult.summary.reconciliation.requestError.line ?? 1,
                    tableResult.summary.reconciliation.requestError.message
                  )}
                </p>
              )}
              {tableResult.summary.reconciliation?.errorFileError && (
                <p className="mt-1.5 font-mono text-[11px] text-rose-600 dark:text-rose-400">
                  {t.batchErrorFileErrorPrefix(
                    tableResult.summary.reconciliation.errorFileError.line ?? 1,
                    tableResult.summary.reconciliation.errorFileError.message
                  )}
                </p>
              )}
              {(tableResult.summary.reconciliation?.missingRequestIdCount ?? 0) > 0 && (
                <p
                  role="status"
                  className="mt-1.5 flex items-center gap-1.5 rounded-md border border-amber-500/35 bg-amber-500/10 px-2 py-1 font-mono text-[11px] font-medium text-amber-700 dark:text-amber-300"
                >
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {t.batchMissingRequestIdWarning(
                      tableResult.summary.reconciliation?.missingRequestIdCount ?? 0
                    )}
                  </span>
                </p>
              )}
            </div>
          </section>

          <section className="flex min-h-[380px] flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-sm lg:min-h-0">
            {/* Table controls & export toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-slate-50/80 px-3 py-2 dark:bg-[#0e1117]">
              <div className="flex flex-wrap items-center gap-2">
                {aiFormatLabel && (
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-indigo-500/35 bg-indigo-500/10 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-200">
                    <input
                      type="checkbox"
                      checked={aiCleanExtract}
                      onChange={(e) => {
                        setAiCleanExtract(e.target.checked);
                        setSelectedColumns(null);
                        setPage(1);
                      }}
                      className="h-3.5 w-3.5 rounded accent-indigo-500"
                    />
                    <Bot className="h-3.5 w-3.5" />
                    <span>{t.aiCleanExtract}</span>
                  </label>
                )}

                {(!aiFormatLabel || !aiCleanExtract) && (
                  <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5 dark:bg-black/40">
                    <button
                      type="button"
                      onClick={() => {
                        setFlattenNested(true);
                        setSelectedColumns(null);
                      }}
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
                      onClick={() => {
                        setFlattenNested(false);
                        setSelectedColumns(null);
                      }}
                      className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        !flattenNested
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-[#232836] dark:text-white'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                      }`}
                    >
                      {t.keepJsonStrings}
                    </button>
                  </div>
                )}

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
                  allColumns={tableResult.preview.columns}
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
                  onClick={() => void handleExportTable('xlsx')}
                  disabled={!!tableResult.error || visiblePreview.rawRowCount === 0 || isExporting}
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
                  onClick={() => void handleExportTable('csv')}
                  disabled={!!tableResult.error || visiblePreview.rawRowCount === 0 || isExporting}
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

            {/* Live AI Batch / Token / Reconciliation Summary Bar */}
            {(aiFormatLabel || tableResult.summary.reconciliation?.active || isWorkerParsing) && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-indigo-500/[0.05] px-3 py-1.5 text-[11px]">
                <div className="flex flex-wrap items-center gap-2 font-mono">
                  {aiFormatLabel && (
                    <span className="inline-flex items-center gap-1 rounded bg-indigo-500/15 px-2 py-0.5 font-semibold text-indigo-700 dark:text-indigo-200">
                      <Bot className="h-3 w-3" />
                      {aiFormatLabel}
                    </span>
                  )}
                  {tableResult.summary.reconciliation?.active &&
                    tableResult.summary.reconciliation.requestCount > 0 && (
                      <>
                        <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300">
                          {t.batchSummaryMatched(
                            tableResult.summary.reconciliation.matchedCount,
                            tableResult.summary.reconciliation.requestCount -
                              tableResult.summary.reconciliation.duplicateRequestCount
                          )}
                        </span>
                        {tableResult.summary.reconciliation.missingCount > 0 && (
                          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-semibold text-amber-700 dark:text-amber-300">
                            {t.batchSummaryMissing(
                              tableResult.summary.reconciliation.missingCount
                            )}
                          </span>
                        )}
                        {tableResult.summary.reconciliation.duplicateRequestCount +
                          tableResult.summary.reconciliation.duplicateResponseCount >
                          0 && (
                          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-semibold text-amber-700 dark:text-amber-300">
                            {t.batchSummaryDuplicates(
                              tableResult.summary.reconciliation.duplicateRequestCount +
                                tableResult.summary.reconciliation.duplicateResponseCount
                            )}
                          </span>
                        )}
                        {tableResult.summary.reconciliation.statusConflictCount > 0 && (
                          <span className="rounded bg-rose-500/15 px-1.5 py-0.5 font-semibold text-rose-700 dark:text-rose-300">
                            {t.batchSummaryStatusConflict(
                              tableResult.summary.reconciliation.statusConflictCount
                            )}
                          </span>
                        )}
                        {tableResult.summary.reconciliation.orphanResponseCount > 0 && (
                          <span className="rounded bg-violet-500/15 px-1.5 py-0.5 font-semibold text-violet-700 dark:text-violet-300">
                            {t.batchSummaryOrphans(
                              tableResult.summary.reconciliation.orphanResponseCount
                            )}
                          </span>
                        )}
                        {(tableResult.summary.reconciliation.missingRequestIdCount ?? 0) > 0 && (
                          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-semibold text-amber-700 dark:text-amber-300">
                            {t.batchMissingRequestIdWarning(
                              tableResult.summary.reconciliation.missingRequestIdCount ?? 0
                            )}
                          </span>
                        )}
                      </>
                    )}
                  {tableResult.summary.reconciliation &&
                    tableResult.summary.reconciliation.errorFileCount > 0 && (
                      <span className="rounded bg-rose-500/15 px-1.5 py-0.5 font-medium text-rose-700 dark:text-rose-300">
                        {t.batchSummaryErrorFile(
                          tableResult.summary.reconciliation.errorFileCount
                        )}
                      </span>
                    )}
                  {tableResult.summary.totalRecords > 0 && (
                    <>
                      <span
                        className={`rounded px-1.5 py-0.5 font-medium ${
                          tableResult.summary.errorCount > 0 ||
                          (tableResult.summary.successCount === 0 &&
                            tableResult.summary.needsReviewCount > 0)
                            ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                            : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {t.aiSummarySuccess(
                          tableResult.summary.successCount,
                          tableResult.summary.errorCount
                        )}
                      </span>
                      {tableResult.summary.needsReviewCount > 0 && (
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-semibold text-amber-700 dark:text-amber-300">
                          {t.aiSummaryNeedsReview(tableResult.summary.needsReviewCount)}
                        </span>
                      )}
                      {tableResult.summary.silentDropCount > 0 && (
                        <span className="rounded bg-rose-500/15 px-1.5 py-0.5 font-semibold text-rose-700 dark:text-rose-300">
                          {t.aiSummarySilentDrop(tableResult.summary.silentDropCount)}
                        </span>
                      )}
                      {tableResult.summary.totalTokens > 0 && (
                        <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-slate-700 dark:bg-white/10 dark:text-slate-200">
                          {t.aiSummaryTokens(
                            tableResult.summary.totalTokens,
                            tableResult.summary.isEstimatedTokens
                          )}
                        </span>
                      )}
                      {tableResult.summary.estimatedCostUsd > 0 && (
                        <span
                          className="rounded bg-emerald-500/12 px-1.5 py-0.5 font-medium text-emerald-700 dark:text-emerald-300"
                          title={t.aiSummaryCostHint}
                        >
                          {t.aiSummaryCost(tableResult.summary.estimatedCostUsd)}
                        </span>
                      )}
                      {tableResult.summary.schemaIssueCount > 0 && (
                        <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-rose-700 dark:text-rose-300">
                          {t.aiSummarySchemaIssues(tableResult.summary.schemaIssueCount)}
                        </span>
                      )}
                    </>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {tableResult.summary.reconciliation &&
                    tableResult.summary.reconciliation.retryableCount > 0 &&
                    tableResult.retryJsonl && (
                      <button
                        type="button"
                        onClick={handleExportRetryJsonl}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-amber-600 px-2.5 py-1 font-sans text-[11px] font-semibold text-white shadow-xs transition-colors hover:bg-amber-500"
                      >
                        <Download className="h-3 w-3" />
                        <span>
                          {t.batchExportRetryBtn(
                            tableResult.summary.reconciliation.retryableCount
                          )}
                        </span>
                      </button>
                    )}

                  {isWorkerParsing && (
                    <span className="inline-flex items-center gap-1.5 font-mono text-indigo-600 dark:text-indigo-300">
                      <Cpu className="h-3.5 w-3.5 animate-pulse" />
                      {t.processingInWorker}
                    </span>
                  )}
                </div>
              </div>
            )}

            {excelTruncationInfo.cellCount > 0 && (
              <div className="flex items-center gap-1.5 border-b border-amber-500/25 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-700 dark:text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {t.excelTruncationWarning(
                    excelTruncationInfo.cellCount,
                    excelTruncationInfo.maxLength
                  )}
                </span>
              </div>
            )}

            <div className="min-h-0 flex-1 overflow-auto">
              {visiblePreview.columns.length === 0 || visiblePreview.rawRowCount === 0 ? (
                <div className="flex h-full min-h-[240px] flex-col items-center justify-center gap-2 p-6 text-center text-slate-400 dark:text-slate-500">
                  <Table2 className="h-8 w-8 opacity-40" />
                  <p className="text-xs">
                    {isWorkerParsing
                      ? t.processingInWorker
                      : tableResult.error
                        ? t.jsonlEmptyTableError
                        : t.jsonlEmptyTableHint}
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
                          className="max-w-[280px] truncate border-b border-r border-[var(--border-subtle)] px-3 py-2 font-semibold whitespace-nowrap"
                          title={col}
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {pagedRows.map((row, idx) => {
                      const rowIndex = (safePage - 1) * pageSize + idx + 1;
                      return (
                        <tr
                          key={rowIndex}
                          className="transition-colors hover:bg-indigo-500/[0.04] dark:hover:bg-white/[0.03]"
                        >
                          <td className="border-r border-[var(--border-subtle)] bg-slate-50/50 px-3 py-2 text-center text-slate-400 dark:bg-white/[0.01] dark:text-slate-500">
                            {rowIndex}
                          </td>
                          {visiblePreview.columns.map((col) => {
                            const val = row[col];
                            return (
                              <td
                                key={col}
                                className="max-w-[320px] truncate border-r border-[var(--border-subtle)] px-3 py-2 text-slate-700 dark:text-slate-200"
                                title={val === null || val === undefined ? 'null' : String(val)}
                              >
                                {renderCell(col, val)}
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

            {visiblePreview.rawRowCount > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-slate-50/70 px-3 py-2 text-xs text-slate-600 dark:bg-[#0e1117] dark:text-slate-400">
                <div className="flex items-center gap-2">
                  <span>{t.perPage}</span>
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPage(1);
                    }}
                    className="cursor-pointer rounded border border-[var(--border-subtle)] bg-white px-2 py-0.5 font-mono text-xs text-slate-800 outline-none dark:bg-[#161a23] dark:text-slate-200"
                  >
                    {[20, 50, 100, 200].map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                  <span className="font-mono">
                    {t.showingRange(
                      (safePage - 1) * pageSize + 1,
                      Math.min(safePage * pageSize, visiblePreview.rawRowCount),
                      visiblePreview.rawRowCount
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
                    <ChevronsLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={safePage <= 1}
                    className="cursor-pointer rounded p-1 hover:bg-slate-200/70 disabled:cursor-not-allowed disabled:opacity-35 dark:hover:bg-white/10"
                    title={t.prevPage}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="px-2 font-mono text-xs">
                    {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safePage >= totalPages}
                    className="cursor-pointer rounded p-1 hover:bg-slate-200/70 disabled:cursor-not-allowed disabled:opacity-35 dark:hover:bg-white/10"
                    title={t.nextPage}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage(totalPages)}
                    disabled={safePage >= totalPages}
                    className="cursor-pointer rounded p-1 hover:bg-slate-200/70 disabled:cursor-not-allowed disabled:opacity-35 dark:hover:bg-white/10"
                    title={t.lastPage}
                  >
                    <ChevronsRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Mode 2: JSONL -> JSON Array */}
      {mode === 'jsonl-to-json' && (
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-2">
          <section className="flex min-h-[360px] flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-sm lg:min-h-0">
            <PaneToolbar
              title={t.jsonlSourceTitle}
              badgeText={t.badgeSource}
              badgeColor="indigo"
              value={jsonlInput}
              t={t}
              acceptFileTypes=".jsonl,.ndjson,.json,.log,.txt"
              onLoadSample={() => {
                handleLoadJsonlContent(SAMPLE_JSONL);
                onToast(t.jsonlSampleLoaded, 'info');
              }}
              onPasteValue={(text) => handleLoadJsonlContent(text)}
              onUploadFile={(content, fileName) => handleLoadJsonlContent(content, fileName)}
              onDownload={() => {
                downloadTextFile(jsonlInput, 'source.jsonl', 'application/x-ndjson;charset=utf-8');
                onToast(t.toastDownloaded('source.jsonl'), 'info');
              }}
              onClear={() => {
                setJsonlInput('');
                setLargeFileMeta(null);
              }}
              onToast={onToast}
            />
            <div className="min-h-0 flex-1">
              <CodeEditor
                value={jsonlInput}
                onChange={setJsonlInput}
                language="json"
                theme={theme}
                t={t}
                placeholder={t.jsonlPlaceholder}
                error={jsonlToJsonResult.error}
              />
            </div>
            {skippedSummaryText && (
              <div className="flex items-center gap-2 border-t border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>{skippedSummaryText}</span>
              </div>
            )}
            {unsafeJsonlPrecisionNums.length > 0 && (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-700 dark:text-amber-300"
              >
                <span className="inline-flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {formatPrecisionWarning(
                      unsafeJsonlPrecisionBreakdown.intCount,
                      unsafeJsonlPrecisionBreakdown.decimalCount
                    )}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={handleProtectJsonlPrecision}
                  className="cursor-pointer rounded-md bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-800 transition-colors hover:bg-amber-500/30 dark:text-amber-200"
                >
                  {t.protectLongIdsBtn}
                </button>
              </div>
            )}
          </section>

          <section className="flex min-h-[360px] flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-sm lg:min-h-0">
            <PaneToolbar
              title={t.jsonOutputTitle}
              badgeText={t.jsonlRecordsUnit(jsonlToJsonResult.count)}
              badgeColor="emerald"
              value={jsonlToJsonResult.output}
              t={t}
              hideSample
              hidePaste
              hideUpload
              onDownload={() => {
                downloadTextFile(
                  jsonlToJsonResult.output,
                  'converted.json',
                  'application/json;charset=utf-8'
                );
                onToast(t.toastDownloaded('converted.json'), 'info');
              }}
              onToast={onToast}
              extraActions={
                <div className="mr-1 inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setJsonPretty(true);
                      setJsonIndent((prev) => (prev === 2 ? 4 : 2));
                    }}
                    className="cursor-pointer rounded-md border border-[var(--border-subtle)] px-2 py-1 font-mono text-[11px] font-medium text-slate-600 transition-colors hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-white/10"
                  >
                    {jsonIndent}sp
                  </button>
                  <button
                    type="button"
                    onClick={() => setJsonPretty((prev) => !prev)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-white/10"
                  >
                    {jsonPretty ? (
                      <>
                        <Minimize2 className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">{t.minify}</span>
                      </>
                    ) : (
                      <>
                        <Braces className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">{t.prettyPrint}</span>
                      </>
                    )}
                  </button>
                </div>
              }
            />
            <div className="min-h-0 flex-1">
              <CodeEditor
                value={jsonlToJsonResult.output}
                language="json"
                theme={theme}
                t={t}
                readOnly
                placeholder={t.jsonPlaceholder}
              />
            </div>
          </section>
        </div>
      )}

      {/* Mode 3: JSON -> JSONL */}
      {mode === 'json-to-jsonl' && (
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-2">
          <section className="flex min-h-[360px] flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-sm lg:min-h-0">
            <PaneToolbar
              title={t.jsonDataSource}
              badgeText={t.badgeSource}
              badgeColor="indigo"
              value={jsonSource}
              t={t}
              acceptFileTypes=".json"
              onLoadSample={() => {
                setJsonSource(SAMPLE_JSON_FOR_JSONL);
                onToast(t.toastJsonSampleLoaded, 'info');
              }}
              onPasteValue={setJsonSource}
              onUploadFile={(content) => setJsonSource(content)}
              onDownload={() => {
                downloadTextFile(jsonSource, 'source.json', 'application/json;charset=utf-8');
                onToast(t.toastDownloaded('source.json'), 'info');
              }}
              onClear={() => setJsonSource('')}
              onToast={onToast}
              extraActions={
                <div className="flex items-center gap-0.5">
                  {jsonToJsonlResult.error && (
                    <button
                      type="button"
                      onClick={handleAutoFixJsonSource}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-amber-500/15 px-2 py-1 text-xs font-semibold text-amber-700 transition-colors hover:bg-amber-500/25 dark:text-amber-300"
                      title={t.actionAutoFixTitle}
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                      <span>{t.actionAutoFix}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleFormatJsonSource}
                    disabled={!jsonSource.trim()}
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
              <CodeEditor
                value={jsonSource}
                onChange={setJsonSource}
                language="json"
                theme={theme}
                t={t}
                placeholder={t.excelJsonPlaceholder}
                error={jsonToJsonlResult.error}
              />
            </div>
            {unsafeJsonSourcePrecisionNums.length > 0 && (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-700 dark:text-amber-300"
              >
                <span className="inline-flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {formatPrecisionWarning(
                      unsafeJsonSourcePrecisionBreakdown.intCount,
                      unsafeJsonSourcePrecisionBreakdown.decimalCount
                    )}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={handleProtectJsonSourcePrecision}
                  className="cursor-pointer rounded-md bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-800 transition-colors hover:bg-amber-500/30 dark:text-amber-200"
                >
                  {t.protectLongIdsBtn}
                </button>
              </div>
            )}
          </section>

          <section className="flex min-h-[360px] flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-sm lg:min-h-0">
            <PaneToolbar
              title={t.jsonlOutputTitle}
              badgeText={t.jsonlRecordsUnit(jsonToJsonlResult.count)}
              badgeColor="emerald"
              value={jsonToJsonlResult.output}
              t={t}
              hideSample
              hidePaste
              hideUpload
              onDownload={() => {
                downloadTextFile(
                  jsonToJsonlResult.output,
                  'dataset.jsonl',
                  'application/x-ndjson;charset=utf-8'
                );
                onToast(t.toastDownloaded('dataset.jsonl'), 'info');
              }}
              onToast={onToast}
            />
            <div className="min-h-0 flex-1">
              <CodeEditor
                value={jsonToJsonlResult.output}
                language="json"
                theme={theme}
                t={t}
                readOnly
                placeholder={t.jsonlOutputPlaceholder}
              />
            </div>
          </section>
        </div>
      )}

      {/* Mode 4: Excel / CSV -> JSONL */}
      {mode === 'excel-to-jsonl' && (
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-[360px_1fr]">
          <section className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-sm">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  void handleWorkbookUpload(file);
                }
                e.target.value = '';
              }}
            />

            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 text-center transition-all ${
                isDragging
                  ? 'border-indigo-500 bg-indigo-500/10'
                  : 'border-[var(--border-subtle)] bg-slate-50/70 hover:border-indigo-400/60 hover:bg-indigo-500/[0.04] dark:bg-white/[0.02]'
              }`}
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                <FileUp className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                  {isParsingFile ? t.parsingWorkbook : t.dropzoneTitle}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t.dropzoneHintPrefix} <span className="font-mono">.xlsx</span>,{' '}
                  <span className="font-mono">.xls</span>, <span className="font-mono">.csv</span>
                </p>
              </div>
            </div>

            {workbook ? (
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-slate-50/80 p-3 dark:bg-white/[0.03]">
                  <div className="min-w-0">
                    <p
                      className="truncate font-mono text-xs font-semibold text-slate-800 dark:text-slate-100"
                      title={workbook.fileName}
                    >
                      {workbook.fileName}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {formatBytes(workbook.fileSize)} ·{' '}
                      {t.sheetCountLabel(workbook.sheets.length)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setWorkbook(null);
                      setSelectedSheet('');
                    }}
                    className="cursor-pointer rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
                    title={t.clearUploadedFile}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                    <Layers className="h-3.5 w-3.5 text-indigo-500" />
                    <span>{t.selectSheet}</span>
                  </label>
                  <select
                    value={selectedSheet}
                    onChange={(e) => setSelectedSheet(e.target.value)}
                    className="w-full cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-indigo-500 dark:bg-[#161a23] dark:text-slate-100"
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

                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] px-2.5 py-2 text-xs text-slate-700 transition-colors hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/[0.03]">
                  <div className="space-y-0.5">
                    <div className="font-medium">{t.unflattenTitle}</div>
                    <div className="text-[11px] text-slate-400 dark:text-slate-500">
                      {t.unflattenDesc}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={unflattenKeys}
                    onChange={(e) => setUnflattenKeys(e.target.checked)}
                    className="h-3.5 w-3.5 shrink-0 rounded accent-indigo-500"
                  />
                </label>
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-slate-50/40 p-4 text-center text-xs text-slate-500 dark:bg-white/[0.015] dark:text-slate-400">
                <FileCode2 className="mb-2 h-6 w-6 opacity-40" />
                <p>{t.localProcessingNoteLine1}</p>
                <p className="mt-1">{t.localProcessingNoteLine2}</p>
              </div>
            )}
          </section>

          <section className="flex min-h-[380px] flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-sm lg:min-h-0">
            <PaneToolbar
              title={t.jsonlOutputTitle}
              badgeText={
                workbook
                  ? t.jsonlRecordsUnit(workbookJsonlResult.count)
                  : t.badgeWaitingUpload
              }
              badgeColor={workbook ? 'emerald' : 'amber'}
              value={workbookJsonlResult.output}
              t={t}
              hideSample
              hidePaste
              hideUpload
              onDownload={() => {
                const baseName = sanitizeBaseFilename(
                  workbook?.fileName || 'sheet',
                  'sheet'
                );
                const filename = `${baseName}.jsonl`;
                downloadTextFile(
                  workbookJsonlResult.output,
                  filename,
                  'application/x-ndjson;charset=utf-8'
                );
                onToast(t.toastDownloaded(filename), 'info');
              }}
              onToast={onToast}
            />
            <div className="min-h-0 flex-1">
              <CodeEditor
                value={workbookJsonlResult.output}
                language="json"
                theme={theme}
                t={t}
                readOnly
                placeholder={t.jsonlOutputPlaceholder}
              />
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

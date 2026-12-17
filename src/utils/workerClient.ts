import type { ParseErrorInfo, TablePreviewData } from '../types/index.ts';
import type { WorkerRequest, WorkerResponse } from '../workers/dataWorker.ts';
import {
  extractAiJsonlDataset,
  reconcileAiBatchDataset,
  type AiJsonlSummary,
} from './aiBatchJsonl.ts';
import {
  buildCsvContent,
  buildXlsxArrayBuffer,
  jsonToTableData,
  recordsToTablePreview,
} from './excelJson.ts';
import {
  downloadTextFile,
  sanitizeBaseFilename,
  triggerBlobDownload,
} from './fileHelpers.ts';
import {
  parseJsonlWithDiagnostics,
  type SkippedJsonlLine,
} from './jsonl.ts';

export const LARGE_FILE_EDITOR_THRESHOLD_BYTES = 1024 * 1024; // 1 MB
export const WORKER_OFFLOAD_THRESHOLD_BYTES = 150 * 1024; // 150 KB

export function filterPreviewColumns(
  preview: TablePreviewData,
  selectedColumns: string[] | null
): TablePreviewData {
  if (!selectedColumns || selectedColumns.length === 0) {
    return preview;
  }
  const allowed = new Set(selectedColumns);
  const columns = preview.columns.filter((c) => allowed.has(c));
  if (columns.length === preview.columns.length) {
    return preview;
  }
  const rows = preview.rows.map((row) => {
    const out: Record<string, string | number | boolean | null> = {};
    for (const col of columns) {
      out[col] = row[col];
    }
    return out;
  });
  return {
    columns,
    rows,
    rawRowCount: rows.length,
  };
}

let sharedWorker: Worker | null = null;
let nextRequestId = 1;
const pending = new Map<
  number,
  { resolve: (res: WorkerResponse) => void; reject: (err: Error) => void }
>();

function getWorker(): Worker | null {
  if (typeof window === 'undefined' || typeof Worker === 'undefined') {
    return null;
  }
  if (sharedWorker) return sharedWorker;

  try {
    const worker = new Worker(
      new URL('../workers/dataWorker.ts', import.meta.url),
      { type: 'module' }
    );
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const res = event.data;
      const entry = pending.get(res.id);
      if (!entry) return;
      pending.delete(res.id);
      if (res.type === 'error') {
        entry.reject(new Error(res.message));
      } else {
        entry.resolve(res);
      }
    };
    worker.onerror = (event) => {
      const err = new Error(event.message || 'Worker execution failed');
      for (const [, entry] of pending) {
        entry.reject(err);
      }
      pending.clear();
      sharedWorker = null;
    };
    sharedWorker = worker;
    return worker;
  } catch {
    return null;
  }
}

function sendWorkerRequest(
  payload:
    | Omit<Extract<WorkerRequest, { type: 'parse-jsonl-table' }>, 'id'>
    | Omit<Extract<WorkerRequest, { type: 'parse-json-table' }>, 'id'>
    | Omit<Extract<WorkerRequest, { type: 'export-table' }>, 'id'>
): Promise<WorkerResponse> {
  const worker = getWorker();
  if (!worker) {
    return Promise.reject(new Error('Web Worker unavailable'));
  }
  const id = nextRequestId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    worker.postMessage({ ...payload, id });
  });
}

export interface JsonlTableParseOutput {
  preview: TablePreviewData;
  summary: AiJsonlSummary;
  retryJsonl: string;
  error: ParseErrorInfo | null;
  skippedLines: SkippedJsonlLine[];
}

export function parseJsonlTableSync(
  text: string,
  options: {
    requestText?: string;
    errorText?: string;
    flattenNested: boolean;
    skipInvalidLines: boolean;
    aiCleanExtract: boolean;
  }
): JsonlTableParseOutput {
  const parsed = parseJsonlWithDiagnostics(text, {
    skipInvalidLines: options.skipInvalidLines,
  });

  if (parsed.error) {
    return {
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
      error: parsed.error,
      skippedLines: parsed.skippedLines,
    };
  }

  const hasAuxFiles = Boolean(
    (options.requestText && options.requestText.trim()) ||
      (options.errorText && options.errorText.trim())
  );
  const aiResult = hasAuxFiles
    ? reconcileAiBatchDataset(parsed.items, options.requestText ?? '', {
        errorText: options.errorText,
        flattenFallback: options.flattenNested,
        skipInvalidLines: options.skipInvalidLines,
      })
    : {
        ...extractAiJsonlDataset(parsed.items, options.flattenNested),
        retryJsonl: '',
      };

  const preview =
    hasAuxFiles || options.aiCleanExtract
      ? aiResult.preview
      : parsed.items.length > 0
        ? recordsToTablePreview(parsed.items, options.flattenNested)
        : { columns: [], rows: [], rawRowCount: 0 };

  return {
    preview,
    summary: aiResult.summary,
    retryJsonl: aiResult.retryJsonl,
    error: null,
    skippedLines: parsed.skippedLines,
  };
}

export async function parseJsonlTableAsync(
  text: string,
  options: {
    requestText?: string;
    errorText?: string;
    flattenNested: boolean;
    skipInvalidLines: boolean;
    aiCleanExtract: boolean;
  }
): Promise<JsonlTableParseOutput> {
  const combinedLength =
    text.length +
    (options.requestText?.length ?? 0) +
    (options.errorText?.length ?? 0);
  if (combinedLength < WORKER_OFFLOAD_THRESHOLD_BYTES) {
    return parseJsonlTableSync(text, options);
  }
  try {
    const res = await sendWorkerRequest({
      type: 'parse-jsonl-table',
      text,
      requestText: options.requestText,
      errorText: options.errorText,
      flattenNested: options.flattenNested,
      skipInvalidLines: options.skipInvalidLines,
      aiCleanExtract: options.aiCleanExtract,
    });
    if (res.type === 'parse-jsonl-table') {
      return {
        preview: res.preview,
        summary: res.summary,
        retryJsonl: res.retryJsonl,
        error: res.error,
        skippedLines: res.skippedLines,
      };
    }
  } catch {
    // Fallback to sync
  }
  return parseJsonlTableSync(text, options);
}

export async function parseJsonTableAsync(
  text: string,
  flattenNested: boolean
): Promise<{ preview: TablePreviewData; error: ParseErrorInfo | null }> {
  if (text.length < WORKER_OFFLOAD_THRESHOLD_BYTES) {
    return jsonToTableData(text, flattenNested);
  }
  try {
    const res = await sendWorkerRequest({
      type: 'parse-json-table',
      text,
      flattenNested,
    });
    if (res.type === 'parse-json-table') {
      return { preview: res.preview, error: res.error };
    }
  } catch {
    // Fallback to sync
  }
  return jsonToTableData(text, flattenNested);
}

export async function exportTableOffThread(
  preview: TablePreviewData,
  format: 'xlsx' | 'csv',
  rawFilename: string,
  selectedColumns: string[] | null = null
): Promise<string> {
  const filtered = filterPreviewColumns(preview, selectedColumns);
  const baseName = sanitizeBaseFilename(rawFilename, 'snapkitlab-export');
  const finalName = `${baseName}.${format}`;

  // Use Web Worker for medium/large tables so UI never stalls during XLSX compression
  if (filtered.rawRowCount >= 500) {
    try {
      const res = await sendWorkerRequest({
        type: 'export-table',
        preview: filtered,
        format,
      });
      if (res.type === 'export-table') {
        if (format === 'csv' && typeof res.csvText === 'string') {
          downloadTextFile(res.csvText, finalName, 'text/csv;charset=utf-8');
          return finalName;
        }
        if (format === 'xlsx' && res.xlsxBuffer) {
          const blob = new Blob([res.xlsxBuffer], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          });
          triggerBlobDownload(blob, finalName);
          return finalName;
        }
      }
    } catch {
      // Fallback to main thread
    }
  }

  if (format === 'csv') {
    downloadTextFile(buildCsvContent(filtered), finalName, 'text/csv;charset=utf-8');
    return finalName;
  }

  const buffer = buildXlsxArrayBuffer(filtered);
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerBlobDownload(blob, finalName);
  return finalName;
}

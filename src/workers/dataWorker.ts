import type { ParseErrorInfo, TablePreviewData } from '../types/index.ts';
import {
  extractAiJsonlDataset,
  reconcileAiBatchDataset,
  type AiJsonlSummary,
} from '../utils/aiBatchJsonl.ts';
import {
  buildCsvContent,
  buildXlsxArrayBuffer,
  jsonToTableData,
  recordsToTablePreview,
} from '../utils/excelJson.ts';
import {
  parseJsonlWithDiagnostics,
  type SkippedJsonlLine,
} from '../utils/jsonl.ts';

export type WorkerRequest =
  | {
      id: number;
      type: 'parse-jsonl-table';
      text: string;
      requestText?: string;
      errorText?: string;
      flattenNested: boolean;
      skipInvalidLines: boolean;
      aiCleanExtract: boolean;
    }
  | {
      id: number;
      type: 'parse-json-table';
      text: string;
      flattenNested: boolean;
    }
  | {
      id: number;
      type: 'export-table';
      preview: TablePreviewData;
      format: 'xlsx' | 'csv';
    };

export type WorkerResponse =
  | {
      id: number;
      type: 'parse-jsonl-table';
      preview: TablePreviewData;
      summary: AiJsonlSummary;
      retryJsonl: string;
      error: ParseErrorInfo | null;
      skippedLines: SkippedJsonlLine[];
    }
  | {
      id: number;
      type: 'parse-json-table';
      preview: TablePreviewData;
      error: ParseErrorInfo | null;
    }
  | {
      id: number;
      type: 'export-table';
      format: 'xlsx' | 'csv';
      xlsxBuffer?: ArrayBuffer;
      csvText?: string;
    }
  | {
      id: number;
      type: 'error';
      message: string;
    };

const EMPTY_SUMMARY: AiJsonlSummary = {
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
};

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const req = event.data;
  try {
    if (req.type === 'parse-jsonl-table') {
      const parsed = parseJsonlWithDiagnostics(req.text, {
        skipInvalidLines: req.skipInvalidLines,
      });

      if (parsed.error) {
        const res: WorkerResponse = {
          id: req.id,
          type: 'parse-jsonl-table',
          preview: { columns: [], rows: [], rawRowCount: 0 },
          summary: EMPTY_SUMMARY,
          retryJsonl: '',
          error: parsed.error,
          skippedLines: parsed.skippedLines,
        };
        self.postMessage(res);
        return;
      }

      const hasAuxFiles = Boolean(
        (req.requestText && req.requestText.trim()) ||
          (req.errorText && req.errorText.trim())
      );
      const aiResult = hasAuxFiles
        ? reconcileAiBatchDataset(parsed.items, req.requestText ?? '', {
            errorText: req.errorText,
            flattenFallback: req.flattenNested,
            skipInvalidLines: req.skipInvalidLines,
          })
        : {
            ...extractAiJsonlDataset(parsed.items, req.flattenNested),
            retryJsonl: '',
          };

      const preview =
        hasAuxFiles || req.aiCleanExtract
          ? aiResult.preview
          : parsed.items.length > 0
            ? recordsToTablePreview(parsed.items, req.flattenNested)
            : { columns: [], rows: [], rawRowCount: 0 };

      const res: WorkerResponse = {
        id: req.id,
        type: 'parse-jsonl-table',
        preview,
        summary: aiResult.summary,
        retryJsonl: aiResult.retryJsonl,
        error: null,
        skippedLines: parsed.skippedLines,
      };
      self.postMessage(res);
      return;
    }

    if (req.type === 'parse-json-table') {
      const result = jsonToTableData(req.text, req.flattenNested);
      const res: WorkerResponse = {
        id: req.id,
        type: 'parse-json-table',
        preview: result.preview,
        error: result.error,
      };
      self.postMessage(res);
      return;
    }

    if (req.type === 'export-table') {
      if (req.format === 'csv') {
        const csvText = buildCsvContent(req.preview);
        const res: WorkerResponse = {
          id: req.id,
          type: 'export-table',
          format: 'csv',
          csvText,
        };
        self.postMessage(res);
        return;
      }

      const xlsxBuffer = buildXlsxArrayBuffer(req.preview);
      const res: WorkerResponse = {
        id: req.id,
        type: 'export-table',
        format: 'xlsx',
        xlsxBuffer,
      };
      self.postMessage(res, { transfer: [xlsxBuffer] });
    }
  } catch (err) {
    const res: WorkerResponse = {
      id: req.id,
      type: 'error',
      message: err instanceof Error ? err.message : String(err),
    };
    self.postMessage(res);
  }
};

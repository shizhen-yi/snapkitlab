import type {
  ParseErrorInfo,
  ParsedWorkbook,
  TablePreviewData,
} from '../types/index.ts';
import {
  preserveUnsafeJsonNumbers,
  restorePreservedJsonNumbers,
} from './bigIntGuard.ts';
import { recordsToTablePreview, unflattenRecord } from './excelJson.ts';
import { extractJsonError, parseJsonWithDiagnostics } from './yamlJson.ts';

export const SAMPLE_JSONL = [
  '{"custom_id":"req-0001","model":"gpt-4o-mini","status":"completed","usage":{"prompt_tokens":142,"completion_tokens":88},"meta":{"region":"us-east","lang":"en"},"tags":["batch","support"]}',
  '{"custom_id":"req-0002","model":"gpt-4o-mini","status":"completed","usage":{"prompt_tokens":310,"completion_tokens":205},"meta":{"region":"ap-east","lang":"zh","note":"中文测试，含逗号"},"tags":["batch","summary"]}',
  '{"custom_id":"req-0003","model":"gpt-4o","status":"rate_limited","usage":{"prompt_tokens":95,"completion_tokens":0},"meta":{"region":"eu-west","lang":"en","retryAfter":12},"tags":["retry"]}',
  '{"custom_id":"req-0004","model":"claude-3.5","status":"completed","usage":{"prompt_tokens":512,"completion_tokens":340},"meta":{"region":"us-west","lang":"en"},"tags":["eval","rag"]}',
].join('\n');

export const SAMPLE_JSON_FOR_JSONL = `[
  {
    "id": "00101",
    "event": "inference.completed",
    "model": "gpt-4o-mini",
    "metrics": { "latencyMs": 420, "tokens": 230 },
    "ok": true
  },
  {
    "id": "00102",
    "event": "inference.completed",
    "model": "gemini-2.5-flash",
    "metrics": { "latencyMs": 285, "tokens": 410 },
    "ok": true
  },
  {
    "id": "00103",
    "event": "inference.failed",
    "model": "gpt-4o",
    "metrics": { "latencyMs": 1205, "tokens": 0 },
    "ok": false
  }
]`;

export interface SkippedJsonlLine {
  line: number;
  message: string;
}

export interface JsonlParseResult {
  items: unknown[];
  error: ParseErrorInfo | null;
  totalNonEmptyLines: number;
  skippedLines: SkippedJsonlLine[];
}

export function parseJsonlWithDiagnostics(
  text: string,
  options?: { skipInvalidLines?: boolean }
): JsonlParseResult {
  const skipInvalidLines = options?.skipInvalidLines ?? false;
  const trimmed = text.trim();
  if (!trimmed) {
    return {
      items: [],
      error: null,
      totalNonEmptyLines: 0,
      skippedLines: [],
    };
  }

  const rawLines = text.replace(/\r\n/g, '\n').split('\n');
  const items: unknown[] = [];
  const skippedLines: SkippedJsonlLine[] = [];
  let totalNonEmptyLines = 0;

  for (let i = 0; i < rawLines.length; i++) {
    const rawLine = rawLines[i];
    const lineContent = rawLine.trim();
    if (!lineContent) continue;

    totalNonEmptyLines++;
    try {
      items.push(JSON.parse(lineContent));
    } catch (err) {
      const localErr = extractJsonError(lineContent, err);
      const leadingSpaces = rawLine.length - rawLine.trimStart().length;
      const lineNum = i + 1;
      const colNum = (localErr.column ?? 1) + leadingSpaces;

      if (skipInvalidLines) {
        skippedLines.push({
          line: lineNum,
          message: localErr.message,
        });
      } else {
        return {
          items: [],
          error: {
            message: localErr.message,
            line: lineNum,
            column: colNum,
          },
          totalNonEmptyLines,
          skippedLines,
        };
      }
    }
  }

  return {
    items,
    error: null,
    totalNonEmptyLines,
    skippedLines,
  };
}

export function jsonlToTableData(
  jsonlText: string,
  flattenNested: boolean,
  skipInvalidLines = false
): {
  preview: TablePreviewData;
  error: ParseErrorInfo | null;
  skippedLines: SkippedJsonlLine[];
} {
  const parsed = parseJsonlWithDiagnostics(jsonlText, { skipInvalidLines });
  if (parsed.error) {
    return {
      preview: { columns: [], rows: [], rawRowCount: 0 },
      error: parsed.error,
      skippedLines: parsed.skippedLines,
    };
  }

  if (parsed.items.length === 0) {
    return {
      preview: { columns: [], rows: [], rawRowCount: 0 },
      error: null,
      skippedLines: parsed.skippedLines,
    };
  }

  return {
    preview: recordsToTablePreview(parsed.items, flattenNested),
    error: null,
    skippedLines: parsed.skippedLines,
  };
}

export function convertJsonlToJson(
  jsonlText: string,
  options: { pretty: boolean; indent: 2 | 4; skipInvalidLines?: boolean }
): {
  output: string;
  error: ParseErrorInfo | null;
  count: number;
  skippedLines: SkippedJsonlLine[];
} {
  const trimmed = jsonlText.trim();
  if (!trimmed) {
    return { output: '', error: null, count: 0, skippedLines: [] };
  }

  // Preserve >15-digit integers & high-precision decimals verbatim across JSONL -> JSON
  const preserved = preserveUnsafeJsonNumbers(jsonlText);
  const parsed = parseJsonlWithDiagnostics(preserved.sentinelized, {
    skipInvalidLines: options.skipInvalidLines,
  });
  if (parsed.error) {
    // Re-diagnose on original text so line & column offsets match user input verbatim
    const origParsed = parseJsonlWithDiagnostics(jsonlText, {
      skipInvalidLines: options.skipInvalidLines,
    });
    return {
      output: '',
      error: origParsed.error ?? parsed.error,
      count: 0,
      skippedLines: origParsed.skippedLines,
    };
  }

  const rawOutput = options.pretty
    ? JSON.stringify(parsed.items, null, options.indent)
    : JSON.stringify(parsed.items);
  const output = restorePreservedJsonNumbers(
    rawOutput,
    preserved.tokens,
    preserved.prefix
  );

  return {
    output,
    error: null,
    count: parsed.items.length,
    skippedLines: parsed.skippedLines,
  };
}

export function convertJsonToJsonl(
  jsonText: string
): { output: string; error: ParseErrorInfo | null; count: number } {
  const trimmed = jsonText.trim();
  if (!trimmed) {
    return { output: '', error: null, count: 0 };
  }

  // Preserve >15-digit integers & high-precision decimals verbatim across JSON -> JSONL
  const preserved = preserveUnsafeJsonNumbers(jsonText);
  const parsed = parseJsonWithDiagnostics(preserved.sentinelized);
  if (parsed.error) {
    const origParsed = parseJsonWithDiagnostics(jsonText);
    return { output: '', error: origParsed.error ?? parsed.error, count: 0 };
  }

  const records: unknown[] = Array.isArray(parsed.data)
    ? parsed.data
    : [parsed.data];

  const lines = records.map((item) =>
    restorePreservedJsonNumbers(
      JSON.stringify(item),
      preserved.tokens,
      preserved.prefix
    )
  );
  return {
    output: lines.join('\n'),
    error: null,
    count: records.length,
  };
}

export function workbookToJsonlString(
  workbook: ParsedWorkbook,
  selectedSheet: string,
  options: { unflatten: boolean }
): { output: string; count: number } {
  const transformRows = (rows: Record<string, unknown>[]) =>
    options.unflatten ? rows.map(unflattenRecord) : rows;

  const records: Record<string, unknown>[] = [];
  if (selectedSheet === '__ALL__') {
    for (const sheet of workbook.sheets) {
      const sheetRows = transformRows(sheet.rows);
      for (const row of sheetRows) {
        records.push({ _sheet: sheet.name, ...row });
      }
    }
  } else {
    const sheet =
      workbook.sheets.find((s) => s.name === selectedSheet) ?? workbook.sheets[0];
    if (sheet) {
      records.push(...transformRows(sheet.rows));
    }
  }

  return {
    output: records.map((row) => JSON.stringify(row)).join('\n'),
    count: records.length,
  };
}

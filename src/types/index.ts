export type ThemeMode = 'dark' | 'light';

export type Language = 'en' | 'zh';

export type MainTab = 'json-yaml' | 'json-excel' | 'jsonl' | 'excel-diff';

export type PageId =
  | 'home'
  | 'json-to-yaml'
  | 'yaml-to-json'
  | 'json-to-excel'
  | 'excel-to-json'
  | 'json-to-csv'
  | 'csv-to-json'
  | 'jsonl-to-excel'
  | 'jsonl-to-csv'
  | 'jsonl-to-json'
  | 'json-to-jsonl'
  | 'openai-batch-jsonl-to-excel'
  | 'excel-csv-diff'
  | 'guides'
  | 'guide-openai-batch-jsonl'
  | 'guide-openai-batch-status-zero'
  | 'guide-excel-csv-reconciliation'
  | 'guide-diffchecker-local-excel-diff'
  | 'guide-bigint-snowflake-ids'
  | 'guide-flatten-nested-json'
  | 'guide-csv-utf8-bom'
  | 'guide-yaml-norway-problem'
  | 'guide-wps-excel-date-timezone-shift'
  | 'guide-openai-anthropic-gemini-batch-api-comparison'
  | 'about'
  | 'privacy'
  | 'terms';

export interface ParseErrorInfo {
  message: string;
  line: number | null;
  column: number | null;
}

export interface JsonToYamlOptions {
  indent: 2 | 4;
  forceQuotes: boolean;
  sortKeys: boolean;
}

export interface YamlToJsonOptions {
  pretty: boolean;
  indent: 2 | 4;
}

export interface TablePreviewData {
  columns: string[];
  rows: Record<string, string | number | boolean | null>[];
  rawRowCount: number;
}

export interface ParsedWorkbookSheet {
  name: string;
  rows: Record<string, unknown>[];
  columns: string[];
}

export interface ParsedWorkbook {
  fileName: string;
  fileSize: number;
  sheets: ParsedWorkbookSheet[];
  quoteWarning?: {
    hasUnclosedQuote: boolean;
    firstMalformedLine: number | null;
  } | null;
}

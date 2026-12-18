import type { Language } from '../types';

export interface Translations {
  brandName: string;
  brandSubtitle: string;
  tabJsonYaml: string;
  tabJsonExcel: string;
  tabJsonl: string;
  tabExcelDiff: string;
  tabGuides: string;
  privacyBadgeFull: string;
  privacyBadgeShort: string;
  switchToLight: string;
  switchToDark: string;
  toggleLangTitle: string;

  // Common toolbar actions
  actionSample: string;
  actionSampleTitle: string;
  actionPaste: string;
  actionPasteTitle: string;
  actionUpload: string;
  actionUploadTitle: (accept: string) => string;
  actionCopy: string;
  actionCopied: string;
  actionCopyTitle: string;
  actionDownload: string;
  actionDownloadTitle: string;
  actionClear: string;
  actionClearTitle: string;
  actionFormat: string;
  actionFormatTitle: string;

  // Toasts & errors
  toastEmptyCopy: string;
  toastCopied: string;
  toastCopyFailed: string;
  toastClipboardEmpty: string;
  toastPasted: string;
  toastClipboardFailed: string;
  toastFileLoaded: (name: string) => string;
  toastFileReadFailed: string;
  toastJsonSyntaxFormat: string;
  toastJsonFormatted: string;
  toastJsonSyntaxMinify: string;
  toastJsonMinified: string;
  toastJsonToYamlOk: string;
  toastYamlToJsonOk: string;
  toastJsonSampleLoaded: string;
  toastYamlSampleLoaded: string;
  toastDownloaded: (filename: string) => string;
  toastTableSampleLoaded: string;
  toastFixJsonBeforeExport: string;
  toastNoTableData: string;
  toastExported: (filename: string) => string;
  toastInvalidSpreadsheetExt: string;
  toastNoValidSheets: string;
  toastParsedWorkbook: (fileName: string, sheetCount: number) => string;
  toastParseWorkbookFailed: (msg?: string) => string;

  // CodeEditor
  errorSyntaxLabel: string;
  errorLine: (line: number) => string;
  errorCol: (col: number) => string;

  // JSON <-> YAML
  badgeSource: string;
  badgeOutput: string;
  jsonPlaceholder: string;
  yamlPlaceholder: string;
  directionLabel: string;
  liveSync: string;
  jsonToYamlSettings: string;
  indentWidth: string;
  spaces2: string;
  spaces4: string;
  forceQuotes: string;
  sortKeys: string;
  yamlToJsonSettings: string;
  jsonIndent: string;
  prettyPrint: string;
  minify: string;
  centerHint: string;

  // JSON <-> Excel
  modeJsonToExcel: string;
  modeExcelToJson: string;
  subtitleJsonToExcel: string;
  subtitleExcelToJson: string;
  jsonDataSource: string;
  badgeInput: string;
  excelJsonPlaceholder: string;
  flattenNested: string;
  keepJsonStrings: string;
  rowsUnit: (n: number) => string;
  colsUnit: (n: number) => string;
  filenamePlaceholder: string;
  filenameAria: string;
  exportXlsx: string;
  exportCsv: string;
  emptyTableError: string;
  emptyTableHint: string;
  perPage: string;
  showingRange: (start: number, end: number, total: number) => string;
  firstPage: string;
  prevPage: string;
  nextPage: string;
  lastPage: string;
  parsingWorkbook: string;
  dropzoneTitle: string;
  dropzoneHintPrefix: string;
  sheetCountLabel: (n: number) => string;
  clearUploadedFile: string;
  selectSheet: string;
  allSheetsOption: (n: number) => string;
  sheetOption: (name: string, rows: number, cols: number) => string;
  outputOptions: string;
  formattedJson: string;
  minifiedJson: string;
  unflattenTitle: string;
  unflattenDesc: string;
  workbookOverview: string;
  sheetPill: (name: string, rows: number) => string;
  localProcessingNoteLine1: string;
  localProcessingNoteLine2: string;
  jsonOutputTitle: string;
  badgeConverted: string;
  badgeWaitingUpload: string;
  excelOutputPlaceholder: string;

  // JSONL / NDJSON
  jsonlModeToTable: string;
  jsonlModeToJson: string;
  jsonlModeFromJson: string;
  jsonlModeFromExcel: string;
  jsonlSourceTitle: string;
  jsonlOutputTitle: string;
  jsonlPlaceholder: string;
  jsonlOutputPlaceholder: string;
  jsonlSkipInvalid: string;
  jsonlSkippedNotice: (count: number, lines: string) => string;
  jsonlRecordsUnit: (n: number) => string;
  jsonlSampleLoaded: string;
  jsonlEmptyTableError: string;
  jsonlEmptyTableHint: string;
  jsonlFixBeforeExport: string;

  // Auto-Fix JSON, Columns, Large File & AI Batch
  actionAutoFix: string;
  actionAutoFixTitle: string;
  toastJsonRepaired: string;
  toastJsonRepairFailed: string;
  columnsLabel: string;
  columnsSelectAll: string;
  columnsKeepFirst: string;
  processingInWorker: string;
  largeFileBadge: string;
  largeFileDesc: (size: string, lines: number) => string;
  largeFileLoadEditor: string;
  aiCleanExtract: string;
  aiSampleBatch: string;
  aiSampleFinetune: string;
  aiDetectedOpenAi: string;
  aiDetectedAnthropic: string;
  aiDetectedGemini: string;
  aiDetectedFinetune: string;
  aiSummarySuccess: (ok: number, err: number) => string;
  aiSummarySilentDrop: (count: number) => string;
  aiSummaryTokens: (total: number, estimated: boolean) => string;
  aiSummaryCost: (usd: number) => string;
  aiSummaryCostHint: string;
  aiSummarySchemaIssues: (count: number) => string;

  // API Envelope Unwrap & BigInt ID Guard
  envelopeDetected: (path: string, count: number) => string;
  envelopeUnwrapBtn: string;
  toastEnvelopeUnwrapped: (path: string, count: number) => string;
  unsafeIntWarning: (count: number) => string;
  protectLongIdsBtn: string;
  toastLongIdsProtected: (count: number) => string;

  // Paste CSV/TSV, Multi-Sheet & Drag-Drop Polish
  excelInputUploadTab: string;
  excelInputPasteTab: string;
  pasteDelimitedPlaceholder: string;
  pasteDelimitedHint: string;
  pasteDelimitedRowsPill: (rows: number, cols: number) => string;
  exportMultiSheetXlsx: (sheetCount: number) => string;
  toastMultiSheetExported: (filename: string, sheetCount: number) => string;
  dropFileOverlay: string;

  // Batch Request + Output Reconciliation & Retry Export
  githubRepoTitle: string;
  batchJoinTitle: string;
  batchJoinHint: string;
  batchUploadInputBtn: string;
  batchUploadErrorBtn: string;
  batchPasteInputBtn: string;
  batchLoadPairSampleBtn: string;
  batchInputPlaceholder: string;
  batchErrorPlaceholder: string;
  batchClearAux: string;
  batchSummaryMatched: (matched: number, totalReq: number) => string;
  batchSummaryMissing: (n: number) => string;
  batchSummaryDuplicates: (n: number) => string;
  batchSummaryOrphans: (n: number) => string;
  batchSummaryErrorFile: (n: number) => string;
  batchExportRetryBtn: (n: number) => string;
  batchPairSampleLoaded: string;
  batchRetryExported: (filename: string, count: number) => string;
  batchRequestErrorPrefix: (line: number, msg: string) => string;
  batchErrorFileErrorPrefix: (line: number, msg: string) => string;

  // Excel / CSV Dirty-Data Diff & Reconciliation Workbench
  diffWorkbenchTitle: string;
  diffLoadDemoBtn: string;
  diffSwapBtn: string;
  diffHideInputs: string;
  diffShowInputs: string;
  diffTableALabel: string;
  diffTableBLabel: string;
  diffUploadBtn: string;
  diffPasteBtn: string;
  diffPastePlaceholder: string;
  diffDropReplaceHint: string;
  diffDropZoneTitle: string;
  diffDropZoneHint: string;
  diffExportAuditXlsx: string;
  diffExportChangesCsv: string;
  diffKeyLabel: string;
  diffRowIndexMode: string;
  diffNoSharedCols: string;
  diffDirtyRulesLabel: string;
  diffRuleTrimNbsp: string;
  diffRuleNumericStrings: string;
  diffRuleIgnoreCase: string;
  diffRuleEmptyNull: string;
  diffFilterAll: string;
  diffFilterOnlyDiffs: string;
  diffFilterDuplicates: string;
  diffStatusModified: string;
  diffStatusOnlyA: string;
  diffStatusOnlyB: string;
  diffStatusUnchanged: string;
  diffDuplicateTooltip: string;
  diffSearchPlaceholder: string;
  diffStatDirtyCleaned: (n: number) => string;
  diffStatNumericMatched: (n: number) => string;
  diffStatDuplicates: (a: number, b: number) => string;
  diffStatAddedCols: (cols: string) => string;
  diffStatRemovedCols: (cols: string) => string;
  diffEmptyHint: string;
  diffNoMatchFilter: string;
  diffColStatus: string;
  diffColRow: string;
  diffDemoLoaded: string;
  // v1.2.1 data-integrity & reliability warnings
  badgeStaleOutput: string;
  staleOutputBlockedToast: string;
  csvMalformedQuoteWarning: (line: number | null) => string;
  excelTruncationWarning: (cellCount: number, maxLen: number) => string;
  flattenCollisionNotice: (count: number) => string;
  unflattenConflictNotice: (keys: string) => string;
  diffRuleIncludeExtraCols: string;
  diffStatExtraColValues: (n: number) => string;
  diffEmptyKeyWarning: (n: number) => string;
  aiSummaryNeedsReview: (n: number) => string;
  batchSummaryStatusConflict: (n: number) => string;
  // v1.2.2 QA closure additions
  yamlNonJsonFloatWarning: (count: number) => string;
  batchMissingRequestIdWarning: (count: number) => string;
  perPageOption: (n: number) => string;
  diffNoSharedColsBanner: string;
  // v1.3.0 QA closure & accessibility polish
  unsafeDecimalWarning: (count: number) => string;
  unsafeMixedPrecisionWarning: (intCount: number, decimalCount: number) => string;
  duplicateJsonKeyWarning: (keys: string) => string;
  editorEscapeHint: string;
  csvMalformedQuoteWarningForSide: (sideLabel: string, line: number | null) => string;
  diffColOnlyABadge: string;
  diffColOnlyBBadge: string;
}

const en: Translations = {
  brandName: 'SnapKitLab',
  brandSubtitle: 'Developer Format Conversion Toolkit',
  tabJsonYaml: 'JSON ⇄ YAML',
  tabJsonExcel: 'JSON ⇄ Excel / CSV',
  tabJsonl: 'JSONL / AI Batch',
  tabExcelDiff: 'Excel / CSV Diff',
  tabGuides: 'Guides',
  privacyBadgeFull: '100% Client-Side Processing · Zero Server Upload',
  privacyBadgeShort: '100% Client-Side',
  switchToLight: 'Switch to Light Mode',
  switchToDark: 'Switch to Dark Mode',
  toggleLangTitle: 'Switch Language (EN / 中文)',

  actionSample: 'Sample',
  actionSampleTitle: 'Load sample data',
  actionPaste: 'Paste',
  actionPasteTitle: 'Paste from clipboard',
  actionUpload: 'Upload',
  actionUploadTitle: (accept) => `Upload file (${accept})`,
  actionCopy: 'Copy',
  actionCopied: 'Copied',
  actionCopyTitle: 'Copy to clipboard',
  actionDownload: 'Download',
  actionDownloadTitle: 'Download file',
  actionClear: 'Clear',
  actionClearTitle: 'Clear content',
  actionFormat: 'Format',
  actionFormatTitle: 'Pretty-print JSON',

  toastEmptyCopy: 'Nothing to copy',
  toastCopied: 'Copied to clipboard',
  toastCopyFailed: 'Copy failed, please select and copy manually',
  toastClipboardEmpty: 'Clipboard is empty',
  toastPasted: 'Pasted from clipboard',
  toastClipboardFailed: 'Clipboard read unavailable. Please use Ctrl+V / Cmd+V.',
  toastFileLoaded: (name) => `Loaded file: ${name}`,
  toastFileReadFailed: 'Failed to read file',
  toastJsonSyntaxFormat: 'Cannot format: JSON contains syntax errors',
  toastJsonFormatted: 'JSON formatted',
  toastJsonSyntaxMinify: 'Cannot minify: JSON contains syntax errors',
  toastJsonMinified: 'JSON minified to single line',
  toastJsonToYamlOk: 'Converted JSON to YAML',
  toastYamlToJsonOk: 'Converted YAML to JSON',
  toastJsonSampleLoaded: 'Loaded sample JSON',
  toastYamlSampleLoaded: 'Loaded sample YAML',
  toastDownloaded: (filename) => `Downloaded ${filename}`,
  toastTableSampleLoaded: 'Loaded sample tabular JSON',
  toastFixJsonBeforeExport: 'Please fix JSON syntax errors before exporting',
  toastNoTableData: 'No table rows available to export',
  toastExported: (filename) => `Exported ${filename}`,
  toastInvalidSpreadsheetExt: 'Only .xlsx, .xls, or .csv files are supported',
  toastNoValidSheets: 'No valid worksheets found in the uploaded file',
  toastParsedWorkbook: (fileName, sheetCount) =>
    `Parsed ${fileName} (${sheetCount} ${sheetCount === 1 ? 'sheet' : 'sheets'})`,
  toastParseWorkbookFailed: (msg) =>
    msg ? `Failed to parse file: ${msg}` : 'Failed to parse spreadsheet file',

  errorSyntaxLabel: 'Syntax Error',
  errorLine: (line) => `Line ${line}`,
  errorCol: (col) => `Col ${col}`,

  badgeSource: 'Source',
  badgeOutput: 'Output',
  jsonPlaceholder: 'Enter or paste JSON here...',
  yamlPlaceholder: 'Enter or paste YAML here...',
  directionLabel: 'Direction',
  liveSync: 'Live',
  jsonToYamlSettings: 'JSON → YAML Settings',
  indentWidth: 'Indent Width',
  spaces2: '2 Spaces',
  spaces4: '4 Spaces',
  forceQuotes: 'Force Quotes',
  sortKeys: 'Sort Keys',
  yamlToJsonSettings: 'YAML → JSON / Format',
  jsonIndent: 'JSON Indent',
  prettyPrint: 'Pretty Print',
  minify: 'Minify',
  centerHint:
    'Edit either pane to convert in real time. Includes line numbers, code folding, and bracket matching.',

  modeJsonToExcel: 'JSON → Excel / CSV',
  modeExcelToJson: 'Excel / CSV → JSON',
  subtitleJsonToExcel: 'Automatic nested object flattening with paginated table preview',
  subtitleExcelToJson: 'Drag & drop .xlsx / .xls / .csv files with multi-sheet selection',
  jsonDataSource: 'JSON Data Source',
  badgeInput: 'Input',
  excelJsonPlaceholder:
    'Enter a JSON array or object (e.g. [{ "id": 1, "user": { "name": "Alice" } }])...',
  flattenNested: 'Flatten Nested Objects',
  keepJsonStrings: 'Keep JSON Strings',
  rowsUnit: (n) => `${n} ${n === 1 ? 'row' : 'rows'}`,
  colsUnit: (n) => `${n} ${n === 1 ? 'col' : 'cols'}`,
  filenamePlaceholder: 'Filename',
  filenameAria: 'Custom export filename',
  exportXlsx: 'Export .xlsx',
  exportCsv: 'Export .csv',
  emptyTableError: 'Fix the JSON syntax error on the left to update the table preview',
  emptyTableHint: 'Enter a valid JSON object or array on the left to preview the table',
  perPage: 'Rows per page',
  showingRange: (start, end, total) => `${start}–${end} of ${total}`,
  firstPage: 'First page',
  prevPage: 'Previous page',
  nextPage: 'Next page',
  lastPage: 'Last page',
  parsingWorkbook: 'Parsing workbook locally...',
  dropzoneTitle: 'Drag & drop an Excel / CSV file here',
  dropzoneHintPrefix: 'or click to browse · Supports',
  sheetCountLabel: (n) => `${n} ${n === 1 ? 'sheet' : 'sheets'}`,
  clearUploadedFile: 'Remove uploaded file',
  selectSheet: 'Select Worksheet (Sheet)',
  allSheetsOption: (n) => `All Worksheets (${n} sheets grouped by sheet name)`,
  sheetOption: (name, rows, cols) => `${name} (${rows} rows · ${cols} cols)`,
  outputOptions: 'Output Options',
  formattedJson: 'Pretty JSON',
  minifiedJson: 'Minified JSON',
  unflattenTitle: 'Restore Nested Structure',
  unflattenDesc: 'Unflatten dot-notation keys & parse serialized JSON arrays/objects',
  workbookOverview: 'Worksheet Overview',
  sheetPill: (name, rows) => `${name} · ${rows} rows`,
  localProcessingNoteLine1: 'All parsing runs locally inside your browser via SheetJS.',
  localProcessingNoteLine2: 'Your files never leave your device.',
  jsonOutputTitle: 'JSON Output',
  badgeConverted: 'Converted',
  badgeWaitingUpload: 'Waiting',
  excelOutputPlaceholder:
    'Upload an .xlsx, .xls, or .csv file to view the generated JSON output here...',

  jsonlModeToTable: 'JSONL → Excel / CSV',
  jsonlModeToJson: 'JSONL → JSON',
  jsonlModeFromJson: 'JSON → JSONL',
  jsonlModeFromExcel: 'Excel / CSV → JSONL',
  jsonlSourceTitle: 'JSONL / NDJSON Input',
  jsonlOutputTitle: 'JSONL / NDJSON Output',
  jsonlPlaceholder:
    'Enter one JSON object per line, e.g.\n{"id":"001","model":"gpt-4o","tokens":120}\n{"id":"002","model":"gpt-4o","tokens":245}',
  jsonlOutputPlaceholder: 'Generated newline-delimited JSON (.jsonl) will appear here...',
  jsonlSkipInvalid: 'Skip Invalid Lines',
  jsonlSkippedNotice: (count, lines) =>
    `Skipped ${count} malformed ${count === 1 ? 'line' : 'lines'} (line ${lines})`,
  jsonlRecordsUnit: (n) => `${n} ${n === 1 ? 'line' : 'lines'}`,
  jsonlSampleLoaded: 'Loaded sample JSONL batch data',
  jsonlEmptyTableError: 'Fix the JSONL syntax error on the left (or enable Skip Invalid Lines)',
  jsonlEmptyTableHint: 'Enter valid JSONL lines on the left to preview the table',
  jsonlFixBeforeExport: 'Please fix JSONL syntax errors (or enable Skip Invalid Lines) before exporting',

  actionAutoFix: 'Auto-Fix',
  actionAutoFixTitle: 'Auto-fix comments, trailing commas, single quotes, unquoted keys & Python literals',
  toastJsonRepaired: 'JSON auto-repaired & formatted',
  toastJsonRepairFailed: 'Could not auto-repair this JSON automatically; check the highlighted line',
  columnsLabel: 'Columns',
  columnsSelectAll: 'Select all',
  columnsKeepFirst: 'First only',
  processingInWorker: 'Processing in background thread...',
  largeFileBadge: 'Large File Fast Mode',
  largeFileDesc: (size, lines) =>
    `${size} · ${lines.toLocaleString()} lines loaded in browser memory (editor virtualized to prevent tab lag).`,
  largeFileLoadEditor: 'Open in Editor Anyway',
  aiCleanExtract: 'AI Batch Clean Extract',
  aiSampleBatch: 'OpenAI Batch Sample',
  aiSampleFinetune: 'Fine-Tune Sample',
  aiDetectedOpenAi: 'OpenAI Batch API',
  aiDetectedAnthropic: 'Anthropic Batch API',
  aiDetectedGemini: 'Gemini Batch API',
  aiDetectedFinetune: 'LLM Fine-Tuning Dataset',
  aiSummarySuccess: (ok, err) => (err > 0 ? `${ok} ok · ${err} err` : `${ok} ok`),
  aiSummarySilentDrop: (count) => `${count} silent drop (status 0)`,
  aiSummaryTokens: (total, estimated) =>
    `${estimated ? '~' : ''}${total.toLocaleString()} tokens`,
  aiSummaryCost: (usd) =>
    `Est. ~$${usd < 0.01 ? usd.toFixed(4) : usd.toFixed(2)} (50% Batch)`,
  aiSummaryCostHint:
    'Local sanity-check estimate using public 50%-off Batch API list rates (excludes cached-input discounts).',
  aiSummarySchemaIssues: (count) =>
    `${count} schema ${count === 1 ? 'issue' : 'issues'}`,

  envelopeDetected: (path, count) =>
    `API array "${path}" detected (${count} items)`,
  envelopeUnwrapBtn: 'Unwrap to Rows',
  toastEnvelopeUnwrapped: (path, count) =>
    `Unwrapped "${path}" (${count} rows)`,
  unsafeIntWarning: (count) =>
    `${count}+ long integer ID(s) >15 digits may lose precision in JS`,
  protectLongIdsBtn: 'Protect as Strings',
  toastLongIdsProtected: (count) =>
    `Protected ${count} long integer ID(s) as strings`,

  excelInputUploadTab: 'Upload File',
  excelInputPasteTab: 'Paste CSV / TSV',
  pasteDelimitedPlaceholder:
    'Paste cells copied from Excel / WPS / Google Sheets (Tab-separated) or CSV (comma / semicolon)...\n\nid\tname\trole\n1\tAlice\tAdmin\n2\tBob\tEditor',
  pasteDelimitedHint: 'Auto-detects Tab (Excel/WPS copy), comma (,), and semicolon (;)',
  pasteDelimitedRowsPill: (rows, cols) => `${rows} rows · ${cols} cols`,
  exportMultiSheetXlsx: (n) => `Export Multi-Sheet .xlsx (${n})`,
  toastMultiSheetExported: (filename, n) => `Exported ${filename} (${n} sheets)`,
  dropFileOverlay: 'Drop file here to import',

  githubRepoTitle: 'View MIT open-source repository on GitHub',
  batchJoinTitle: 'Optional: Match input.jsonl & error.jsonl by custom_id',
  batchJoinHint:
    'Join original prompts with out-of-order Batch results, detect missing/duplicate/failed tasks, and export retry.jsonl.',
  batchUploadInputBtn: '+ input.jsonl',
  batchUploadErrorBtn: '+ error.jsonl',
  batchPasteInputBtn: 'Paste',
  batchLoadPairSampleBtn: 'Pair Demo',
  batchInputPlaceholder:
    'Paste original Batch request input.jsonl lines here (matched by custom_id)...',
  batchErrorPlaceholder:
    'Optional: paste separate OpenAI Batch error.jsonl lines here...',
  batchClearAux: 'Clear',
  batchSummaryMatched: (matched, totalReq) => `Matched ${matched}/${totalReq}`,
  batchSummaryMissing: (n) => `${n} missing`,
  batchSummaryDuplicates: (n) => `${n} dup`,
  batchSummaryOrphans: (n) => `${n} orphan`,
  batchSummaryErrorFile: (n) => `+${n} error.jsonl`,
  batchExportRetryBtn: (n) => `Export Retry .jsonl (${n})`,
  batchPairSampleLoaded: 'Loaded matched OpenAI Batch input + output sample (with 1 failed & 1 missing task)',
  batchRetryExported: (filename, count) => `Exported ${filename} (${count} retryable requests)`,
  batchRequestErrorPrefix: (line, msg) => `input.jsonl line ${line}: ${msg}`,
  batchErrorFileErrorPrefix: (line, msg) => `error.jsonl line ${line}: ${msg}`,

  diffWorkbenchTitle: 'Excel / CSV Reconciliation',
  diffLoadDemoBtn: 'Demo Pair',
  diffSwapBtn: 'Swap A ⇄ B',
  diffHideInputs: 'Hide Inputs',
  diffShowInputs: 'Show Inputs',
  diffTableALabel: 'Table A · Baseline',
  diffTableBLabel: 'Table B · Target',
  diffUploadBtn: 'Upload .xlsx/.csv',
  diffPasteBtn: 'Paste',
  diffPastePlaceholder: 'Paste CSV, semicolon CSV, or Tab-separated cells copied from Excel / Google Sheets...',
  diffDropReplaceHint: 'Click or drop another .xlsx / .xls / .csv file to replace',
  diffDropZoneTitle: 'Drag & drop .xlsx / .xls / .csv here',
  diffDropZoneHint: '100% local · Supports multi-sheet Excel, WPS & GBK Chinese CSV',
  diffExportAuditXlsx: 'Export Audit .xlsx (4 Sheets)',
  diffExportChangesCsv: 'Export Changes .csv',
  diffKeyLabel: 'Match Key:',
  diffRowIndexMode: 'Row Index (1→1)',
  diffNoSharedCols: 'No shared column names found between Table A and Table B (comparing by Row Index).',
  diffDirtyRulesLabel: 'Dirty-Data Rules:',
  diffRuleTrimNbsp: 'Trim Spaces & CHAR(160) NBSP',
  diffRuleNumericStrings: 'Match Leading Zeros & Numbers ("00482" = 482)',
  diffRuleIgnoreCase: 'Ignore Case',
  diffRuleEmptyNull: 'Treat Empty = Null',
  diffFilterAll: 'All',
  diffFilterOnlyDiffs: 'Diffs Only',
  diffFilterDuplicates: 'Duplicates',
  diffStatusModified: 'Modified',
  diffStatusOnlyA: 'Only in A',
  diffStatusOnlyB: 'Only in B',
  diffStatusUnchanged: 'Unchanged',
  diffDuplicateTooltip: 'This match key appears more than once in Table A or Table B',
  diffSearchPlaceholder: 'Filter by key or cell text...',
  diffStatDirtyCleaned: (n) => `${n} dirty cells cleaned (CHAR(160)/spaces)`,
  diffStatNumericMatched: (n) => `${n} leading-zero/numeric matches`,
  diffStatDuplicates: (a, b) => `Duplicate keys: A(${a}) · B(${b})`,
  diffStatAddedCols: (cols) => `Only in Table B: ${cols}`,
  diffStatRemovedCols: (cols) => `Only in Table A (missing in B): ${cols}`,
  diffEmptyHint: 'Upload two .xlsx / .csv files or paste table cells above to start reconciling locally.',
  diffNoMatchFilter: 'No rows match the current filter or search query.',
  diffColStatus: 'Status',
  diffColRow: 'Row',
  diffDemoLoaded: 'Loaded realistic ERP vs Warehouse demo pair (with CHAR(160), 00482 vs 482, and duplicate key)',
  badgeStaleOutput: 'Stale (Fix Source Error)',
  staleOutputBlockedToast: 'Source pane has a syntax error — fix it before copying or downloading output',
  csvMalformedQuoteWarning: (line) =>
    line
      ? `Malformed or unclosed double quote detected near line ${line} — rows may have merged. Please verify your source CSV.`
      : 'Malformed or unclosed double quote detected — rows may have merged. Please verify your source CSV.',
  excelTruncationWarning: (cellCount, maxLen) =>
    `${cellCount} cell(s) exceed Excel's 32,767-char limit (max ${maxLen.toLocaleString()} chars). .xlsx export will truncate; use .csv to keep full text.`,
  flattenCollisionNotice: (count) =>
    `Auto-preserved ${count} dotted-key collision(s) (e.g. "a.b" vs a.b) under disambiguated column(s) so no data is lost.`,
  unflattenConflictNotice: (keys) =>
    `Preserved conflicting scalar/nested path(s) (${keys}) as literal keys so no data is overwritten.`,
  diffRuleIncludeExtraCols: 'Compare Added / Removed Columns',
  diffStatExtraColValues: (n) => `${n} non-empty cell(s) in added/removed columns`,
  diffEmptyKeyWarning: (n) => `${n} row(s) have empty Match Key values — double-check your selected key column.`,
  aiSummaryNeedsReview: (n) => `${n} needs review (truncated/filtered/refusal)`,
  batchSummaryStatusConflict: (n) => `${n} status conflict`,
  yamlNonJsonFloatWarning: (count) =>
    `Detected ${count} YAML special float value(s) (.inf / -.inf / .nan), mapped to JSON null per RFC 8259.`,
  batchMissingRequestIdWarning: (count) =>
    `${count} request line(s) missing custom_id — excluded from retry.jsonl`,
  perPageOption: (n) => `${n} / page`,
  diffNoSharedColsBanner:
    'Table A and Table B share zero column names — automatically comparing added/removed columns so unrelated tables are not marked unchanged.',
  unsafeDecimalWarning: (count) =>
    `Detected ${count} high-precision decimal(s) (>15 significant digits) — export preserves exact digits as text to prevent rounding`,
  unsafeMixedPrecisionWarning: (intCount, decimalCount) =>
    `Detected ${intCount} long integer ID(s) and ${decimalCount} high-precision decimal(s) (>15 digits) that may lose precision in JS`,
  duplicateJsonKeyWarning: (keys) =>
    `Duplicate JSON key(s) detected in the same object (${keys}) — JSON.parse keeps only the last value`,
  editorEscapeHint: 'Keyboard tip: Press Esc then Tab to leave the editor',
  csvMalformedQuoteWarningForSide: (sideLabel, line) =>
    line
      ? `${sideLabel}: malformed or unclosed double quote near line ${line} — rows may have merged. Please verify the source CSV.`
      : `${sideLabel}: malformed or unclosed double quote detected — rows may have merged. Please verify the source CSV.`,
  diffColOnlyABadge: 'Only A',
  diffColOnlyBBadge: 'Only B',
};

const zh: Translations = {
  brandName: 'SnapKitLab',
  brandSubtitle: '开发者格式转换工具箱',
  tabJsonYaml: 'JSON ⇄ YAML 互转',
  tabJsonExcel: 'JSON ⇄ Excel / CSV',
  tabJsonl: 'JSONL / AI 批处理',
  tabExcelDiff: 'Excel / CSV 对账',
  tabGuides: '实战指南',
  privacyBadgeFull: '100% 本地浏览器处理，数据不上传服务器',
  privacyBadgeShort: '100% 本地处理',
  switchToLight: '切换为浅色模式',
  switchToDark: '切换为深色模式',
  toggleLangTitle: '切换语言 (EN / 中文)',

  actionSample: '示例数据',
  actionSampleTitle: '加载示例数据',
  actionPaste: '粘贴',
  actionPasteTitle: '从剪贴板粘贴',
  actionUpload: '上传',
  actionUploadTitle: (accept) => `上传文件 (${accept})`,
  actionCopy: '复制',
  actionCopied: '已复制',
  actionCopyTitle: '一键复制',
  actionDownload: '下载',
  actionDownloadTitle: '下载文件',
  actionClear: '清空',
  actionClearTitle: '清空内容',
  actionFormat: '格式化',
  actionFormatTitle: '格式化 JSON',

  toastEmptyCopy: '当前内容为空，无法复制',
  toastCopied: '已复制到剪贴板',
  toastCopyFailed: '复制失败，请手动全选复制',
  toastClipboardEmpty: '剪贴板为空',
  toastPasted: '已从剪贴板粘贴',
  toastClipboardFailed: '当前浏览器不支持自动读取剪贴板，请使用 Ctrl+V / Cmd+V 粘贴',
  toastFileLoaded: (name) => `已加载文件：${name}`,
  toastFileReadFailed: '读取文件失败',
  toastJsonSyntaxFormat: 'JSON 存在语法错误，无法格式化',
  toastJsonFormatted: 'JSON 已格式化',
  toastJsonSyntaxMinify: 'JSON 存在语法错误，无法压缩',
  toastJsonMinified: 'JSON 已压缩为单行',
  toastJsonToYamlOk: '已将 JSON 转换为 YAML',
  toastYamlToJsonOk: '已将 YAML 转换为 JSON',
  toastJsonSampleLoaded: '已加载 JSON 示例数据',
  toastYamlSampleLoaded: '已加载 YAML 示例数据',
  toastDownloaded: (filename) => `已下载 ${filename}`,
  toastTableSampleLoaded: '已加载表格 JSON 示例数据',
  toastFixJsonBeforeExport: '请先修复 JSON 语法错误再导出',
  toastNoTableData: '没有可导出的表格数据',
  toastExported: (filename) => `已导出 ${filename}`,
  toastInvalidSpreadsheetExt: '仅支持 .xlsx、.xls 或 .csv 文件',
  toastNoValidSheets: '未在文件中解析到有效工作表',
  toastParsedWorkbook: (fileName, sheetCount) =>
    `已解析 ${fileName}（共 ${sheetCount} 个工作表）`,
  toastParseWorkbookFailed: (msg) =>
    msg ? `解析文件失败：${msg}` : '解析文件失败',

  errorSyntaxLabel: '语法错误',
  errorLine: (line) => `第 ${line} 行`,
  errorCol: (col) => `第 ${col} 列`,

  badgeSource: '输入源',
  badgeOutput: '输出',
  jsonPlaceholder: '在此输入或粘贴 JSON 数据...',
  yamlPlaceholder: '在此输入或粘贴 YAML 数据...',
  directionLabel: '转换方向',
  liveSync: '实时',
  jsonToYamlSettings: 'JSON → YAML 设置',
  indentWidth: '缩进宽度',
  spaces2: '2 空格',
  spaces4: '4 空格',
  forceQuotes: '强制引号',
  sortKeys: 'Key 字母排序',
  yamlToJsonSettings: 'YAML → JSON / 格式',
  jsonIndent: 'JSON 缩进',
  prettyPrint: '格式化',
  minify: '压缩',
  centerHint: '编辑任意一侧即可实时同步转换；支持行号、代码折叠与括号匹配。',

  modeJsonToExcel: 'JSON → Excel / CSV',
  modeExcelToJson: 'Excel / CSV → JSON',
  subtitleJsonToExcel: '支持嵌套对象自动展平与大数据分页实时预览',
  subtitleExcelToJson: '支持拖拽 .xlsx / .xls / .csv 与多工作表 (Sheet) 切换导出',
  jsonDataSource: 'JSON 数据源',
  badgeInput: '输入',
  excelJsonPlaceholder:
    '输入 JSON 数组或对象（例如 [{ "id": 1, "user": { "name": "Alice" } }]）...',
  flattenNested: '展平嵌套对象',
  keepJsonStrings: '保留 JSON 字符串',
  rowsUnit: (n) => `${n} 行`,
  colsUnit: (n) => `${n} 列`,
  filenamePlaceholder: '导出文件名',
  filenameAria: '自定义导出文件名',
  exportXlsx: '导出 .xlsx',
  exportCsv: '导出 .csv',
  emptyTableError: '左侧 JSON 存在语法错误，修复后将自动更新预览',
  emptyTableHint: '在左侧输入有效的 JSON 对象或数组以预览二维表格',
  perPage: '每页',
  showingRange: (start, end, total) => `${start}–${end} / 共 ${total} 条`,
  firstPage: '首页',
  prevPage: '上一页',
  nextPage: '下一页',
  lastPage: '末页',
  parsingWorkbook: '正在本地解析工作簿...',
  dropzoneTitle: '拖拽 Excel / CSV 文件到此处',
  dropzoneHintPrefix: '或点击选择文件 · 支持',
  sheetCountLabel: (n) => `${n} 个工作表`,
  clearUploadedFile: '清除已上传文件',
  selectSheet: '选择工作表 (Sheet)',
  allSheetsOption: (n) => `全部工作表 (${n} 个 Sheet 按名称分组导出)`,
  sheetOption: (name, rows, cols) => `${name} (${rows} 行 · ${cols} 列)`,
  outputOptions: '输出选项',
  formattedJson: '格式化 JSON',
  minifiedJson: '压缩单行',
  unflattenTitle: '还原嵌套结构',
  unflattenDesc: '还原 user.city 点号列头及序列化的 JSON 数组/对象',
  workbookOverview: '工作表概览',
  sheetPill: (name, rows) => `${name} · ${rows}行`,
  localProcessingNoteLine1: '所有解析均由 SheetJS 在浏览器本地内存中执行，',
  localProcessingNoteLine2: '文件不会离开您的设备。',
  jsonOutputTitle: 'JSON 输出结果',
  badgeConverted: '已转换',
  badgeWaitingUpload: '等待上传',
  excelOutputPlaceholder: '上传 .xlsx / .xls / .csv 文件后，此处将实时显示生成的 JSON 数据...',

  jsonlModeToTable: 'JSONL → Excel / CSV',
  jsonlModeToJson: 'JSONL → JSON 数组',
  jsonlModeFromJson: 'JSON → JSONL',
  jsonlModeFromExcel: 'Excel / CSV → JSONL',
  jsonlSourceTitle: 'JSONL / NDJSON 输入源',
  jsonlOutputTitle: 'JSONL / NDJSON 输出',
  jsonlPlaceholder:
    '每行输入一个独立 JSON 对象，例如：\n{"id":"001","model":"gpt-4o","tokens":120}\n{"id":"002","model":"gpt-4o","tokens":245}',
  jsonlOutputPlaceholder: '转换后的每行一条 .jsonl 数据将实时显示在这里...',
  jsonlSkipInvalid: '跳过错误行',
  jsonlSkippedNotice: (count, lines) => `已自动跳过 ${count} 行损坏 JSON（第 ${lines} 行）`,
  jsonlRecordsUnit: (n) => `${n} 条记录`,
  jsonlSampleLoaded: '已加载 JSONL 批处理示例数据',
  jsonlEmptyTableError: '左侧 JSONL 存在语法错误，请修复或勾选「跳过错误行」',
  jsonlEmptyTableHint: '在左侧输入每行一条的 JSONL 数据以预览表格',
  jsonlFixBeforeExport: '请先修复 JSONL 语法错误（或勾选「跳过错误行」）后再导出',

  actionAutoFix: '一键修复',
  actionAutoFixTitle: '自动修复注释、尾逗号、单引号、未加引号键名及 Python True/False/None',
  toastJsonRepaired: '已自动修复并格式化 JSON',
  toastJsonRepairFailed: '该 JSON 结构损坏较重，无法自动修复，请查看标红行',
  columnsLabel: '导出列',
  columnsSelectAll: '全选',
  columnsKeepFirst: '仅首列',
  processingInWorker: '后台线程极速解析中...',
  largeFileBadge: '大文件防卡顿模式',
  largeFileDesc: (size, lines) =>
    `${size} · 共 ${lines.toLocaleString()} 行已载入本地内存（已跳过编辑器全量 DOM 渲染，导出与分页零卡顿）。`,
  largeFileLoadEditor: '强制载入编辑器',
  aiCleanExtract: 'AI Batch 净提取',
  aiSampleBatch: 'OpenAI Batch 示例',
  aiSampleFinetune: '微调数据集示例',
  aiDetectedOpenAi: 'OpenAI Batch API',
  aiDetectedAnthropic: 'Anthropic Batch API',
  aiDetectedGemini: 'Gemini Batch API',
  aiDetectedFinetune: '大模型微调数据集',
  aiSummarySuccess: (ok, err) => (err > 0 ? `${ok} 成功 · ${err} 失败` : `${ok} 条有效`),
  aiSummarySilentDrop: (count) => `${count} 条静默丢弃 (status 0)`,
  aiSummaryTokens: (total, estimated) =>
    `${estimated ? '约 ' : ''}${total.toLocaleString()} tokens`,
  aiSummaryCost: (usd) =>
    `预估 ~$${usd < 0.01 ? usd.toFixed(4) : usd.toFixed(2)} (Batch 5折)`,
  aiSummaryCostHint:
    '按公开 Batch API 五折标准单价本地估算，便于快速核对账单异常（不含缓存输入折扣）。',
  aiSummarySchemaIssues: (count) => `${count} 条格式异常`,

  envelopeDetected: (path, count) =>
    `检测到接口包裹数组「${path}」（${count} 条）`,
  envelopeUnwrapBtn: '一键展开为表格行',
  toastEnvelopeUnwrapped: (path, count) =>
    `已展开「${path}」（共 ${count} 行）`,
  unsafeIntWarning: (count) =>
    `检测到 ${count}+ 个超过 15 位的长整数 ID（JS 直接解析会丢失精度）`,
  protectLongIdsBtn: '转为字符串保真',
  toastLongIdsProtected: (count) =>
    `已将 ${count} 个超长 ID 转为字符串保真`,

  excelInputUploadTab: '上传文件',
  excelInputPasteTab: '直接粘贴表格',
  pasteDelimitedPlaceholder:
    '直接 Ctrl+V 粘贴从 Excel / WPS / 飞书表格复制的区域（Tab 分隔），或逗号/分号分隔的 CSV...\n\nid\tname\trole\n1\tAlice\tAdmin\n2\tBob\tEditor',
  pasteDelimitedHint: '自动识别 Tab（Excel/WPS 复制）、逗号 (,) 与欧洲分号 (;)',
  pasteDelimitedRowsPill: (rows, cols) => `${rows} 行 · ${cols} 列`,
  exportMultiSheetXlsx: (n) => `导出多工作表 .xlsx (${n}个)`,
  toastMultiSheetExported: (filename, n) => `已导出 ${filename}（共 ${n} 个工作表）`,
  dropFileOverlay: '松开鼠标即可导入文件',

  githubRepoTitle: '在 GitHub 查看 MIT 开源代码',
  batchJoinTitle: '可选：按 custom_id 关联原始 input.jsonl / error.jsonl',
  batchJoinHint:
    '将原始 Prompt 与乱序返回结果同行拼接，自动识别缺失/重复/失败任务，并一键导出 retry.jsonl 重跑。',
  batchUploadInputBtn: '+ input.jsonl',
  batchUploadErrorBtn: '+ error.jsonl',
  batchPasteInputBtn: '粘贴',
  batchLoadPairSampleBtn: '关联示例',
  batchInputPlaceholder:
    '在此粘贴原始批处理请求 input.jsonl（按 custom_id 自动对齐）...',
  batchErrorPlaceholder:
    '可选：在此粘贴 OpenAI 单独输出的 error.jsonl 失败任务文件...',
  batchClearAux: '清除',
  batchSummaryMatched: (matched, totalReq) => `已匹配 ${matched}/${totalReq}`,
  batchSummaryMissing: (n) => `${n} 缺失`,
  batchSummaryDuplicates: (n) => `${n} 重复`,
  batchSummaryOrphans: (n) => `${n} 未匹配返回`,
  batchSummaryErrorFile: (n) => `+${n} error.jsonl`,
  batchExportRetryBtn: (n) => `导出重试 .jsonl (${n})`,
  batchPairSampleLoaded: '已加载 OpenAI Batch 请求+结果关联示例（含 1 条失败与 1 条缺失任务）',
  batchRetryExported: (filename, count) => `已导出 ${filename}（共 ${count} 条待重跑请求）`,
  batchRequestErrorPrefix: (line, msg) => `input.jsonl 第 ${line} 行：${msg}`,
  batchErrorFileErrorPrefix: (line, msg) => `error.jsonl 第 ${line} 行：${msg}`,

  diffWorkbenchTitle: 'Excel / CSV 脏数据对账查错',
  diffLoadDemoBtn: '对账示例',
  diffSwapBtn: '互换 A ⇄ B',
  diffHideInputs: '收起输入区',
  diffShowInputs: '展开输入区',
  diffTableALabel: '表 A · 基准表',
  diffTableBLabel: '表 B · 对比表',
  diffUploadBtn: '上传 .xlsx/.csv',
  diffPasteBtn: '粘贴表格',
  diffPastePlaceholder: '直接 Ctrl+V 粘贴从 Excel / WPS / 飞书复制的表格区域，或粘贴 CSV 文本...',
  diffDropReplaceHint: '点击或拖入新的 .xlsx / .xls / .csv 文件替换',
  diffDropZoneTitle: '拖拽 .xlsx / .xls / .csv 到此处',
  diffDropZoneHint: '100% 本地处理 · 自动兼容多 Sheet Excel、WPS 及 GBK 中文 CSV',
  diffExportAuditXlsx: '导出对账审计 .xlsx (4 Sheet)',
  diffExportChangesCsv: '导出差异清单 .csv',
  diffKeyLabel: '主键匹配：',
  diffRowIndexMode: '按行号逐行对比',
  diffNoSharedCols: '表 A 与表 B 未发现同名列（当前按行号逐行对比）。',
  diffDirtyRulesLabel: '脏数据容错：',
  diffRuleTrimNbsp: '忽略首尾空格与 CHAR(160) 隐形空格',
  diffRuleNumericStrings: '兼容前导零与数字格式 ("00482" = 482)',
  diffRuleIgnoreCase: '忽略大小写',
  diffRuleEmptyNull: '空字符串等于 Null',
  diffFilterAll: '全部',
  diffFilterOnlyDiffs: '仅看差异',
  diffFilterDuplicates: '重复主键',
  diffStatusModified: '已修改',
  diffStatusOnlyA: '仅在表 A',
  diffStatusOnlyB: '仅在表 B',
  diffStatusUnchanged: '一致',
  diffDuplicateTooltip: '该主键在表 A 或表 B 中出现了多次',
  diffSearchPlaceholder: '按主键或单元格内容筛选...',
  diffStatDirtyCleaned: (n) => `已净化 ${n} 处隐形空格/CHAR(160)`,
  diffStatNumericMatched: (n) => `已兼容 ${n} 处前导零/数字格式差异`,
  diffStatDuplicates: (a, b) => `重复主键：表A(${a}) · 表B(${b})`,
  diffStatAddedCols: (cols) => `仅表 B 存在列：${cols}`,
  diffStatRemovedCols: (cols) => `仅表 A 存在列（表 B 缺失）：${cols}`,
  diffEmptyHint: '上传两份 .xlsx / .csv 文件或粘贴表格内容，即可在浏览器本地一键对账。',
  diffNoMatchFilter: '当前筛选条件下没有匹配的记录。',
  diffColStatus: '状态',
  diffColRow: '行号',
  diffDemoLoaded: '已加载 ERP vs 仓库出货对账示例（含 CHAR(160) 隐形空格、00482 与 482、重复主键）',
  badgeStaleOutput: '已过期（请先修复源错误）',
  staleOutputBlockedToast: '源文本存在语法错误，请先修复后再复制或下载转换结果',
  csvMalformedQuoteWarning: (line) =>
    line
      ? `第 ${line} 行附近检测到未闭合或异常双引号，后续行可能已被合并，请复查源 CSV 格式。`
      : '检测到未闭合或异常双引号，后续行可能已被合并，请复查源 CSV 格式。',
  excelTruncationWarning: (cellCount, maxLen) =>
    `检测到 ${cellCount} 个单元格超过 Excel 32,767 字符上限（最长 ${maxLen.toLocaleString()} 字符），导出 .xlsx 将截断，建议改导 .csv 保留全文。`,
  flattenCollisionNotice: (count) =>
    `检测到 ${count} 处点号字段冲突（如 "a.b" 与 a.b），已自动拆列保真，绝不静默覆盖数据。`,
  unflattenConflictNotice: (keys) =>
    `检测到标量与嵌套路径冲突（${keys}），已自动保留原字段不覆盖。`,
  diffRuleIncludeExtraCols: '将新增/删除列纳入差异比对',
  diffStatExtraColValues: (n) => `新增/删除列含 ${n} 处非空业务值`,
  diffEmptyKeyWarning: (n) => `当前主键列有 ${n} 行空值，请核对主键选择是否正确。`,
  aiSummaryNeedsReview: (n) => `${n} 条待复核（截断/拦截/拒答）`,
  batchSummaryStatusConflict: (n) => `${n} 条状态冲突`,
  yamlNonJsonFloatWarning: (count) =>
    `检测到 ${count} 处 YAML 特殊浮点值（.inf / -.inf / .nan），按 JSON 规范已映射为 null。`,
  batchMissingRequestIdWarning: (count) =>
    `${count} 条请求缺少 custom_id，已自动从重试 .jsonl 排除`,
  perPageOption: (n) => `${n} 条/页`,
  diffNoSharedColsBanner:
    '表 A 与表 B 无任何公共列名，已自动纳入新增/删除列比对，防止不相关表格被误判为「一致」。',
  unsafeDecimalWarning: (count) =>
    `检测到 ${count} 个高精度小数（超过 15 位有效数字），为避免精度丢失，导出时将以文本格式保留原始数值`,
  unsafeMixedPrecisionWarning: (intCount, decimalCount) =>
    `检测到 ${intCount} 个超长整数 ID 与 ${decimalCount} 个高精度小数（超过 15 位有效数字，JS 直接解析会丢失精度）`,
  duplicateJsonKeyWarning: (keys) =>
    `检测到同一 JSON 对象存在重复键名（${keys}），格式化或转换时 JS 解析器只会保留最后一个值`,
  editorEscapeHint: '键盘提示：按 Esc 后再按 Tab，可将焦点移出编辑器',
  csvMalformedQuoteWarningForSide: (sideLabel, line) =>
    line
      ? `${sideLabel} 第 ${line} 行附近存在未闭合或异常双引号，后续行可能已被合并，请检查源文件。`
      : `${sideLabel} 存在未闭合或异常双引号，后续行可能已被合并，请检查源文件。`,
  diffColOnlyABadge: '仅A',
  diffColOnlyBBadge: '仅B',
};

export const TRANSLATIONS: Record<Language, Translations> = { en, zh };

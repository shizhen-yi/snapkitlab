import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildCsvContent,
  buildXlsxArrayBuffer,
  parseWorkbookArrayBuffer,
} from '../src/utils/excelJson.ts';
import {
  SAMPLE_JSONL,
  convertJsonToJsonl,
  convertJsonlToJson,
  jsonlToTableData,
  parseJsonlWithDiagnostics,
  workbookToJsonlString,
} from '../src/utils/jsonl.ts';

test('1. JSONL -> JSON -> JSONL round-trip preserves types and blank-line tolerance', () => {
  const withBlankLines = `\n${SAMPLE_JSONL}\n\n`;
  const toJson = convertJsonlToJson(withBlankLines, { pretty: true, indent: 2 });
  assert.equal(toJson.error, null);
  assert.equal(toJson.count, 4);

  const parsedArr = JSON.parse(toJson.output) as Array<Record<string, unknown>>;
  assert.equal(parsedArr.length, 4);
  assert.equal(parsedArr[0].custom_id, 'req-0001');
  assert.equal((parsedArr[1].meta as Record<string, unknown>).note, '中文测试，含逗号');

  const backToJsonl = convertJsonToJsonl(toJson.output);
  assert.equal(backToJsonl.error, null);
  assert.equal(backToJsonl.count, 4);
  assert.equal(backToJsonl.output.split('\n').length, 4);

  const reparsed = parseJsonlWithDiagnostics(backToJsonl.output);
  assert.equal(reparsed.error, null);
  assert.deepEqual(reparsed.items, parsedArr);
});

test('2. JSONL -> Excel (.xlsx) & UTF-8 BOM CSV flattening and Excel -> JSONL restore', () => {
  const { preview, error } = jsonlToTableData(SAMPLE_JSONL, true);
  assert.equal(error, null);
  assert.equal(preview.rawRowCount, 4);
  assert.ok(preview.columns.includes('usage.prompt_tokens'));
  assert.ok(preview.columns.includes('meta.region'));
  assert.ok(preview.columns.includes('meta.note'));
  assert.equal(preview.rows[1]['meta.note'], '中文测试，含逗号');
  assert.equal(preview.rows[0]['meta.note'], null);

  // CSV has UTF-8 BOM
  const csv = buildCsvContent(preview);
  assert.equal(csv.charCodeAt(0), 0xfeff);

  // Excel round-trip back to JSONL with unflatten
  const xlsxBuf = buildXlsxArrayBuffer(preview);
  const wb = parseWorkbookArrayBuffer(xlsxBuf, 'batch-output.xlsx');
  const jsonlRestored = workbookToJsonlString(wb, 'Sheet1', { unflatten: true });
  assert.equal(jsonlRestored.count, 4);

  const restoredParsed = parseJsonlWithDiagnostics(jsonlRestored.output);
  assert.equal(restoredParsed.error, null);
  assert.equal(restoredParsed.items.length, 4);
  const second = restoredParsed.items[1] as Record<string, unknown>;
  assert.equal((second.meta as Record<string, unknown>).note, '中文测试，含逗号');
  assert.deepEqual(second.tags, ['batch', 'summary']);
});

test('3. JSONL line-accurate error diagnostics & resilient skip-invalid-lines mode', () => {
  const brokenJsonl = [
    '{"id": 1, "ok": true}',
    '',
    '{"id": 2, "broken": }',
    '{"id": 3, "ok": false}',
  ].join('\n');

  // Strict mode reports exact line 3
  const strict = parseJsonlWithDiagnostics(brokenJsonl, { skipInvalidLines: false });
  assert.ok(strict.error !== null);
  assert.equal(strict.error.line, 3);
  assert.equal(strict.items.length, 0);

  // Resilient mode skips line 3 and recovers lines 1 and 4
  const resilient = parseJsonlWithDiagnostics(brokenJsonl, { skipInvalidLines: true });
  assert.equal(resilient.error, null);
  assert.equal(resilient.items.length, 2);
  assert.equal(resilient.skippedLines.length, 1);
  assert.equal(resilient.skippedLines[0].line, 3);
  assert.deepEqual(resilient.items, [
    { id: 1, ok: true },
    { id: 3, ok: false },
  ]);
});

test('4. Single JSON object -> JSONL produces 1 line and empty input produces empty string', () => {
  const single = convertJsonToJsonl('{"id":"007","active":true}');
  assert.equal(single.error, null);
  assert.equal(single.count, 1);
  assert.equal(single.output, '{"id":"007","active":true}');

  const empty = convertJsonToJsonl('   \n ');
  assert.deepEqual(empty, { output: '', error: null, count: 0 });
});

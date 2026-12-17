import assert from 'node:assert/strict';
import test from 'node:test';
import {
  detectUnsafePrecisionNumbers,
  detectUnsafeYamlNumbers,
  stringifyUnsafePrecisionNumbers,
  stringifyUnsafeYamlNumbers,
} from '../src/utils/bigIntGuard.ts';
import {
  buildXlsxArrayBuffer,
  countExcelTruncatedCells,
  countFlattenKeyCollisions,
  detectMalformedCsvQuotes,
  detectUnflattenPathConflicts,
  jsonToTableData,
  parseDelimitedTextToWorkbook,
  parseWorkbookArrayBuffer,
  workbookToJsonString,
} from '../src/utils/excelJson.ts';
import {
  buildDiffAuditWorkbookBuffer,
  diffTables,
  suggestKeyColumns,
  tryCanonicalNumericString,
  type SimpleTableInput,
} from '../src/utils/tableDiff.ts';
import { convertYamlToJson } from '../src/utils/yamlJson.ts';
import { parseJsonlTableSync } from '../src/utils/workerClient.ts';

function csvToTable(csv: string): SimpleTableInput {
  const wb = parseDelimitedTextToWorkbook(csv, 'auto', 'test.csv');
  const sh = wb.sheets[0];
  return sh ? { columns: sh.columns, rows: sh.rows } : { columns: [], rows: [] };
}

test('QA Y01 & Y02: Raw YAML unsafe integer protection preserves 16-digit and 19-digit IDs verbatim without corrupting source', () => {
  const y01 = 'idA: 9007199254740992\nidB: 9007199254740993';
  assert.deepEqual(detectUnsafeYamlNumbers(y01), ['9007199254740992', '9007199254740993']);
  const protectedY01 = stringifyUnsafeYamlNumbers(y01);
  assert.equal(protectedY01.count, 2);
  const jsonY01 = convertYamlToJson(protectedY01.output, { pretty: true, indent: 2 });
  assert.equal(jsonY01.error, null);
  const parsedY01 = JSON.parse(jsonY01.output) as Record<string, unknown>;
  assert.equal(parsedY01.idA, '9007199254740992');
  assert.equal(parsedY01.idB, '9007199254740993');

  const y02 = 'order_id: 1234567890123456789\norder2: 1234567890123456790\nprice: 0.99';
  assert.deepEqual(detectUnsafeYamlNumbers(y02), ['1234567890123456789', '1234567890123456790']);
  const protectedY02 = stringifyUnsafeYamlNumbers(y02);
  assert.equal(protectedY02.count, 2);
  const jsonY02 = convertYamlToJson(protectedY02.output, { pretty: true, indent: 2 });
  assert.equal(jsonY02.error, null);
  const parsedY02 = JSON.parse(jsonY02.output) as Record<string, unknown>;
  assert.equal(parsedY02.order_id, '1234567890123456789');
  assert.equal(parsedY02.order2, '1234567890123456790');
  assert.equal(parsedY02.price, 0.99);
});

test('QA J02: Flattening dotted literal key + nested object preserves BOTH values in any order and survives .xlsx export', () => {
  const j02 =
    '[{"a.b":"literal","a":{"b":"nested"},"order":"test1"},{"a":{"b":"nested2"},"a.b":"literal2","order":"test2"}]';
  const parsedRaw = JSON.parse(j02) as unknown[];
  assert.equal(countFlattenKeyCollisions(parsedRaw), 2);

  const table = jsonToTableData(j02, true);
  assert.equal(table.error, null);
  assert.ok(table.preview.columns.includes('a.b'));
  assert.ok(table.preview.columns.includes('a.b [2]'));

  const row0Vals = new Set(Object.values(table.preview.rows[0]));
  assert.ok(row0Vals.has('literal'));
  assert.ok(row0Vals.has('nested'));

  const row1Vals = new Set(Object.values(table.preview.rows[1]));
  assert.ok(row1Vals.has('nested2'));
  assert.ok(row1Vals.has('literal2'));

  // Verify actual .xlsx round-trip preserves all 4 values
  const xlsxBuf = buildXlsxArrayBuffer(table.preview);
  const wb = parseWorkbookArrayBuffer(xlsxBuf, 'j02.xlsx');
  assert.equal(wb.sheets[0].rows.length, 2);
  assert.ok(Object.values(wb.sheets[0].rows[0]).includes('literal'));
  assert.ok(Object.values(wb.sheets[0].rows[0]).includes('nested'));
  assert.ok(Object.values(wb.sheets[0].rows[1]).includes('literal2'));
  assert.ok(Object.values(wb.sheets[0].rows[1]).includes('nested2'));
});

test('QA J04 & J10: High-precision decimals are detected/protected and >32,767 char cells trigger pre-export warning', () => {
  const j04 =
    '[{"invoice":1,"amount":123456789012345.68},{"invoice":2,"amount":123456789012345.69},{"invoice":3,"amount":"123456789012345.68"}]';
  const detected = detectUnsafePrecisionNumbers(j04);
  assert.deepEqual(detected, ['123456789012345.68', '123456789012345.69']);

  const quoted = stringifyUnsafePrecisionNumbers(j04);
  assert.equal(quoted.count, 2);
  const table = jsonToTableData(quoted.output, true);
  assert.equal(table.preview.rows[0].amount, '123456789012345.68');
  assert.equal(table.preview.rows[1].amount, '123456789012345.69');

  // J10 boundary check
  const j10 = JSON.stringify([
    { len: 32766, text: 'a'.repeat(32766) },
    { len: 32767, text: 'b'.repeat(32767) },
    { len: 32768, text: 'c'.repeat(32768) },
    { len: 35000, text: 'd'.repeat(35000) },
  ]);
  const j10Table = jsonToTableData(j10, true);
  const truncInfo = countExcelTruncatedCells(j10Table.preview);
  assert.equal(truncInfo.cellCount, 2);
  assert.equal(truncInfo.maxLength, 35000);
});

test('QA C01, C04, C05, C06, C08, C09: CSV precision, unclosed quote detection, and lossless unflatten in any column order', () => {
  // C04: 16-sig-digit decimals must NOT round .99 -> .98
  const c04 = 'id,amount\nA,99999999999999.99\nB,99999999999999.98';
  const wbC04 = parseDelimitedTextToWorkbook(c04, 'auto', 'c04.csv');
  assert.equal(wbC04.sheets[0].rows[0].amount, '99999999999999.99');
  assert.equal(wbC04.sheets[0].rows[1].amount, '99999999999999.98');

  // C01 valid multiline quoted CSV -> NO false positive
  const c01 = 'id,note,qty\n1,"line1, ""quoted""\nline2",5\n2,plain,3';
  assert.deepEqual(detectMalformedCsvQuotes(c01, ','), {
    hasUnclosedQuote: false,
    firstMalformedLine: null,
  });

  // C05 & C06 unclosed quotes -> explicit warning + exact line
  const c05 = 'id,note,qty\n1,"unclosed,1\n2,abc,2';
  assert.deepEqual(detectMalformedCsvQuotes(c05, ','), {
    hasUnclosedQuote: true,
    firstMalformedLine: 2,
  });
  const c06 = 'id,note,qty\n1,sale,4\n2,"promo,2\n3,regular,7';
  assert.deepEqual(detectMalformedCsvQuotes(c06, ','), {
    hasUnclosedQuote: true,
    firstMalformedLine: 3,
  });

  // C08 & C09 scalar-vs-nested path conflicts in BOTH column orders preserve ALL fields
  const c08 = 'user,user.id,total\nTom,1,200\nAmy,2,300';
  const c09 = 'user.id,user,total\n1,Tom,200\n2,Amy,300';
  const wb8 = parseDelimitedTextToWorkbook(c08, 'auto', 'c08.csv');
  const wb9 = parseDelimitedTextToWorkbook(c09, 'auto', 'c09.csv');
  assert.deepEqual(detectUnflattenPathConflicts(wb8.sheets[0].rows), ['user']);
  assert.deepEqual(detectUnflattenPathConflicts(wb9.sheets[0].rows), ['user']);

  const json8 = JSON.parse(
    workbookToJsonString(wb8, wb8.sheets[0].name, { pretty: true, indent: 2, unflatten: true })
  ) as Array<Record<string, unknown>>;
  const json9 = JSON.parse(
    workbookToJsonString(wb9, wb9.sheets[0].name, { pretty: true, indent: 2, unflatten: true })
  ) as Array<Record<string, unknown>>;

  assert.equal(json8[0].user, 'Tom');
  assert.equal(json8[0]['user.id'], 1);
  assert.equal(json9[0].user, 'Tom');
  assert.equal(json9[0]['user.id'], 1);
  assert.equal(json9[1].user, 'Amy');
  assert.equal(json9[1]['user.id'], 2);
});

test('QA D01, D02, D03, D04: High-precision diff, added-column diff toggle, European thousands, and ID key preference', () => {
  // D01: 123456789012345.68 vs .69 MUST be modified in BOTH normalize=true and normalize=false
  const d01A = csvToTable('order_id,amount\nA,123456789012345.68\nB,10.10\nC,100');
  const d01B = csvToTable('order_id,amount\nA,123456789012345.69\nB,10.11\nC,100.01');
  const resNorm = diffTables(d01A, d01B, { keyColumns: ['order_id'], normalizeNumericStrings: true });
  assert.equal(resNorm.summary.modifiedCount, 3);
  const resStrict = diffTables(d01A, d01B, { keyColumns: ['order_id'], normalizeNumericStrings: false });
  assert.equal(resStrict.summary.modifiedCount, 3);

  // D02: Added column `refund` reports extraColumnValueCount & appears in Changes when toggled on
  const d02A = csvToTable('order_id,amount\nA,9\nB,10');
  const d02B = csvToTable('order_id,amount,refund\nA,9,0\nB,10,10');
  const d02Default = diffTables(d02A, d02B, { keyColumns: ['order_id'] });
  assert.equal(d02Default.summary.extraColumnValueCount, 2);
  const d02Include = diffTables(d02A, d02B, {
    keyColumns: ['order_id'],
    includeAddedRemovedColumns: true,
  });
  assert.equal(d02Include.summary.modifiedCount, 2);
  const auditBuf = buildDiffAuditWorkbookBuffer(d02Include);
  const auditWb = parseWorkbookArrayBuffer(auditBuf, 'd02-audit.xlsx');
  assert.equal(auditWb.sheets[1].rows.length, 2); // Changes sheet includes refund rows

  // D03: European thousands + comma decimal "1.234,56" matches "1234.56"
  assert.equal(tryCanonicalNumericString('1.234,56'), '1234.56');
  assert.equal(tryCanonicalNumericString('1234.56'), '1234.56');

  // D04: Partial empty order_id must NOT fall back to numeric `amount` column
  const d04A = csvToTable('order_id,amount\nA,9\n,10\n,20');
  const d04B = csvToTable('order_id,amount\nA,9\n,11\n,20');
  assert.deepEqual(suggestKeyColumns(d04A, d04B), ['order_id']);
  const d04Res = diffTables(d04A, d04B, { keyColumns: ['order_id'] });
  assert.equal(d04Res.summary.emptyKeyRowCount, 4);
});

test('QA B03, B05, B06, B07, B08, B09: AI Batch truncation/safety review flags, deduped counts, and status conflicts', () => {
  const bInput = [
    '{"custom_id":"A","method":"POST","url":"/v1/chat/completions","body":{"model":"gpt-4o-mini","messages":[{"role":"user","content":"Test A"}]}}',
    '{"custom_id":"B","method":"POST","url":"/v1/chat/completions","body":{"model":"gpt-4o-mini","messages":[{"role":"user","content":"Test B"}]}}',
    '{"custom_id":"C","method":"POST","url":"/v1/chat/completions","body":{"model":"gpt-4o-mini","messages":[{"role":"user","content":"Test C"}]}}',
    '{"custom_id":"D","method":"POST","url":"/v1/chat/completions","body":{"model":"gpt-4o-mini","messages":[{"role":"user","content":"Test D"}]}}',
  ].join('\n');
  const bError =
    '{"id":"batch_req_33","custom_id":"C","response":null,"error":{"code":"batch_expired","message":"Request expired"}}';

  // B03: Responses API incomplete status flagged for review
  const b03 = [
    '{"id":"batch_req_r1","custom_id":"r1","response":{"status_code":200,"body":{"model":"gpt-4o-mini","status":"completed","output":[{"type":"message","role":"assistant","content":[{"type":"output_text","text":"ok"}]}]}},"error":null}',
    '{"id":"batch_req_r2","custom_id":"r2","response":{"status_code":200,"body":{"model":"gpt-4o-mini","status":"incomplete","incomplete_details":{"reason":"max_output_tokens"},"output":[{"type":"message","role":"assistant","content":[{"type":"output_text","text":"partial"}]}]}},"error":null}',
  ].join('\n');
  const resB03 = parseJsonlTableSync(b03, {
    flattenNested: true,
    skipInvalidLines: false,
    aiCleanExtract: true,
  });
  assert.equal(resB03.summary.needsReviewCount, 1);
  assert.ok(String(resB03.preview.rows[1].review_note).includes('max_output_tokens'));

  // B05: finish_reason: length -> needs_review, NOT blindly added to retry.jsonl (only expired C retried)
  const b05Out = [
    '{"id":"batch_req_0","custom_id":"A","response":{"status_code":200,"body":{"model":"gpt-4o-mini","choices":[{"message":{"role":"assistant","content":"Answer A"},"finish_reason":"length"}],"usage":{"prompt_tokens":100,"completion_tokens":12,"total_tokens":112}}},"error":null}',
    '{"id":"batch_req_1","custom_id":"B","response":{"status_code":200,"body":{"model":"gpt-4o-mini","choices":[{"message":{"role":"assistant","content":"Answer B"},"finish_reason":"stop"}],"usage":{"prompt_tokens":100,"completion_tokens":12,"total_tokens":112}}},"error":null}',
    '{"id":"batch_req_2","custom_id":"D","response":{"status_code":200,"body":{"model":"gpt-4o-mini","choices":[{"message":{"role":"assistant","content":"Answer D"},"finish_reason":"stop"}],"usage":{"prompt_tokens":100,"completion_tokens":12,"total_tokens":112}}},"error":null}',
  ].join('\n');
  const resB05 = parseJsonlTableSync(b05Out, {
    requestText: bInput,
    errorText: bError,
    flattenNested: true,
    skipInvalidLines: false,
    aiCleanExtract: true,
  });
  assert.equal(resB05.summary.needsReviewCount, 1);
  assert.equal(resB05.preview.rows[0].match_status, 'needs_review');
  assert.equal(resB05.summary.reconciliation?.retryableCount, 1);
  assert.equal(JSON.parse(resB05.retryJsonl).custom_id, 'C');

  // B06: 4 requests, B duplicated, X orphan, C expired, D missing -> deduped successCount === 2 (NOT 4!)
  const b06Out = [
    '{"id":"batch_req_0","custom_id":"B","response":{"status_code":200,"body":{"model":"gpt-4o-mini","choices":[{"message":{"role":"assistant","content":"B0"},"finish_reason":"stop"}]}},"error":null}',
    '{"id":"batch_req_1","custom_id":"A","response":{"status_code":200,"body":{"model":"gpt-4o-mini","choices":[{"message":{"role":"assistant","content":"A1"},"finish_reason":"stop"}]}},"error":null}',
    '{"id":"batch_req_2","custom_id":"B","response":{"status_code":200,"body":{"model":"gpt-4o-mini","choices":[{"message":{"role":"assistant","content":"B2"},"finish_reason":"stop"}]}},"error":null}',
    '{"id":"batch_req_3","custom_id":"X","response":{"status_code":200,"body":{"model":"gpt-4o-mini","choices":[{"message":{"role":"assistant","content":"X3"},"finish_reason":"stop"}]}},"error":null}',
  ].join('\n');
  const resB06 = parseJsonlTableSync(b06Out, {
    requestText: bInput,
    errorText: bError,
    flattenNested: true,
    skipInvalidLines: false,
    aiCleanExtract: true,
  });
  assert.equal(resB06.summary.successCount, 2);
  assert.equal(resB06.summary.errorCount, 2);
  assert.equal(resB06.summary.reconciliation?.uniqueRequestCount, 4);
  assert.equal(resB06.summary.reconciliation?.duplicateResponseCount, 1);
  assert.equal(resB06.summary.reconciliation?.orphanResponseCount, 1);
  assert.deepEqual(
    resB06.retryJsonl.split('\n').map((l) => JSON.parse(l).custom_id),
    ['C', 'D']
  );

  // B07: C has BOTH 200 ok and batch_expired -> statusConflictCount === 1
  const b07Out = [
    '{"id":"0","custom_id":"A","response":{"status_code":200,"body":{"choices":[{"message":{"content":"A"},"finish_reason":"stop"}]}},"error":null}',
    '{"id":"1","custom_id":"B","response":{"status_code":200,"body":{"choices":[{"message":{"content":"B"},"finish_reason":"stop"}]}},"error":null}',
    '{"id":"2","custom_id":"C","response":{"status_code":200,"body":{"choices":[{"message":{"content":"C"},"finish_reason":"stop"}]}},"error":null}',
    '{"id":"3","custom_id":"D","response":{"status_code":200,"body":{"choices":[{"message":{"content":"D"},"finish_reason":"stop"}]}},"error":null}',
  ].join('\n');
  const resB07 = parseJsonlTableSync(b07Out, {
    requestText: bInput,
    errorText: bError,
    flattenNested: true,
    skipInvalidLines: false,
    aiCleanExtract: true,
  });
  assert.equal(resB07.summary.reconciliation?.statusConflictCount, 1);
  assert.equal(resB07.retryJsonl, '');

  // B08: Gemini promptFeedback.blockReason: SAFETY flagged explicitly
  const b08 = [
    '{"key":"g1","response":{"candidates":[{"content":{"parts":[{"text":"one"},{"text":"two"}],"role":"model"},"finishReason":"STOP"}],"usageMetadata":{"promptTokenCount":10,"candidatesTokenCount":9,"totalTokenCount":19}}}',
    '{"key":"g2","error":{"code":400,"message":"test error"}}',
    '{"key":"g3","response":{"promptFeedback":{"blockReason":"SAFETY"}}}',
  ].join('\n');
  const resB08 = parseJsonlTableSync(b08, {
    flattenNested: true,
    skipInvalidLines: false,
    aiCleanExtract: true,
  });
  assert.equal(resB08.summary.needsReviewCount, 1);
  assert.equal(resB08.preview.rows[2].finish_reason, 'BLOCKED_SAFETY');
  assert.ok(String(resB08.preview.rows[2].review_note).includes('SAFETY'));

  // B09: OpenAI refusal, content_filter, and multi-choice all surfaced in review_note
  const b09 = [
    '{"id":"1","custom_id":"1","response":{"status_code":200,"body":{"choices":[{"message":{"role":"assistant","content":null,"refusal":"declined"},"finish_reason":"stop"}]}},"error":null}',
    '{"id":"2","custom_id":"2","response":{"status_code":200,"body":{"choices":[{"message":{"role":"assistant","content":null},"finish_reason":"content_filter"}]}},"error":null}',
    '{"id":"3","custom_id":"3","response":{"status_code":200,"body":{"choices":[{"message":{"role":"assistant","content":"part1"},"finish_reason":"stop"},{"message":{"role":"assistant","content":"part2"},"finish_reason":"stop"}]}},"error":null}',
  ].join('\n');
  const resB09 = parseJsonlTableSync(b09, {
    flattenNested: true,
    skipInvalidLines: false,
    aiCleanExtract: true,
  });
  assert.equal(resB09.summary.needsReviewCount, 3);
  assert.ok(String(resB09.preview.rows[0].review_note).includes('declined'));
  assert.ok(String(resB09.preview.rows[1].review_note).includes('content_filter'));
  assert.ok(String(resB09.preview.rows[2].review_note).includes('Multiple choices'));
});

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SAMPLE_OPENAI_BATCH_JSONL,
  SAMPLE_OPENAI_BATCH_REQUEST_JSONL,
  estimateBatchCostUsd,
  reconcileAiBatchDataset,
} from '../src/utils/aiBatchJsonl.ts';
import { parseJsonlWithDiagnostics } from '../src/utils/jsonl.ts';
import { parseJsonlTableSync } from '../src/utils/workerClient.ts';

test('1. OpenAI Chat Completions Batch joins out-of-order outputs with input.jsonl in submission order and builds retry.jsonl', () => {
  // Reverse output order intentionally to verify submission-order alignment
  const reversedOutput = SAMPLE_OPENAI_BATCH_JSONL.split('\n').reverse().join('\n');
  const parsedOut = parseJsonlWithDiagnostics(reversedOutput);
  assert.equal(parsedOut.error, null);

  const result = reconcileAiBatchDataset(
    parsedOut.items,
    SAMPLE_OPENAI_BATCH_REQUEST_JSONL
  );

  const rec = result.summary.reconciliation;
  assert.ok(rec);
  assert.equal(rec.active, true);
  assert.equal(rec.requestCount, 5);
  assert.equal(rec.responseCount, 4);
  assert.equal(rec.matchedCount, 4);
  assert.equal(rec.succeededCount, 3);
  assert.equal(rec.failedCount, 1);
  assert.equal(rec.missingCount, 1);
  assert.equal(rec.orphanResponseCount, 0);
  assert.equal(rec.retryableCount, 2);

  // Verify original submission order preserved despite reversed output.jsonl
  const ids = result.preview.rows.map((r) => r.custom_id);
  assert.deepEqual(ids, [
    'ticket-00101',
    'ticket-00102',
    'ticket-00103',
    'ticket-00104',
    'ticket-00105',
  ]);

  assert.equal(result.preview.rows[0].match_status, 'ok');
  assert.ok(String(result.preview.rows[0].request_prompt).includes('#INV-0092'));
  assert.ok(String(result.preview.rows[0].assistant_output).includes('Billing Refund'));
  assert.equal(result.preview.rows[2].match_status, 'failed');
  assert.equal(result.preview.rows[4].match_status, 'missing_response');

  // Verify retry.jsonl contains verbatim original lines for ticket-00103 (failed) + ticket-00105 (missing)
  const retryLines = result.retryJsonl.split('\n').filter(Boolean);
  assert.equal(retryLines.length, 2);
  assert.equal(JSON.parse(retryLines[0]).custom_id, 'ticket-00103');
  assert.equal(JSON.parse(retryLines[1]).custom_id, 'ticket-00105');
});

test('2. OpenAI 3-file reconciliation merges separate error.jsonl alongside output.jsonl and input.jsonl', () => {
  const inputJsonl = [
    JSON.stringify({
      custom_id: 'job-1',
      method: 'POST',
      url: '/v1/chat/completions',
      body: { model: 'gpt-4o-mini', messages: [{ role: 'user', content: 'Prompt 1' }] },
    }),
    JSON.stringify({
      custom_id: 'job-2',
      method: 'POST',
      url: '/v1/chat/completions',
      body: { model: 'gpt-4o-mini', messages: [{ role: 'user', content: 'Prompt 2' }] },
    }),
    JSON.stringify({
      custom_id: 'job-3',
      method: 'POST',
      url: '/v1/chat/completions',
      body: { model: 'gpt-4o-mini', messages: [{ role: 'user', content: 'Prompt 3' }] },
    }),
  ].join('\n');

  const outputJsonl = JSON.stringify({
    id: 'batch_req_1',
    custom_id: 'job-1',
    response: {
      status_code: 200,
      body: {
        model: 'gpt-4o-mini',
        choices: [{ message: { role: 'assistant', content: 'Answer 1' }, finish_reason: 'stop' }],
        usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 },
      },
    },
    error: null,
  });

  // OpenAI writes failed/expired items into a separate error_file_id JSONL
  const errorJsonl = JSON.stringify({
    id: 'batch_req_2',
    custom_id: 'job-2',
    response: null,
    error: { code: 'batch_expired', message: 'This request could not be executed before the completion window expired.' },
  });

  const parsed = parseJsonlTableSync(outputJsonl, {
    requestText: inputJsonl,
    errorText: errorJsonl,
    flattenNested: true,
    skipInvalidLines: false,
    aiCleanExtract: true,
  });

  assert.equal(parsed.error, null);
  const rec = parsed.summary.reconciliation!;
  assert.equal(rec.errorFileCount, 1);
  assert.equal(rec.matchedCount, 2);
  assert.equal(rec.succeededCount, 1);
  assert.equal(rec.failedCount, 1);
  assert.equal(rec.missingCount, 1);
  assert.equal(rec.retryableCount, 2);

  assert.equal(parsed.preview.rows[0].match_status, 'ok');
  assert.equal(parsed.preview.rows[1].match_status, 'failed');
  assert.ok(String(parsed.preview.rows[1].error).includes('expired'));
  assert.equal(parsed.preview.rows[2].match_status, 'missing_response');

  const retryIds = parsed.retryJsonl
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line).custom_id);
  assert.deepEqual(retryIds, ['job-2', 'job-3']);
});

test('3. OpenAI Responses API Batch (instructions + input + output_text) reconciles cleanly', () => {
  const inputJsonl = JSON.stringify({
    custom_id: 'resp-01',
    method: 'POST',
    url: '/v1/responses',
    body: {
      model: 'gpt-4.1-mini',
      instructions: 'Answer in one word.',
      input: 'Capital of Japan?',
    },
  });

  const outputJsonl = JSON.stringify({
    id: 'batch_req_r1',
    custom_id: 'resp-01',
    response: {
      status_code: 200,
      body: {
        model: 'gpt-4.1-mini',
        status: 'completed',
        output: [
          {
            type: 'message',
            content: [{ type: 'output_text', text: 'Tokyo' }],
          },
        ],
        usage: { input_tokens: 18, output_tokens: 2, total_tokens: 20 },
      },
    },
    error: null,
  });

  const res = parseJsonlTableSync(outputJsonl, {
    requestText: inputJsonl,
    flattenNested: true,
    skipInvalidLines: false,
    aiCleanExtract: true,
  });

  assert.equal(res.summary.reconciliation?.succeededCount, 1);
  assert.equal(res.summary.totalTokens, 20);
  assert.equal(res.preview.rows[0].request_system, 'Answer in one word.');
  assert.equal(res.preview.rows[0].request_prompt, 'Capital of Japan?');
  assert.equal(res.preview.rows[0].assistant_output, 'Tokyo');
  assert.equal(res.retryJsonl, '');
});

test('4. Anthropic Message Batches (params/result) reconciles succeeded, errored, and missing tasks', () => {
  const inputJsonl = [
    JSON.stringify({
      custom_id: 'ant-1',
      params: {
        model: 'claude-3-5-sonnet-20241022',
        system: 'Be concise.',
        messages: [{ role: 'user', content: 'Summarize JSONL.' }],
      },
    }),
    JSON.stringify({
      custom_id: 'ant-2',
      params: {
        model: 'claude-3-5-sonnet-20241022',
        messages: [{ role: 'user', content: 'Translate hello.' }],
      },
    }),
  ].join('\n');

  const outputJsonl = [
    JSON.stringify({
      custom_id: 'ant-1',
      result: {
        type: 'succeeded',
        message: {
          model: 'claude-3-5-sonnet-20241022',
          stop_reason: 'end_turn',
          content: [{ type: 'text', text: 'One JSON object per line.' }],
          usage: { input_tokens: 25, output_tokens: 8 },
        },
      },
    }),
    JSON.stringify({
      custom_id: 'ant-2',
      result: {
        type: 'errored',
        error: { type: 'overloaded_error', message: 'Overloaded' },
      },
    }),
  ].join('\n');

  const res = parseJsonlTableSync(outputJsonl, {
    requestText: inputJsonl,
    flattenNested: true,
    skipInvalidLines: false,
    aiCleanExtract: true,
  });

  assert.equal(res.summary.detectedFormat, 'anthropic-batch');
  assert.equal(res.summary.reconciliation?.matchedCount, 2);
  assert.equal(res.summary.reconciliation?.succeededCount, 1);
  assert.equal(res.summary.reconciliation?.failedCount, 1);
  assert.equal(res.summary.reconciliation?.retryableCount, 1);
  assert.equal(res.preview.rows[0].request_system, 'Be concise.');
  assert.equal(res.preview.rows[0].assistant_output, 'One JSON object per line.');
  assert.equal(res.preview.rows[1].match_status, 'failed');
  assert.equal(JSON.parse(res.retryJsonl).custom_id, 'ant-2');
});

test('5. Detects duplicate request/response custom_ids, orphan responses, and malformed auxiliary lines', () => {
  const inputJsonl = [
    JSON.stringify({ custom_id: 'dup-1', body: { messages: [{ role: 'user', content: 'First' }] } }),
    JSON.stringify({ custom_id: 'dup-1', body: { messages: [{ role: 'user', content: 'Duplicate' }] } }),
  ].join('\n');

  const outputJsonl = [
    JSON.stringify({
      custom_id: 'dup-1',
      response: { status_code: 200, body: { choices: [{ message: { content: 'R1' } }] } },
      error: null,
    }),
    JSON.stringify({
      custom_id: 'dup-1',
      response: { status_code: 200, body: { choices: [{ message: { content: 'R2' } }] } },
      error: null,
    }),
    JSON.stringify({
      custom_id: 'orphan-99',
      response: { status_code: 200, body: { choices: [{ message: { content: 'Orphan' } }] } },
      error: null,
    }),
  ].join('\n');

  const res = parseJsonlTableSync(outputJsonl, {
    requestText: inputJsonl,
    flattenNested: true,
    skipInvalidLines: false,
    aiCleanExtract: true,
  });

  const rec = res.summary.reconciliation!;
  assert.equal(rec.duplicateRequestCount, 1);
  assert.equal(rec.duplicateResponseCount, 1);
  assert.equal(rec.orphanResponseCount, 1);
  assert.equal(res.preview.rows.length, 3);
  assert.equal(res.preview.rows[0].duplicate_flag, 'dup_both');
  assert.equal(res.preview.rows[2].match_status, 'orphan_response');

  // Strict syntax error reporting on malformed input.jsonl
  const badReq = parseJsonlTableSync(outputJsonl, {
    requestText: '{"custom_id":"ok"}\n{broken json',
    flattenNested: true,
    skipInvalidLines: false,
    aiCleanExtract: true,
  });
  assert.ok(badReq.summary.reconciliation?.requestError);
  assert.equal(badReq.summary.reconciliation?.requestError?.line, 2);
});

test('6. Flags OpenAI status_code: 0 with error: null as silent worker drop and includes in retry.jsonl', () => {
  const inputJsonl = [
    JSON.stringify({
      custom_id: 'drop-1',
      method: 'POST',
      url: '/v1/chat/completions',
      body: { model: 'gpt-4o-mini', messages: [{ role: 'user', content: 'Hello 1' }] },
    }),
    JSON.stringify({
      custom_id: 'ok-2',
      method: 'POST',
      url: '/v1/chat/completions',
      body: { model: 'gpt-4o-mini', messages: [{ role: 'user', content: 'Hello 2' }] },
    }),
  ].join('\n');

  const outputJsonl = [
    JSON.stringify({
      id: 'batch_req_drop1',
      custom_id: 'drop-1',
      response: { status_code: 0, request_id: '', body: null },
      error: null,
    }),
    JSON.stringify({
      id: 'batch_req_ok2',
      custom_id: 'ok-2',
      response: {
        status_code: 200,
        body: {
          model: 'gpt-4o-mini',
          choices: [{ message: { role: 'assistant', content: 'Hi there!' }, finish_reason: 'stop' }],
          usage: { prompt_tokens: 1000, completion_tokens: 500, total_tokens: 1500 },
        },
      },
      error: null,
    }),
  ].join('\n');

  const res = parseJsonlTableSync(outputJsonl, {
    requestText: inputJsonl,
    flattenNested: true,
    skipInvalidLines: false,
    aiCleanExtract: true,
  });

  assert.equal(res.summary.silentDropCount, 1);
  assert.equal(res.summary.successCount, 1);
  assert.equal(res.summary.errorCount, 1);
  assert.equal(res.preview.rows[0].match_status, 'failed');
  assert.ok(String(res.preview.rows[0].error).includes('status_code: 0'));
  assert.equal(res.summary.reconciliation?.retryableCount, 1);
  assert.equal(JSON.parse(res.retryJsonl).custom_id, 'drop-1');
  assert.ok(res.summary.estimatedCostUsd > 0);
});

test('7. Google Gemini Batch API (key/request/candidates/usageMetadata) auto-detects, reconciles & builds retry.jsonl', () => {
  const inputJsonl = [
    JSON.stringify({
      key: 'gem-1',
      request: {
        systemInstruction: { parts: [{ text: 'Reply with a single color.' }] },
        contents: [{ role: 'user', parts: [{ text: 'Color of the sky?' }] }],
      },
    }),
    JSON.stringify({
      key: 'gem-2',
      request: {
        contents: [{ role: 'user', parts: [{ text: 'Color of grass?' }] }],
      },
    }),
  ].join('\n');

  const outputJsonl = [
    JSON.stringify({
      key: 'gem-1',
      response: {
        modelVersion: 'gemini-2.5-flash',
        candidates: [
          {
            content: { role: 'model', parts: [{ text: 'Blue' }] },
            finishReason: 'STOP',
          },
        ],
        usageMetadata: {
          promptTokenCount: 120,
          candidatesTokenCount: 10,
          totalTokenCount: 130,
        },
      },
    }),
    JSON.stringify({
      key: 'gem-2',
      status: { code: 8, message: 'Resource exhausted (quota)' },
    }),
  ].join('\n');

  const res = parseJsonlTableSync(outputJsonl, {
    requestText: inputJsonl,
    flattenNested: true,
    skipInvalidLines: false,
    aiCleanExtract: true,
  });

  assert.equal(res.summary.detectedFormat, 'gemini-batch');
  assert.equal(res.summary.successCount, 1);
  assert.equal(res.summary.errorCount, 1);
  assert.equal(res.summary.totalTokens, 130);
  assert.ok(res.summary.estimatedCostUsd > 0);
  assert.equal(res.preview.rows[0].request_system, 'Reply with a single color.');
  assert.equal(res.preview.rows[0].request_prompt, 'Color of the sky?');
  assert.equal(res.preview.rows[0].assistant_output, 'Blue');
  assert.equal(res.preview.rows[1].match_status, 'failed');
  assert.ok(String(res.preview.rows[1].error).includes('Resource exhausted'));
  assert.equal(JSON.parse(res.retryJsonl).key, 'gem-2');
});

test('8. 50%-off Batch cost estimator computes accurate reference USD across providers', () => {
  // gpt-4o-mini Batch: $0.075/1M in, $0.30/1M out
  const mini = estimateBatchCostUsd('gpt-4o-mini-2024-07-18', 1_000_000, 1_000_000);
  assert.ok(Math.abs(mini - 0.375) < 1e-6);

  // claude-3-5-sonnet Batch: $1.50/1M in, $7.50/1M out
  const sonnet = estimateBatchCostUsd('claude-3-5-sonnet-20241022', 1_000_000, 1_000_000);
  assert.ok(Math.abs(sonnet - 9.0) < 1e-6);

  // gemini-2.5-flash Batch: $0.15/1M in, $1.25/1M out
  const gem = estimateBatchCostUsd('models/gemini-2.5-flash', 1_000_000, 1_000_000);
  assert.ok(Math.abs(gem - 1.4) < 1e-6);

  // Unknown model -> 0
  assert.equal(estimateBatchCostUsd('local-llama-3', 10000, 5000), 0);
});

test('request display labels never hide a real request or take its response', () => {
  const real = '{"custom_id":"(line-1)","body":{"messages":[{"role":"user","content":"real"}]}}';
  const requests = '{"body":{"messages":[{"role":"user","content":"unkeyed"}]}}\n' + real;
  const response = {
    custom_id: '(line-1)',
    response: { status_code: 200, body: { choices: [{ message: { content: 'done' } }] } },
  };
  const result = reconcileAiBatchDataset([response], requests);
  assert.equal(result.summary.reconciliation?.duplicateRequestCount, 0);
  assert.equal(result.summary.reconciliation?.missingRequestIdCount, 1);
  assert.deepEqual(
    result.preview.rows.map((row) => [row.request_prompt, row.match_status]),
    [['unkeyed', 'missing_response'], ['real', 'ok']]
  );
  const missing = reconcileAiBatchDataset([], requests);
  assert.equal(missing.retryJsonl, real);
});

test('an unkeyed response cannot satisfy a request named like its display label', () => {
  const real = '{"custom_id":"(response-1)","body":{"model":"sample"}}';
  const unkeyed = { response: { status_code: 200, body: { choices: [{ message: { content: 'a' } }] } } };
  const result = reconcileAiBatchDataset([unkeyed], real);
  assert.equal(result.summary.reconciliation?.matchedCount, 0);
  assert.equal(result.summary.reconciliation?.orphanResponseCount, 1);
  assert.deepEqual(result.preview.rows.map((row) => row.match_status), ['missing_response', 'orphan_response']);
  assert.equal(result.retryJsonl, real);
});

test('a real placeholder-shaped response ID still matches and only real duplicates group', () => {
  const id = '(response-1)';
  const unkeyed = { response: { status_code: 200, body: { choices: [{ message: { content: 'a' } }] } } };
  const keyed = { ...unkeyed, custom_id: id };
  const requests = JSON.stringify({ custom_id: id, body: { model: 'sample' } });
  const result = reconcileAiBatchDataset([unkeyed, keyed, keyed], requests);
  assert.equal(result.summary.reconciliation?.duplicateResponseCount, 1);
  assert.equal(result.summary.reconciliation?.orphanResponseCount, 1);
  assert.deepEqual(result.preview.rows.map((row) => row.match_status), ['ok', 'ok', 'orphan_response']);
  assert.equal(result.preview.rows[2].duplicate_flag, null);
  assert.equal(result.retryJsonl, '');
});

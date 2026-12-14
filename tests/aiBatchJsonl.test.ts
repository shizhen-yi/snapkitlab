import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SAMPLE_FINETUNE_JSONL,
  SAMPLE_OPENAI_BATCH_JSONL,
  detectAiJsonlFormat,
  extractAiJsonlDataset,
} from '../src/utils/aiBatchJsonl.ts';
import { parseJsonlWithDiagnostics } from '../src/utils/jsonl.ts';

test('1. Detects and cleanly extracts OpenAI Batch API JSONL into human-readable columns', () => {
  const parsed = parseJsonlWithDiagnostics(SAMPLE_OPENAI_BATCH_JSONL);
  assert.equal(parsed.error, null);
  assert.equal(detectAiJsonlFormat(parsed.items), 'openai-batch');

  const { preview, summary } = extractAiJsonlDataset(parsed.items);
  assert.equal(summary.detectedFormat, 'openai-batch');
  assert.equal(summary.totalRecords, 4);
  assert.equal(summary.successCount, 3);
  assert.equal(summary.errorCount, 1);
  assert.equal(summary.totalPromptTokens, 186 + 224 + 312);
  assert.equal(summary.totalCompletionTokens, 26 + 34 + 22);
  assert.equal(summary.totalTokens, 212 + 258 + 334);

  assert.ok(preview.columns.includes('custom_id'));
  assert.ok(preview.columns.includes('assistant_output'));
  assert.equal(preview.rows[0].custom_id, 'ticket-00101');
  assert.ok(String(preview.rows[0].assistant_output).includes('Billing Refund'));
  assert.ok(String(preview.rows[1].assistant_output).includes('账号权限问题'));
  assert.equal(preview.rows[2].status_code, 429);
  assert.ok(String(preview.rows[2].error).includes('429'));
});

test('2. Detects Anthropic Message Batches JSONL and extracts assistant text + token usage', () => {
  const anthropicItems = [
    {
      custom_id: 'claude-001',
      result: {
        type: 'succeeded',
        message: {
          model: 'claude-3-5-sonnet-20241022',
          stop_reason: 'end_turn',
          content: [{ type: 'text', text: 'Summary complete.' }],
          usage: { input_tokens: 120, output_tokens: 45 },
        },
      },
    },
    {
      custom_id: 'claude-002',
      result: {
        type: 'errored',
        error: { type: 'invalid_request_error', message: 'Max tokens exceeded' },
      },
    },
  ];

  assert.equal(detectAiJsonlFormat(anthropicItems), 'anthropic-batch');
  const { preview, summary } = extractAiJsonlDataset(anthropicItems);
  assert.equal(summary.successCount, 1);
  assert.equal(summary.errorCount, 1);
  assert.equal(summary.totalTokens, 165);
  assert.equal(preview.rows[0].assistant_output, 'Summary complete.');
  assert.equal(preview.rows[1].error, 'Max tokens exceeded');
});

test('3. Detects & validates LLM fine-tuning messages JSONL schema', () => {
  const brokenLine = JSON.stringify({
    messages: [{ role: 'invalid_role', content: 'Oops no assistant reply' }],
  });
  const parsed = parseJsonlWithDiagnostics(`${SAMPLE_FINETUNE_JSONL}\n${brokenLine}`);
  assert.equal(parsed.error, null);

  const { preview, summary } = extractAiJsonlDataset(parsed.items);
  assert.equal(summary.detectedFormat, 'finetune-messages');
  assert.equal(summary.totalRecords, 3);
  assert.equal(summary.successCount, 2);
  assert.equal(summary.schemaIssueCount, 1);
  assert.equal(summary.isEstimatedTokens, true);
  assert.ok(summary.totalTokens > 0);
  assert.equal(preview.rows[0].valid_schema, true);
  assert.equal(preview.rows[2].valid_schema, false);
  assert.ok(String(preview.rows[2].validation_issue).includes('invalid role'));
  assert.ok(String(preview.rows[2].validation_issue).includes('missing assistant'));
});

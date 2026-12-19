import type { ParseErrorInfo, TablePreviewData } from '../types/index.ts';
import { recordsToTablePreview } from './excelJson.ts';
import { extractJsonError } from './yamlJson.ts';
import { parseJsonlWithDiagnostics, type SkippedJsonlLine } from './jsonl.ts';

export type AiJsonlFormat =
  | 'openai-batch'
  | 'anthropic-batch'
  | 'gemini-batch'
  | 'finetune-messages'
  | 'generic';

export interface BatchReconciliationSummary {
  active: boolean;
  requestCount: number;
  uniqueRequestCount: number;
  responseCount: number;
  errorFileCount: number;
  matchedCount: number;
  succeededCount: number;
  needsReviewCount: number;
  failedCount: number;
  missingCount: number;
  orphanResponseCount: number;
  duplicateRequestCount: number;
  duplicateResponseCount: number;
  statusConflictCount: number;
  missingRequestIdCount?: number;
  retryableCount: number;
  requestError: ParseErrorInfo | null;
  errorFileError: ParseErrorInfo | null;
  skippedRequestLines: SkippedJsonlLine[];
}

export interface AiJsonlSummary {
  detectedFormat: AiJsonlFormat;
  totalRecords: number;
  successCount: number;
  needsReviewCount: number;
  errorCount: number;
  silentDropCount: number;
  totalPromptTokens: number;
  totalCompletionTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  isEstimatedTokens: boolean;
  schemaIssueCount: number;
  reconciliation?: BatchReconciliationSummary;
}

export const SAMPLE_OPENAI_BATCH_REQUEST_JSONL = [
  JSON.stringify({
    custom_id: 'ticket-00101',
    method: 'POST',
    url: '/v1/chat/completions',
    body: {
      model: 'gpt-4o-mini-2024-07-18',
      messages: [
        { role: 'system', content: 'Classify support tickets into Category, Priority, and Action.' },
        { role: 'user', content: 'I was charged twice on invoice #INV-0092. Please refund immediately.' },
      ],
    },
  }),
  JSON.stringify({
    custom_id: 'ticket-00102',
    method: 'POST',
    url: '/v1/chat/completions',
    body: {
      model: 'gpt-4o-mini-2024-07-18',
      messages: [
        { role: 'system', content: '将客服工单分类为分类、优先级和建议动作。' },
        { role: 'user', content: '换了新手机后收不到二次验证码，没法登录后台了。' },
      ],
    },
  }),
  JSON.stringify({
    custom_id: 'ticket-00103',
    method: 'POST',
    url: '/v1/chat/completions',
    body: {
      model: 'gpt-4o-mini-2024-07-18',
      messages: [
        { role: 'system', content: 'Classify support tickets into Category, Priority, and Action.' },
        { role: 'user', content: 'Our webhook endpoint timed out 3 times this morning.' },
      ],
    },
  }),
  JSON.stringify({
    custom_id: 'ticket-00104',
    method: 'POST',
    url: '/v1/chat/completions',
    body: {
      model: 'gpt-4o-2024-11-20',
      messages: [
        { role: 'system', content: 'Classify support tickets into Category, Priority, and Summary.' },
        { role: 'user', content: 'Would love a column picker when exporting JSONL to Excel!' },
      ],
    },
  }),
  JSON.stringify({
    custom_id: 'ticket-00105',
    method: 'POST',
    url: '/v1/chat/completions',
    body: {
      model: 'gpt-4o-mini-2024-07-18',
      messages: [
        { role: 'system', content: 'Classify support tickets into Category, Priority, and Action.' },
        { role: 'user', content: 'Can we get a VAT invoice for our annual team subscription?' },
      ],
    },
  }),
].join('\n');

export const SAMPLE_OPENAI_BATCH_JSONL = [
  JSON.stringify({
    id: 'batch_req_01J9A1',
    custom_id: 'ticket-00101',
    response: {
      status_code: 200,
      request_id: 'req_7f8a1',
      body: {
        id: 'chatcmpl-9x101',
        model: 'gpt-4o-mini-2024-07-18',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: 'Category: Billing Refund | Priority: High | Action: Verify invoice #INV-0092 and refund within 24h.',
            },
            finish_reason: 'stop',
          },
        ],
        usage: { prompt_tokens: 186, completion_tokens: 26, total_tokens: 212 },
      },
    },
    error: null,
  }),
  JSON.stringify({
    id: 'batch_req_01J9A2',
    custom_id: 'ticket-00102',
    response: {
      status_code: 200,
      request_id: 'req_7f8a2',
      body: {
        id: 'chatcmpl-9x102',
        model: 'gpt-4o-mini-2024-07-18',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: '分类：账号权限问题，优先级：中，建议：引导用户在安全设置中重置二次验证。',
            },
            finish_reason: 'stop',
          },
        ],
        usage: { prompt_tokens: 224, completion_tokens: 34, total_tokens: 258 },
      },
    },
    error: null,
  }),
  JSON.stringify({
    id: 'batch_req_01J9A3',
    custom_id: 'ticket-00103',
    response: {
      status_code: 429,
      request_id: 'req_7f8a3',
      body: {
        error: {
          message: 'Rate limit reached for gpt-4o-mini in organization org-demo.',
          type: 'requests',
          code: 'rate_limit_exceeded',
        },
      },
    },
    error: {
      code: 'rate_limit_exceeded',
      message: 'Request failed with HTTP 429',
    },
  }),
  JSON.stringify({
    id: 'batch_req_01J9A4',
    custom_id: 'ticket-00104',
    response: {
      status_code: 200,
      request_id: 'req_7f8a4',
      body: {
        id: 'chatcmpl-9x104',
        model: 'gpt-4o-2024-11-20',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: 'Category: Feature Request | Priority: Low | Summary: Add JSONL to Excel column selector.',
            },
            finish_reason: 'stop',
          },
        ],
        usage: { prompt_tokens: 312, completion_tokens: 22, total_tokens: 334 },
      },
    },
    error: null,
  }),
].join('\n');

export const SAMPLE_FINETUNE_JSONL = [
  JSON.stringify({
    messages: [
      { role: 'system', content: 'You are a concise SQL assistant.' },
      { role: 'user', content: 'Count active users by country.' },
      { role: 'assistant', content: 'SELECT country, COUNT(*) FROM users WHERE active = true GROUP BY country;' },
    ],
  }),
  JSON.stringify({
    messages: [
      { role: 'system', content: 'You are a concise SQL assistant.' },
      { role: 'user', content: 'List top 5 orders by amount.' },
      { role: 'assistant', content: 'SELECT id, amount FROM orders ORDER BY amount DESC LIMIT 5;' },
    ],
  }),
].join('\n');

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Lightweight client-side token estimator (handles both English ~4 chars/token
 * and CJK ~1.5 chars/token without loading multi-MB BPE vocab files).
 */
export function estimateTextTokens(text: string): number {
  if (!text) return 0;
  let cjkChars = 0;
  let otherChars = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (
      (code >= 0x4e00 && code <= 0x9fff) ||
      (code >= 0x3040 && code <= 0x30ff) ||
      (code >= 0xac00 && code <= 0xd7af)
    ) {
      cjkChars++;
    } else {
      otherChars++;
    }
  }
  return Math.max(1, Math.ceil(cjkChars / 1.5 + otherChars / 4));
}

/**
 * Reference public 50%-off Batch API rates ($ USD per 1M input / output tokens).
 * Used strictly as a local sanity-check estimate in the summary bar.
 */
const BATCH_PRICE_RULES: Array<{ match: RegExp; inputPerM: number; outputPerM: number }> = [
  // OpenAI (50% Batch discount)
  { match: /^gpt-5-nano/i, inputPerM: 0.025, outputPerM: 0.2 },
  { match: /^gpt-5-mini/i, inputPerM: 0.125, outputPerM: 1.0 },
  { match: /^gpt-5/i, inputPerM: 0.625, outputPerM: 5.0 },
  { match: /^gpt-4\.1-nano/i, inputPerM: 0.05, outputPerM: 0.2 },
  { match: /^gpt-4\.1-mini/i, inputPerM: 0.2, outputPerM: 0.8 },
  { match: /^gpt-4\.1/i, inputPerM: 1.0, outputPerM: 4.0 },
  { match: /^gpt-4o-mini/i, inputPerM: 0.075, outputPerM: 0.3 },
  { match: /^gpt-4o/i, inputPerM: 1.25, outputPerM: 5.0 },
  { match: /^o[134]-mini/i, inputPerM: 0.55, outputPerM: 2.2 },
  { match: /^o3(?:-|$)/i, inputPerM: 1.0, outputPerM: 4.0 },
  { match: /^o1(?:-|$)/i, inputPerM: 7.5, outputPerM: 30.0 },
  // Anthropic Claude (50% Batch discount)
  { match: /^claude-haiku-4/i, inputPerM: 0.5, outputPerM: 2.5 },
  { match: /^claude-3-5-haiku/i, inputPerM: 0.4, outputPerM: 2.0 },
  { match: /^claude-3-haiku/i, inputPerM: 0.125, outputPerM: 0.625 },
  { match: /^claude-(?:sonnet-4|3-[57]-sonnet)/i, inputPerM: 1.5, outputPerM: 7.5 },
  { match: /^claude-(?:opus-4|3-opus)/i, inputPerM: 7.5, outputPerM: 37.5 },
  // Google Gemini (50% Batch discount)
  { match: /^gemini-2\.[05]-flash-lite/i, inputPerM: 0.0375, outputPerM: 0.15 },
  { match: /^gemini-2\.5-flash/i, inputPerM: 0.15, outputPerM: 1.25 },
  { match: /^gemini-2\.0-flash/i, inputPerM: 0.05, outputPerM: 0.2 },
  { match: /^gemini-(?:2\.5|1\.5)-pro/i, inputPerM: 0.625, outputPerM: 5.0 },
];

export function estimateBatchCostUsd(
  model: string | null,
  promptTokens: number,
  completionTokens: number
): number {
  if (!model || (promptTokens <= 0 && completionTokens <= 0)) return 0;
  const normalized = model.trim().replace(/^models\//i, '');
  for (const rule of BATCH_PRICE_RULES) {
    if (rule.match.test(normalized)) {
      return (
        (promptTokens * rule.inputPerM + completionTokens * rule.outputPerM) /
        1_000_000
      );
    }
  }
  return 0;
}

export function detectAiJsonlFormat(items: unknown[]): AiJsonlFormat {
  const sample = items.slice(0, 20).filter(isRecord);
  if (sample.length === 0) return 'generic';

  let openAiCount = 0;
  let anthropicCount = 0;
  let geminiCount = 0;
  let finetuneCount = 0;

  for (const rec of sample) {
    if ('custom_id' in rec && ('response' in rec || 'error' in rec)) {
      openAiCount++;
    } else if ('custom_id' in rec && isRecord(rec.result) && 'type' in rec.result) {
      anthropicCount++;
    } else if (
      ('key' in rec || 'request' in rec) &&
      ((isRecord(rec.response) &&
        ('candidates' in rec.response ||
          'usageMetadata' in rec.response ||
          'promptFeedback' in rec.response)) ||
        (isRecord(rec.status) && ('code' in rec.status || 'message' in rec.status)) ||
        ('key' in rec && !('custom_id' in rec) && isRecord(rec.error)))
    ) {
      geminiCount++;
    } else if (Array.isArray(rec.messages)) {
      finetuneCount++;
    }
  }

  const threshold = Math.max(1, Math.ceil(sample.length * 0.5));
  if (openAiCount >= threshold) return 'openai-batch';
  if (anthropicCount >= threshold) return 'anthropic-batch';
  if (geminiCount >= threshold) return 'gemini-batch';
  if (finetuneCount >= threshold) return 'finetune-messages';
  return 'generic';
}

function extractMessageContent(content: unknown): string {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    const parts: string[] = [];
    for (const part of content) {
      if (typeof part === 'string') {
        parts.push(part);
      } else if (isRecord(part)) {
        if (typeof part.text === 'string') parts.push(part.text);
        else if (typeof part.content === 'string') parts.push(part.content);
      }
    }
    return parts.join('\n');
  }
  return '';
}

function extractOpenAiBatchRow(rec: Record<string, unknown>): {
  row: Record<string, unknown>;
  ok: boolean;
  needsReview: boolean;
  unusableReview: boolean;
  reviewNote: string | null;
  silentDrop: boolean;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
} {
  const customId = rec.custom_id ?? rec.id ?? null;
  const response = isRecord(rec.response) ? rec.response : null;
  const body = response && isRecord(response.body) ? response.body : null;
  const statusCode =
    response && typeof response.status_code === 'number' ? response.status_code : null;

  let assistantOutput: string | null = null;
  let finishReason: string | null = null;
  const reviewReasons: string[] = [];
  let unusableReview = false;
  let hasToolCalls = false;
  const model: string | null = body && typeof body.model === 'string' ? body.model : null;

  // Chat Completions API shape
  if (body && Array.isArray(body.choices) && body.choices.length > 0) {
    const first = body.choices[0];
    if (isRecord(first)) {
      if (isRecord(first.message)) {
        const extractedText = extractMessageContent(first.message.content);
        if (extractedText) {
          assistantOutput = extractedText;
        }
        if (Array.isArray(first.message.tool_calls) && first.message.tool_calls.length > 0) {
          hasToolCalls = true;
        }
        if (typeof first.message.refusal === 'string' && first.message.refusal.trim()) {
          reviewReasons.push(`Refusal: ${first.message.refusal.trim()}`);
          unusableReview = true;
        }
      } else if (typeof first.text === 'string') {
        assistantOutput = first.text;
      }
      if (typeof first.finish_reason === 'string') {
        finishReason = first.finish_reason;
        if (finishReason === 'length') {
          reviewReasons.push('Truncated (finish_reason: length — hit max_tokens)');
          unusableReview = true;
        } else if (finishReason === 'content_filter') {
          reviewReasons.push('Filtered (finish_reason: content_filter)');
          unusableReview = true;
        } else if (finishReason === 'tool_calls' || finishReason === 'function_call') {
          hasToolCalls = true;
        }
      }
    }
    if (body.choices.length > 1) {
      reviewReasons.push(`Multiple choices (${body.choices.length}; showing choice[0])`);
    }
  } else if (body && Array.isArray(body.output)) {
    // OpenAI Responses API shape
    const chunks: string[] = [];
    for (const outItem of body.output) {
      if (isRecord(outItem)) {
        if (outItem.type === 'function_call' || outItem.type === 'tool_call') {
          hasToolCalls = true;
        }
        if (Array.isArray(outItem.content)) {
          const text = extractMessageContent(outItem.content);
          if (text) chunks.push(text);
          for (const part of outItem.content) {
            if (isRecord(part) && part.type === 'refusal' && typeof part.refusal === 'string' && part.refusal.trim()) {
              reviewReasons.push(`Refusal: ${part.refusal.trim()}`);
              unusableReview = true;
            }
          }
        }
      }
    }
    if (chunks.length > 0) assistantOutput = chunks.join('\n');
    if (typeof body.status === 'string') {
      finishReason = body.status;
      if (body.status === 'incomplete') {
        const reason =
          isRecord(body.incomplete_details) && typeof body.incomplete_details.reason === 'string'
            ? body.incomplete_details.reason
            : 'incomplete';
        reviewReasons.push(`Incomplete (${reason})`);
        unusableReview = true;
      }
    }
  } else if (body && typeof body.output_text === 'string') {
    assistantOutput = body.output_text;
  }

  // Usage extraction (Chat Completions + Responses API naming)
  const usage = body && isRecord(body.usage) ? body.usage : null;
  const promptTokens =
    usage && typeof usage.prompt_tokens === 'number'
      ? usage.prompt_tokens
      : usage && typeof usage.input_tokens === 'number'
        ? usage.input_tokens
        : 0;
  const completionTokens =
    usage && typeof usage.completion_tokens === 'number'
      ? usage.completion_tokens
      : usage && typeof usage.output_tokens === 'number'
        ? usage.output_tokens
        : 0;
  const totalTokens =
    usage && typeof usage.total_tokens === 'number'
      ? usage.total_tokens
      : promptTokens + completionTokens;

  // Error extraction + explicit OpenAI status_code: 0 silent worker drop detection
  const silentDrop = statusCode === 0;
  let errorText: string | null = null;
  if (isRecord(rec.error)) {
    errorText =
      typeof rec.error.message === 'string'
        ? rec.error.message
        : JSON.stringify(rec.error);
  } else if (typeof rec.error === 'string' && rec.error) {
    errorText = rec.error;
  } else if (body && isRecord(body.error)) {
    errorText =
      typeof body.error.message === 'string'
        ? body.error.message
        : JSON.stringify(body.error);
  } else if (silentDrop) {
    errorText = 'Silent worker drop (status_code: 0 — no upstream HTTP response)';
  }

  const ok = !silentDrop && !errorText && (statusCode === null || (statusCode >= 200 && statusCode < 300));
  if (ok && !assistantOutput && !hasToolCalls && reviewReasons.length === 0) {
    reviewReasons.push('Empty output (HTTP 200 with no assistant text)');
    unusableReview = true;
  }
  const reviewNote = reviewReasons.length > 0 ? reviewReasons.join('; ') : null;
  const needsReview = ok && reviewReasons.length > 0;
  const estimatedCostUsd = estimateBatchCostUsd(model, promptTokens, completionTokens);

  return {
    row: {
      custom_id: customId,
      status_code: statusCode,
      model,
      assistant_output: assistantOutput,
      finish_reason: finishReason,
      prompt_tokens: promptTokens || null,
      completion_tokens: completionTokens || null,
      total_tokens: totalTokens || null,
      error: errorText,
      review_note: reviewNote,
    },
    ok,
    needsReview,
    unusableReview: ok && unusableReview,
    reviewNote,
    silentDrop,
    promptTokens,
    completionTokens,
    totalTokens,
    estimatedCostUsd,
  };
}

function extractAnthropicBatchRow(rec: Record<string, unknown>): {
  row: Record<string, unknown>;
  ok: boolean;
  needsReview: boolean;
  unusableReview: boolean;
  reviewNote: string | null;
  silentDrop: boolean;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
} {
  const customId = rec.custom_id ?? null;
  const result = isRecord(rec.result) ? rec.result : null;
  const resultType = result && typeof result.type === 'string' ? result.type : null;
  const message = result && isRecord(result.message) ? result.message : null;
  const model = message && typeof message.model === 'string' ? message.model : null;
  const stopReason =
    message && typeof message.stop_reason === 'string' ? message.stop_reason : null;
  const assistantOutput = message ? extractMessageContent(message.content) || null : null;
  const hasToolUse =
    stopReason === 'tool_use' ||
    (message &&
      Array.isArray(message.content) &&
      message.content.some((part) => isRecord(part) && part.type === 'tool_use'));

  const reviewReasons: string[] = [];
  let unusableReview = false;
  if (stopReason === 'max_tokens') {
    reviewReasons.push('Truncated (stop_reason: max_tokens)');
    unusableReview = true;
  } else if (stopReason === 'refusal') {
    reviewReasons.push('Refusal (stop_reason: refusal)');
    unusableReview = true;
  }

  const usage = message && isRecord(message.usage) ? message.usage : null;
  const promptTokens =
    usage && typeof usage.input_tokens === 'number' ? usage.input_tokens : 0;
  const completionTokens =
    usage && typeof usage.output_tokens === 'number' ? usage.output_tokens : 0;
  const totalTokens = promptTokens + completionTokens;

  let errorText: string | null = null;
  if (result && isRecord(result.error)) {
    errorText =
      typeof result.error.message === 'string'
        ? result.error.message
        : JSON.stringify(result.error);
  } else if (resultType && resultType !== 'succeeded') {
    errorText = resultType;
  }

  const ok = resultType === 'succeeded' && !errorText;
  if (ok && !assistantOutput && !hasToolUse && reviewReasons.length === 0) {
    reviewReasons.push('Empty output (no assistant text returned)');
    unusableReview = true;
  }
  const reviewNote = reviewReasons.length > 0 ? reviewReasons.join('; ') : null;
  const needsReview = ok && reviewReasons.length > 0;
  const estimatedCostUsd = estimateBatchCostUsd(model, promptTokens, completionTokens);

  return {
    row: {
      custom_id: customId,
      result_type: resultType,
      model,
      assistant_output: assistantOutput,
      stop_reason: stopReason,
      input_tokens: promptTokens || null,
      output_tokens: completionTokens || null,
      total_tokens: totalTokens || null,
      error: errorText,
      review_note: reviewNote,
    },
    ok,
    needsReview,
    unusableReview: ok && unusableReview,
    reviewNote,
    silentDrop: false,
    promptTokens,
    completionTokens,
    totalTokens,
    estimatedCostUsd,
  };
}

function extractGeminiPartsText(parts: unknown): string {
  if (!Array.isArray(parts)) return '';
  const chunks: string[] = [];
  for (const part of parts) {
    if (isRecord(part) && typeof part.text === 'string' && part.text) {
      chunks.push(part.text);
    }
  }
  return chunks.join('\n');
}

function extractGeminiBatchRow(rec: Record<string, unknown>): {
  row: Record<string, unknown>;
  ok: boolean;
  needsReview: boolean;
  unusableReview: boolean;
  reviewNote: string | null;
  silentDrop: boolean;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
} {
  const customId = rec.key ?? rec.custom_id ?? rec.id ?? null;
  const response = isRecord(rec.response) ? rec.response : null;
  const model =
    response && typeof response.modelVersion === 'string'
      ? response.modelVersion
      : response && typeof response.model === 'string'
        ? response.model
        : null;

  let assistantOutput: string | null = null;
  let finishReason: string | null = null;
  const reviewReasons: string[] = [];
  let unusableReview = false;
  let hasFunctionCall = false;

  if (response && Array.isArray(response.candidates) && response.candidates.length > 0) {
    const first = response.candidates[0];
    if (isRecord(first)) {
      if (isRecord(first.content)) {
        const text = extractGeminiPartsText(first.content.parts);
        if (text) assistantOutput = text;
        if (
          Array.isArray(first.content.parts) &&
          first.content.parts.some((p) => isRecord(p) && 'functionCall' in p)
        ) {
          hasFunctionCall = true;
        }
      }
      if (typeof first.finishReason === 'string') {
        finishReason = first.finishReason;
        if (finishReason === 'MAX_TOKENS') {
          reviewReasons.push('Truncated (finishReason: MAX_TOKENS)');
          unusableReview = true;
        } else if (
          finishReason === 'SAFETY' ||
          finishReason === 'RECITATION' ||
          finishReason === 'PROHIBITED_CONTENT' ||
          finishReason === 'BLOCKLIST' ||
          finishReason === 'SPII' ||
          finishReason === 'OTHER'
        ) {
          reviewReasons.push(`Filtered (finishReason: ${finishReason})`);
          unusableReview = true;
        }
      }
    }
    if (response.candidates.length > 1) {
      reviewReasons.push(`Multiple candidates (${response.candidates.length}; showing candidate[0])`);
    }
  }

  // Catch Gemini prompt-level safety blocks (`response.promptFeedback.blockReason`)
  if (response && isRecord(response.promptFeedback) && typeof response.promptFeedback.blockReason === 'string') {
    const blockReason = response.promptFeedback.blockReason;
    if (!finishReason) {
      finishReason = `BLOCKED_${blockReason}`;
    }
    reviewReasons.push(`Prompt blocked (promptFeedback: ${blockReason})`);
    unusableReview = true;
  }

  const usage = response && isRecord(response.usageMetadata) ? response.usageMetadata : null;
  const promptTokens =
    usage && typeof usage.promptTokenCount === 'number' ? usage.promptTokenCount : 0;
  const completionTokens =
    usage && typeof usage.candidatesTokenCount === 'number'
      ? usage.candidatesTokenCount
      : 0;
  const totalTokens =
    usage && typeof usage.totalTokenCount === 'number'
      ? usage.totalTokenCount
      : promptTokens + completionTokens;

  let errorText: string | null = null;
  let statusCode: number | null = response ? 200 : null;

  if (isRecord(rec.error)) {
    if (typeof rec.error.code === 'number') statusCode = rec.error.code;
    errorText =
      typeof rec.error.message === 'string'
        ? rec.error.message
        : JSON.stringify(rec.error);
  } else if (typeof rec.error === 'string' && rec.error) {
    errorText = rec.error;
  } else if (isRecord(rec.status)) {
    const code = typeof rec.status.code === 'number' ? rec.status.code : null;
    if (code !== null && code !== 0) {
      statusCode = code;
      errorText =
        typeof rec.status.message === 'string'
          ? rec.status.message
          : `Gemini status code ${code}`;
    } else if (typeof rec.status.message === 'string' && rec.status.message.trim() && !response) {
      errorText = rec.status.message;
    }
  }

  const ok = !errorText && response !== null;
  if (ok && !assistantOutput && !hasFunctionCall && reviewReasons.length === 0) {
    reviewReasons.push('Empty output (no candidates or text returned)');
    unusableReview = true;
  }
  const reviewNote = reviewReasons.length > 0 ? reviewReasons.join('; ') : null;
  const needsReview = ok && reviewReasons.length > 0;
  const estimatedCostUsd = estimateBatchCostUsd(model, promptTokens, completionTokens);

  return {
    row: {
      custom_id: customId,
      status_code: statusCode,
      model,
      assistant_output: assistantOutput,
      finish_reason: finishReason,
      prompt_tokens: promptTokens || null,
      completion_tokens: completionTokens || null,
      total_tokens: totalTokens || null,
      error: errorText,
      review_note: reviewNote,
    },
    ok,
    needsReview,
    unusableReview: ok && unusableReview,
    reviewNote,
    silentDrop: false,
    promptTokens,
    completionTokens,
    totalTokens,
    estimatedCostUsd,
  };
}

const VALID_ROLES = new Set(['system', 'developer', 'user', 'assistant', 'tool', 'function']);

function extractFinetuneRow(rec: Record<string, unknown>, idx: number): {
  row: Record<string, unknown>;
  valid: boolean;
  estTokens: number;
} {
  const messages = Array.isArray(rec.messages) ? rec.messages : [];
  const issues: string[] = [];

  if (messages.length === 0) {
    issues.push('messages array is empty');
  }

  const systemParts: string[] = [];
  const userParts: string[] = [];
  const assistantParts: string[] = [];
  let hasAssistant = false;
  let estTokens = 0;

  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];
    if (!isRecord(msg)) {
      issues.push(`msg[${i}] is not an object`);
      continue;
    }
    const role = typeof msg.role === 'string' ? msg.role : '';
    if (!VALID_ROLES.has(role)) {
      issues.push(`msg[${i}] invalid role "${role}"`);
    }
    const text = extractMessageContent(msg.content);
    if (!text && !msg.tool_calls) {
      issues.push(`msg[${i}] empty content`);
    }
    estTokens += estimateTextTokens(text) + 4;

    if (role === 'system' || role === 'developer') systemParts.push(text);
    else if (role === 'user') userParts.push(text);
    else if (role === 'assistant') {
      hasAssistant = true;
      assistantParts.push(text);
    }
  }

  if (messages.length > 0 && !hasAssistant) {
    issues.push('missing assistant message');
  }

  const valid = issues.length === 0;
  return {
    row: {
      record: idx + 1,
      turns: messages.length,
      system_prompt: systemParts.join('\n---\n') || null,
      user_prompt: userParts.join('\n---\n') || null,
      assistant_response: assistantParts.join('\n---\n') || null,
      est_tokens: estTokens,
      valid_schema: valid,
      validation_issue: issues.length > 0 ? issues.join('; ') : null,
    },
    valid,
    estTokens,
  };
}

export function extractAiJsonlDataset(
  items: unknown[],
  flattenFallback = true
): {
  preview: TablePreviewData;
  summary: AiJsonlSummary;
} {
  const detectedFormat = detectAiJsonlFormat(items);
  if (items.length === 0) {
    return {
      preview: { columns: [], rows: [], rawRowCount: 0 },
      summary: {
        detectedFormat,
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
    };
  }

  if (
    detectedFormat === 'openai-batch' ||
    detectedFormat === 'anthropic-batch' ||
    detectedFormat === 'gemini-batch'
  ) {
    const rows: Record<string, unknown>[] = [];
    let successCount = 0;
    let needsReviewCount = 0;
    let errorCount = 0;
    let silentDropCount = 0;
    let totalPromptTokens = 0;
    let totalCompletionTokens = 0;
    let totalTokens = 0;
    let estimatedCostUsd = 0;

    for (const item of items) {
      const rec = isRecord(item) ? item : { value: item };
      const extracted =
        detectedFormat === 'anthropic-batch'
          ? extractAnthropicBatchRow(rec)
          : detectedFormat === 'gemini-batch'
            ? extractGeminiBatchRow(rec)
            : extractOpenAiBatchRow(rec);
      rows.push(extracted.row);
      if (!extracted.ok) {
        errorCount++;
      } else if (extracted.unusableReview) {
        needsReviewCount++;
      } else {
        successCount++;
        if (extracted.needsReview) needsReviewCount++;
      }
      if (extracted.silentDrop) silentDropCount++;
      totalPromptTokens += extracted.promptTokens;
      totalCompletionTokens += extracted.completionTokens;
      totalTokens += extracted.totalTokens;
      estimatedCostUsd += extracted.estimatedCostUsd;
    }

    // Only keep `review_note` column when at least one record needs attention
    if (needsReviewCount === 0) {
      for (const r of rows) {
        delete r.review_note;
      }
    }

    return {
      preview: recordsToTablePreview(rows, false),
      summary: {
        detectedFormat,
        totalRecords: items.length,
        successCount,
        needsReviewCount,
        errorCount,
        silentDropCount,
        totalPromptTokens,
        totalCompletionTokens,
        totalTokens,
        estimatedCostUsd,
        isEstimatedTokens: false,
        schemaIssueCount: 0,
      },
    };
  }

  if (detectedFormat === 'finetune-messages') {
    const rows: Record<string, unknown>[] = [];
    let validCount = 0;
    let invalidCount = 0;
    let estTotalTokens = 0;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const extracted = extractFinetuneRow(isRecord(item) ? item : {}, i);
      rows.push(extracted.row);
      if (extracted.valid) validCount++;
      else invalidCount++;
      estTotalTokens += extracted.estTokens;
    }

    return {
      preview: recordsToTablePreview(rows, false),
      summary: {
        detectedFormat,
        totalRecords: items.length,
        successCount: validCount,
        needsReviewCount: 0,
        errorCount: invalidCount,
        silentDropCount: 0,
        totalPromptTokens: 0,
        totalCompletionTokens: 0,
        totalTokens: estTotalTokens,
        estimatedCostUsd: 0,
        isEstimatedTokens: true,
        schemaIssueCount: invalidCount,
      },
    };
  }

  // Generic JSONL fallback
  const estTokens = items.reduce<number>(
    (acc, item) => acc + estimateTextTokens(JSON.stringify(item)),
    0
  );
  return {
    preview: recordsToTablePreview(items, flattenFallback),
    summary: {
      detectedFormat: 'generic',
      totalRecords: items.length,
      successCount: items.length,
      needsReviewCount: 0,
      errorCount: 0,
      silentDropCount: 0,
      totalPromptTokens: 0,
      totalCompletionTokens: 0,
      totalTokens: estTokens,
      estimatedCostUsd: 0,
      isEstimatedTokens: true,
      schemaIssueCount: 0,
    },
  };
}

interface ParsedBatchRequest {
  customId: string;
  hasExplicitId: boolean;
  requestModel: string | null;
  requestSystem: string | null;
  requestPrompt: string | null;
  rawLine: string;
  lineNumber: number;
}

function extractInputFieldText(input: unknown): string {
  if (typeof input === 'string') return input;
  if (Array.isArray(input)) {
    const parts: string[] = [];
    for (const item of input) {
      if (typeof item === 'string') {
        parts.push(item);
      } else if (isRecord(item)) {
        const text = extractMessageContent(item.content ?? item.text);
        if (text) {
          const role = typeof item.role === 'string' ? item.role : '';
          parts.push(role && role !== 'user' ? `[${role}] ${text}` : text);
        }
      }
    }
    return parts.join('\n---\n');
  }
  if (isRecord(input)) {
    return extractMessageContent(input.content ?? input.text) || JSON.stringify(input);
  }
  return '';
}

function extractBatchRequestMeta(
  rec: Record<string, unknown>,
  rawLine: string,
  lineNumber: number
): ParsedBatchRequest {
  const rawId = rec.custom_id ?? rec.key ?? rec.id;
  const hasExplicitId =
    rawId !== undefined && rawId !== null && String(rawId).trim() !== '';
  const customId = hasExplicitId ? String(rawId) : `(line-${lineNumber})`;

  // OpenAI Batch uses `body`, Anthropic Message Batches uses `params`, Gemini Batch uses `request`
  const payload = isRecord(rec.body)
    ? rec.body
    : isRecord(rec.params)
      ? rec.params
      : isRecord(rec.request)
        ? rec.request
        : rec;

  const requestModel =
    typeof payload.model === 'string' ? payload.model : null;

  const systemParts: string[] = [];
  const promptParts: string[] = [];

  // OpenAI Responses API `instructions`, Anthropic top-level `system`, or Gemini `systemInstruction`
  if (typeof payload.instructions === 'string' && payload.instructions.trim()) {
    systemParts.push(payload.instructions);
  }
  if (payload.system !== undefined && payload.system !== null) {
    const sysText = extractMessageContent(payload.system);
    if (sysText) systemParts.push(sysText);
  }
  const sysInstr = isRecord(payload.systemInstruction)
    ? payload.systemInstruction
    : isRecord(payload.system_instruction)
      ? payload.system_instruction
      : null;
  if (sysInstr) {
    const sysText = extractGeminiPartsText(sysInstr.parts);
    if (sysText) systemParts.push(sysText);
  }

  // OpenAI Chat Completions / Anthropic `messages`
  if (Array.isArray(payload.messages)) {
    for (const msg of payload.messages) {
      if (!isRecord(msg)) continue;
      const role = typeof msg.role === 'string' ? msg.role : '';
      const text = extractMessageContent(msg.content);
      if (!text) continue;
      if (role === 'system' || role === 'developer') {
        systemParts.push(text);
      } else if (role === 'user') {
        promptParts.push(text);
      } else {
        promptParts.push(`[${role || 'msg'}] ${text}`);
      }
    }
  }

  // Gemini Batch `contents` array
  if (promptParts.length === 0 && Array.isArray(payload.contents)) {
    for (const contentItem of payload.contents) {
      if (!isRecord(contentItem)) continue;
      const role = typeof contentItem.role === 'string' ? contentItem.role : 'user';
      const text = extractGeminiPartsText(contentItem.parts);
      if (!text) continue;
      if (role === 'system') {
        systemParts.push(text);
      } else if (role === 'user') {
        promptParts.push(text);
      } else {
        promptParts.push(`[${role}] ${text}`);
      }
    }
  }

  // OpenAI Responses API `input` or legacy `prompt`
  if (promptParts.length === 0 && payload.input !== undefined) {
    const inputText = extractInputFieldText(payload.input);
    if (inputText) promptParts.push(inputText);
  } else if (promptParts.length === 0 && payload.prompt !== undefined) {
    const legacyPrompt = extractInputFieldText(payload.prompt);
    if (legacyPrompt) promptParts.push(legacyPrompt);
  }

  return {
    customId,
    hasExplicitId,
    requestModel,
    requestSystem: systemParts.length > 0 ? systemParts.join('\n---\n') : null,
    requestPrompt: promptParts.length > 0 ? promptParts.join('\n---\n') : null,
    rawLine,
    lineNumber,
  };
}

function parseBatchRequestLines(
  requestText: string,
  skipInvalidLines: boolean
): {
  requests: ParsedBatchRequest[];
  error: ParseErrorInfo | null;
  skippedLines: SkippedJsonlLine[];
} {
  const trimmed = requestText.trim();
  if (!trimmed) {
    return { requests: [], error: null, skippedLines: [] };
  }

  const rawLines = requestText.replace(/\r\n/g, '\n').split('\n');
  const requests: ParsedBatchRequest[] = [];
  const skippedLines: SkippedJsonlLine[] = [];

  for (let i = 0; i < rawLines.length; i++) {
    const rawLine = rawLines[i];
    const lineContent = rawLine.trim();
    if (!lineContent) continue;

    try {
      const parsed: unknown = JSON.parse(lineContent);
      const rec = isRecord(parsed) ? parsed : { value: parsed };
      requests.push(extractBatchRequestMeta(rec, lineContent, i + 1));
    } catch (err) {
      const localErr = extractJsonError(lineContent, err);
      const leadingSpaces = rawLine.length - rawLine.trimStart().length;
      const lineNum = i + 1;
      const colNum = (localErr.column ?? 1) + leadingSpaces;

      if (skipInvalidLines) {
        skippedLines.push({ line: lineNum, message: localErr.message });
      } else {
        return {
          requests: [],
          error: { message: localErr.message, line: lineNum, column: colNum },
          skippedLines,
        };
      }
    }
  }

  return { requests, error: null, skippedLines };
}

/**
 * Reconciles optional Batch API request JSONL (`input.jsonl`) and optional
 * separate Batch error JSONL (`error.jsonl`) with response JSONL (`output.jsonl`)
 * by `custom_id` (handling out-of-order responses cleanly).
 *
 * Detects matched, succeeded, failed, missing, orphan, and duplicate tasks,
 * and builds an exact `retry.jsonl` containing original request lines for all
 * failed or missing tasks ready for re-submission.
 */
export function reconcileAiBatchDataset(
  outputItems: unknown[],
  requestText: string,
  options?: {
    errorText?: string;
    flattenFallback?: boolean;
    skipInvalidLines?: boolean;
  }
): {
  preview: TablePreviewData;
  summary: AiJsonlSummary;
  retryJsonl: string;
} {
  const flattenFallback = options?.flattenFallback ?? true;
  const skipInvalidLines = options?.skipInvalidLines ?? false;
  const errorText = options?.errorText ?? '';

  const hasReqText = Boolean(requestText.trim());
  const hasErrText = Boolean(errorText.trim());

  if (!hasReqText && !hasErrText) {
    const base = extractAiJsonlDataset(outputItems, flattenFallback);
    return { ...base, retryJsonl: '' };
  }

  // Parse optional separate error.jsonl file (OpenAI writes failed/expired tasks separately)
  const parsedErrFile = hasErrText
    ? parseJsonlWithDiagnostics(errorText, { skipInvalidLines })
    : { items: [] as unknown[], error: null as ParseErrorInfo | null, totalNonEmptyLines: 0, skippedLines: [] as SkippedJsonlLine[] };

  if (parsedErrFile.error) {
    const base = extractAiJsonlDataset(outputItems, flattenFallback);
    return {
      preview: base.preview,
      summary: {
        ...base.summary,
        reconciliation: {
          active: true,
          requestCount: 0,
          uniqueRequestCount: 0,
          responseCount: outputItems.length,
          errorFileCount: 0,
          matchedCount: 0,
          succeededCount: base.summary.successCount,
          needsReviewCount: base.summary.needsReviewCount,
          failedCount: base.summary.errorCount,
          missingCount: 0,
          orphanResponseCount: 0,
          duplicateRequestCount: 0,
          duplicateResponseCount: 0,
          statusConflictCount: 0,
          retryableCount: 0,
          requestError: null,
          errorFileError: parsedErrFile.error,
          skippedRequestLines: [],
        },
      },
      retryJsonl: '',
    };
  }

  const combinedResponseItems = [...outputItems, ...parsedErrFile.items];

  if (!hasReqText) {
    // User attached error.jsonl alongside output.jsonl without input.jsonl -> merge & extract cleanly
    const merged = extractAiJsonlDataset(combinedResponseItems, flattenFallback);
    return {
      preview: merged.preview,
      summary: {
        ...merged.summary,
        reconciliation: {
          active: true,
          requestCount: 0,
          uniqueRequestCount: 0,
          responseCount: combinedResponseItems.length,
          errorFileCount: parsedErrFile.items.length,
          matchedCount: 0,
          succeededCount: merged.summary.successCount,
          needsReviewCount: merged.summary.needsReviewCount,
          failedCount: merged.summary.errorCount,
          missingCount: 0,
          orphanResponseCount: 0,
          duplicateRequestCount: 0,
          duplicateResponseCount: 0,
          statusConflictCount: 0,
          retryableCount: 0,
          requestError: null,
          errorFileError: null,
          skippedRequestLines: [],
        },
      },
      retryJsonl: '',
    };
  }

  const parsedReq = parseBatchRequestLines(requestText, skipInvalidLines);
  if (parsedReq.error) {
    const base = extractAiJsonlDataset(combinedResponseItems, flattenFallback);
    return {
      preview: base.preview,
      summary: {
        ...base.summary,
        reconciliation: {
          active: true,
          requestCount: 0,
          uniqueRequestCount: 0,
          responseCount: combinedResponseItems.length,
          errorFileCount: parsedErrFile.items.length,
          matchedCount: 0,
          succeededCount: 0,
          needsReviewCount: base.summary.needsReviewCount,
          failedCount: base.summary.errorCount,
          missingCount: 0,
          orphanResponseCount: 0,
          duplicateRequestCount: 0,
          duplicateResponseCount: 0,
          statusConflictCount: 0,
          retryableCount: 0,
          requestError: parsedReq.error,
          errorFileError: null,
          skippedRequestLines: parsedReq.skippedLines,
        },
      },
      retryJsonl: '',
    };
  }

  const detectedOutputFormat = detectAiJsonlFormat(combinedResponseItems);
  const isAnthropic =
    detectedOutputFormat === 'anthropic-batch' ||
    (detectedOutputFormat === 'generic' &&
      combinedResponseItems.length === 0 &&
      parsedReq.requests.some((r) => r.rawLine.includes('"params"')));
  const isGemini =
    detectedOutputFormat === 'gemini-batch' ||
    (!isAnthropic &&
      detectedOutputFormat === 'generic' &&
      combinedResponseItems.length === 0 &&
      parsedReq.requests.some((r) => r.rawLine.includes('"contents"') && r.rawLine.includes('"request"')));

  const effectiveFormat: AiJsonlFormat = isAnthropic
    ? 'anthropic-batch'
    : isGemini
      ? 'gemini-batch'
      : 'openai-batch';

  // Index requests by custom_id preserving submission order
  // Display labels like "(line-1)" are valid explicit IDs too. A fresh
  // symbol keeps each unkeyed row isolated, even across the two files.
  type JoinKey = string | symbol;
  const reqCountById = new Map<JoinKey, number>();
  const firstReqById = new Map<JoinKey, ParsedBatchRequest>();
  let duplicateRequestCount = 0;

  for (const req of parsedReq.requests) {
    const key = req.hasExplicitId ? req.customId : Symbol();
    const prevCount = reqCountById.get(key) ?? 0;
    reqCountById.set(key, prevCount + 1);
    if (prevCount === 0) {
      firstReqById.set(key, req);
    } else {
      duplicateRequestCount++;
    }
  }

  // Parse all response records (output.jsonl + error.jsonl) and group by custom_id
  interface ExtractedResponse {
    key: JoinKey;
    customId: string;
    row: Record<string, unknown>;
    ok: boolean;
    needsReview: boolean;
    unusableReview: boolean;
    reviewNote: string | null;
    silentDrop: boolean;
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    estimatedCostUsd: number;
  }

  const responsesById = new Map<JoinKey, ExtractedResponse[]>();
  const orderedOrphanResponses: ExtractedResponse[] = [];
  let duplicateResponseCount = 0;
  let totalPromptTokens = 0;
  let totalCompletionTokens = 0;
  let totalTokens = 0;
  let totalErrResponses = 0;
  let totalNeedsReview = 0;
  let silentDropCount = 0;
  let estimatedCostUsd = 0;

  for (let i = 0; i < combinedResponseItems.length; i++) {
    const item = combinedResponseItems[i];
    const rec = isRecord(item) ? item : { value: item };
    const extracted = isAnthropic
      ? extractAnthropicBatchRow(rec)
      : isGemini
        ? extractGeminiBatchRow(rec)
        : extractOpenAiBatchRow(rec);

    const rawId = extracted.row.custom_id;
    const hasId = rawId !== undefined && rawId !== null && String(rawId).trim() !== '';
    const customId = hasId ? String(rawId) : `(response-${i + 1})`;
    const key = hasId ? customId : Symbol();

    totalPromptTokens += extracted.promptTokens;
    totalCompletionTokens += extracted.completionTokens;
    totalTokens += extracted.totalTokens;
    estimatedCostUsd += extracted.estimatedCostUsd;
    if (extracted.silentDrop) silentDropCount++;
    if (extracted.needsReview) totalNeedsReview++;
    if (!extracted.ok) totalErrResponses++;

    const entry: ExtractedResponse = {
      key,
      customId,
      row: extracted.row,
      ok: extracted.ok,
      needsReview: extracted.needsReview,
      unusableReview: extracted.unusableReview,
      reviewNote: extracted.reviewNote,
      silentDrop: extracted.silentDrop,
      promptTokens: extracted.promptTokens,
      completionTokens: extracted.completionTokens,
      totalTokens: extracted.totalTokens,
      estimatedCostUsd: extracted.estimatedCostUsd,
    };

    const existing = responsesById.get(key);
    if (existing) {
      existing.push(entry);
      duplicateResponseCount++;
    } else {
      responsesById.set(key, [entry]);
    }

    if (!firstReqById.has(key)) {
      orderedOrphanResponses.push(entry);
    }
  }

  const hasAnySystemPrompt = parsedReq.requests.some((r) => Boolean(r.requestSystem));
  const hasAnyRequestModel = parsedReq.requests.some((r) => Boolean(r.requestModel));
  const hasAnyDuplicates = duplicateRequestCount > 0 || duplicateResponseCount > 0;
  const hasAnyReviewNotes = totalNeedsReview > 0;

  const joinedRows: Record<string, unknown>[] = [];
  const retryLines: string[] = [];

  let matchedCount = 0;
  let succeededCount = 0;
  let failedUniqueCount = 0;
  let statusConflictCount = 0;
  let missingCount = 0;
  let missingRequestIdCount = 0;
  const skippedRequestLines: SkippedJsonlLine[] = [...parsedReq.skippedLines];

  const buildRow = (
    customId: string,
    matchStatus: 'ok' | 'needs_review' | 'failed' | 'missing_response' | 'orphan_response',
    dupFlag: string | null,
    req: ParsedBatchRequest | null,
    res: ExtractedResponse | null
  ): Record<string, unknown> => {
    const row: Record<string, unknown> = {
      custom_id: customId,
      match_status: matchStatus,
    };
    if (hasAnyDuplicates) {
      row.duplicate_flag = dupFlag;
    }
    if (hasAnyRequestModel) {
      row.request_model = req?.requestModel ?? null;
    }
    if (hasAnySystemPrompt) {
      row.request_system = req?.requestSystem ?? null;
    }
    row.request_prompt = req?.requestPrompt ?? null;

    if (isAnthropic) {
      row.result_type = res?.row.result_type ?? null;
      row.model = res?.row.model ?? null;
      row.assistant_output = res?.row.assistant_output ?? null;
      row.stop_reason = res?.row.stop_reason ?? null;
      row.input_tokens = res?.row.input_tokens ?? null;
      row.output_tokens = res?.row.output_tokens ?? null;
      row.total_tokens = res?.row.total_tokens ?? null;
      row.error = res?.row.error ?? null;
    } else {
      row.status_code = res?.row.status_code ?? null;
      row.model = res?.row.model ?? null;
      row.assistant_output = res?.row.assistant_output ?? null;
      row.finish_reason = res?.row.finish_reason ?? null;
      row.prompt_tokens = res?.row.prompt_tokens ?? null;
      row.completion_tokens = res?.row.completion_tokens ?? null;
      row.total_tokens = res?.row.total_tokens ?? null;
      row.error = res?.row.error ?? null;
    }

    if (hasAnyReviewNotes) {
      row.review_note = res?.reviewNote ?? null;
    }

    return row;
  };

  for (const [key, req] of firstReqById) {
    const { customId } = req;
    const isDupReq = (reqCountById.get(key) ?? 0) > 1;
    const resList = responsesById.get(key);

    if (!req.hasExplicitId) {
      missingRequestIdCount++;
      skippedRequestLines.push({
        line: req.lineNumber,
        message: 'Missing custom_id / key — excluded from retry.jsonl',
      });
    }

    if (!resList || resList.length === 0) {
      missingCount++;
      if (req.hasExplicitId) {
        retryLines.push(req.rawLine);
      }
      joinedRows.push(
        buildRow(
          customId,
          'missing_response',
          isDupReq ? 'dup_request' : null,
          req,
          null
        )
      );
      continue;
    }

    matchedCount++;
    const isDupRes = resList.length > 1;
    const anyCleanSucceeded = resList.some((r) => r.ok && !r.unusableReview);
    const anyNonFailed = resList.some((r) => r.ok);
    const anyFailed = resList.some((r) => !r.ok);
    const hasStatusConflict = anyNonFailed && anyFailed;
    if (hasStatusConflict) {
      statusConflictCount++;
    }

    const dupFlag = hasStatusConflict
      ? 'status_conflict'
      : isDupReq && isDupRes
        ? 'dup_both'
        : isDupReq
          ? 'dup_request'
          : isDupRes
            ? 'dup_response'
            : null;

    if (anyCleanSucceeded) {
      succeededCount++;
    } else if (!anyNonFailed) {
      failedUniqueCount++;
      if (req.hasExplicitId) {
        retryLines.push(req.rawLine);
      }
    }

    for (const res of resList) {
      const rowStatus: 'ok' | 'needs_review' | 'failed' = !res.ok
        ? 'failed'
        : res.needsReview
          ? 'needs_review'
          : 'ok';
      joinedRows.push(
        buildRow(customId, rowStatus, dupFlag, req, res)
      );
    }
  }

  // Append any responses whose custom_id was not present in input.jsonl
  for (const orphan of orderedOrphanResponses) {
    const isDupRes = (responsesById.get(orphan.key)?.length ?? 0) > 1;
    joinedRows.push(
      buildRow(
        orphan.customId,
        'orphan_response',
        isDupRes ? 'dup_response' : null,
        null,
        orphan
      )
    );
  }

  return {
    preview: recordsToTablePreview(joinedRows, false),
    summary: {
      detectedFormat: effectiveFormat,
      totalRecords: joinedRows.length,
      // Deduped per-request counts prevent duplicate/orphan receipts from inflating success rates
      successCount: succeededCount,
      needsReviewCount: totalNeedsReview,
      errorCount: failedUniqueCount + missingCount,
      silentDropCount,
      totalPromptTokens,
      totalCompletionTokens,
      totalTokens,
      estimatedCostUsd,
      isEstimatedTokens: false,
      schemaIssueCount: 0,
      reconciliation: {
        active: true,
        requestCount: parsedReq.requests.length,
        uniqueRequestCount: firstReqById.size,
        responseCount: combinedResponseItems.length,
        errorFileCount: parsedErrFile.items.length,
        matchedCount,
        succeededCount,
        needsReviewCount: totalNeedsReview,
        failedCount: totalErrResponses,
        missingCount,
        orphanResponseCount: orderedOrphanResponses.length,
        duplicateRequestCount,
        duplicateResponseCount,
        statusConflictCount,
        missingRequestIdCount,
        retryableCount: retryLines.length,
        requestError: null,
        errorFileError: null,
        skippedRequestLines,
      },
    },
    retryJsonl: retryLines.join('\n'),
  };
}

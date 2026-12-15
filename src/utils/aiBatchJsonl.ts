import type { ParseErrorInfo, TablePreviewData } from '../types/index.ts';
import { recordsToTablePreview } from './excelJson.ts';
import { extractJsonError } from './yamlJson.ts';
import { parseJsonlWithDiagnostics, type SkippedJsonlLine } from './jsonl.ts';

export type AiJsonlFormat =
  | 'openai-batch'
  | 'anthropic-batch'
  | 'finetune-messages'
  | 'generic';

export interface BatchReconciliationSummary {
  active: boolean;
  requestCount: number;
  responseCount: number;
  errorFileCount: number;
  matchedCount: number;
  succeededCount: number;
  failedCount: number;
  missingCount: number;
  orphanResponseCount: number;
  duplicateRequestCount: number;
  duplicateResponseCount: number;
  retryableCount: number;
  requestError: ParseErrorInfo | null;
  errorFileError: ParseErrorInfo | null;
  skippedRequestLines: SkippedJsonlLine[];
}

export interface AiJsonlSummary {
  detectedFormat: AiJsonlFormat;
  totalRecords: number;
  successCount: number;
  errorCount: number;
  totalPromptTokens: number;
  totalCompletionTokens: number;
  totalTokens: number;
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

export function detectAiJsonlFormat(items: unknown[]): AiJsonlFormat {
  const sample = items.slice(0, 20).filter(isRecord);
  if (sample.length === 0) return 'generic';

  let openAiCount = 0;
  let anthropicCount = 0;
  let finetuneCount = 0;

  for (const rec of sample) {
    if ('custom_id' in rec && ('response' in rec || 'error' in rec)) {
      openAiCount++;
    } else if ('custom_id' in rec && isRecord(rec.result) && 'type' in rec.result) {
      anthropicCount++;
    } else if (Array.isArray(rec.messages)) {
      finetuneCount++;
    }
  }

  const threshold = Math.max(1, Math.ceil(sample.length * 0.5));
  if (openAiCount >= threshold) return 'openai-batch';
  if (anthropicCount >= threshold) return 'anthropic-batch';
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
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
} {
  const customId = rec.custom_id ?? rec.id ?? null;
  const response = isRecord(rec.response) ? rec.response : null;
  const body = response && isRecord(response.body) ? response.body : null;
  const statusCode =
    response && typeof response.status_code === 'number' ? response.status_code : null;

  let assistantOutput: string | null = null;
  let finishReason: string | null = null;
  let model: string | null = body && typeof body.model === 'string' ? body.model : null;

  // Chat Completions API shape
  if (body && Array.isArray(body.choices) && body.choices.length > 0) {
    const first = body.choices[0];
    if (isRecord(first)) {
      if (isRecord(first.message)) {
        assistantOutput = extractMessageContent(first.message.content);
      } else if (typeof first.text === 'string') {
        assistantOutput = first.text;
      }
      if (typeof first.finish_reason === 'string') {
        finishReason = first.finish_reason;
      }
    }
  } else if (body && Array.isArray(body.output)) {
    // OpenAI Responses API shape
    const chunks: string[] = [];
    for (const outItem of body.output) {
      if (isRecord(outItem) && Array.isArray(outItem.content)) {
        const text = extractMessageContent(outItem.content);
        if (text) chunks.push(text);
      }
    }
    if (chunks.length > 0) assistantOutput = chunks.join('\n');
    if (typeof body.status === 'string') finishReason = body.status;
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

  // Error extraction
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
  }

  const ok = !errorText && (statusCode === null || (statusCode >= 200 && statusCode < 300));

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
    },
    ok,
    promptTokens,
    completionTokens,
    totalTokens,
  };
}

function extractAnthropicBatchRow(rec: Record<string, unknown>): {
  row: Record<string, unknown>;
  ok: boolean;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
} {
  const customId = rec.custom_id ?? null;
  const result = isRecord(rec.result) ? rec.result : null;
  const resultType = result && typeof result.type === 'string' ? result.type : null;
  const message = result && isRecord(result.message) ? result.message : null;
  const model = message && typeof message.model === 'string' ? message.model : null;
  const stopReason =
    message && typeof message.stop_reason === 'string' ? message.stop_reason : null;
  const assistantOutput = message ? extractMessageContent(message.content) : null;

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
    },
    ok,
    promptTokens,
    completionTokens,
    totalTokens,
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
        errorCount: 0,
        totalPromptTokens: 0,
        totalCompletionTokens: 0,
        totalTokens: 0,
        isEstimatedTokens: false,
        schemaIssueCount: 0,
      },
    };
  }

  if (detectedFormat === 'openai-batch') {
    const rows: Record<string, unknown>[] = [];
    let successCount = 0;
    let errorCount = 0;
    let totalPromptTokens = 0;
    let totalCompletionTokens = 0;
    let totalTokens = 0;

    for (const item of items) {
      const extracted = extractOpenAiBatchRow(isRecord(item) ? item : { value: item });
      rows.push(extracted.row);
      if (extracted.ok) successCount++;
      else errorCount++;
      totalPromptTokens += extracted.promptTokens;
      totalCompletionTokens += extracted.completionTokens;
      totalTokens += extracted.totalTokens;
    }

    return {
      preview: recordsToTablePreview(rows, false),
      summary: {
        detectedFormat,
        totalRecords: items.length,
        successCount,
        errorCount,
        totalPromptTokens,
        totalCompletionTokens,
        totalTokens,
        isEstimatedTokens: false,
        schemaIssueCount: 0,
      },
    };
  }

  if (detectedFormat === 'anthropic-batch') {
    const rows: Record<string, unknown>[] = [];
    let successCount = 0;
    let errorCount = 0;
    let totalPromptTokens = 0;
    let totalCompletionTokens = 0;
    let totalTokens = 0;

    for (const item of items) {
      const extracted = extractAnthropicBatchRow(isRecord(item) ? item : { value: item });
      rows.push(extracted.row);
      if (extracted.ok) successCount++;
      else errorCount++;
      totalPromptTokens += extracted.promptTokens;
      totalCompletionTokens += extracted.completionTokens;
      totalTokens += extracted.totalTokens;
    }

    return {
      preview: recordsToTablePreview(rows, false),
      summary: {
        detectedFormat,
        totalRecords: items.length,
        successCount,
        errorCount,
        totalPromptTokens,
        totalCompletionTokens,
        totalTokens,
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
        errorCount: invalidCount,
        totalPromptTokens: 0,
        totalCompletionTokens: 0,
        totalTokens: estTotalTokens,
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
      errorCount: 0,
      totalPromptTokens: 0,
      totalCompletionTokens: 0,
      totalTokens: estTokens,
      isEstimatedTokens: true,
      schemaIssueCount: 0,
    },
  };
}

interface ParsedBatchRequest {
  customId: string;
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
  const rawId = rec.custom_id ?? rec.id;
  const customId =
    rawId !== undefined && rawId !== null && String(rawId).trim() !== ''
      ? String(rawId)
      : `(line-${lineNumber})`;

  // OpenAI Batch uses `body`, Anthropic Message Batches uses `params`
  const payload = isRecord(rec.body)
    ? rec.body
    : isRecord(rec.params)
      ? rec.params
      : rec;

  const requestModel =
    typeof payload.model === 'string' ? payload.model : null;

  const systemParts: string[] = [];
  const promptParts: string[] = [];

  // OpenAI Responses API `instructions` or Anthropic top-level `system`
  if (typeof payload.instructions === 'string' && payload.instructions.trim()) {
    systemParts.push(payload.instructions);
  }
  if (payload.system !== undefined && payload.system !== null) {
    const sysText = extractMessageContent(payload.system);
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
          responseCount: outputItems.length,
          errorFileCount: 0,
          matchedCount: 0,
          succeededCount: base.summary.successCount,
          failedCount: base.summary.errorCount,
          missingCount: 0,
          orphanResponseCount: 0,
          duplicateRequestCount: 0,
          duplicateResponseCount: 0,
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
          responseCount: combinedResponseItems.length,
          errorFileCount: parsedErrFile.items.length,
          matchedCount: 0,
          succeededCount: merged.summary.successCount,
          failedCount: merged.summary.errorCount,
          missingCount: 0,
          orphanResponseCount: 0,
          duplicateRequestCount: 0,
          duplicateResponseCount: 0,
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
          responseCount: combinedResponseItems.length,
          errorFileCount: parsedErrFile.items.length,
          matchedCount: 0,
          succeededCount: 0,
          failedCount: base.summary.errorCount,
          missingCount: 0,
          orphanResponseCount: 0,
          duplicateRequestCount: 0,
          duplicateResponseCount: 0,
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

  const effectiveFormat: AiJsonlFormat = isAnthropic
    ? 'anthropic-batch'
    : 'openai-batch';

  // Index requests by custom_id preserving submission order
  const reqCountById = new Map<string, number>();
  const firstReqById = new Map<string, ParsedBatchRequest>();
  const orderedUniqueReqIds: string[] = [];
  let duplicateRequestCount = 0;

  for (const req of parsedReq.requests) {
    const prevCount = reqCountById.get(req.customId) ?? 0;
    reqCountById.set(req.customId, prevCount + 1);
    if (prevCount === 0) {
      firstReqById.set(req.customId, req);
      orderedUniqueReqIds.push(req.customId);
    } else {
      duplicateRequestCount++;
    }
  }

  // Parse all response records (output.jsonl + error.jsonl) and group by custom_id
  interface ExtractedResponse {
    customId: string;
    row: Record<string, unknown>;
    ok: boolean;
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  }

  const responsesById = new Map<string, ExtractedResponse[]>();
  const orderedOrphanResponses: ExtractedResponse[] = [];
  let duplicateResponseCount = 0;
  let totalPromptTokens = 0;
  let totalCompletionTokens = 0;
  let totalTokens = 0;
  let totalOkResponses = 0;
  let totalErrResponses = 0;

  for (let i = 0; i < combinedResponseItems.length; i++) {
    const item = combinedResponseItems[i];
    const rec = isRecord(item) ? item : { value: item };
    const extracted = isAnthropic
      ? extractAnthropicBatchRow(rec)
      : extractOpenAiBatchRow(rec);

    const rawId = extracted.row.custom_id;
    const customId =
      rawId !== undefined && rawId !== null && String(rawId).trim() !== ''
        ? String(rawId)
        : `(response-${i + 1})`;

    totalPromptTokens += extracted.promptTokens;
    totalCompletionTokens += extracted.completionTokens;
    totalTokens += extracted.totalTokens;
    if (extracted.ok) totalOkResponses++;
    else totalErrResponses++;

    const entry: ExtractedResponse = {
      customId,
      row: extracted.row,
      ok: extracted.ok,
      promptTokens: extracted.promptTokens,
      completionTokens: extracted.completionTokens,
      totalTokens: extracted.totalTokens,
    };

    const existing = responsesById.get(customId);
    if (existing) {
      existing.push(entry);
      duplicateResponseCount++;
    } else {
      responsesById.set(customId, [entry]);
    }

    if (!firstReqById.has(customId)) {
      orderedOrphanResponses.push(entry);
    }
  }

  const hasAnySystemPrompt = parsedReq.requests.some((r) => Boolean(r.requestSystem));
  const hasAnyRequestModel = parsedReq.requests.some((r) => Boolean(r.requestModel));
  const hasAnyDuplicates = duplicateRequestCount > 0 || duplicateResponseCount > 0;

  const joinedRows: Record<string, unknown>[] = [];
  const retryLines: string[] = [];

  let matchedCount = 0;
  let succeededCount = 0;
  let missingCount = 0;

  const buildRow = (
    customId: string,
    matchStatus: 'ok' | 'failed' | 'missing_response' | 'orphan_response',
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

    return row;
  };

  for (const customId of orderedUniqueReqIds) {
    const req = firstReqById.get(customId)!;
    const isDupReq = (reqCountById.get(customId) ?? 0) > 1;
    const resList = responsesById.get(customId);

    if (!resList || resList.length === 0) {
      missingCount++;
      retryLines.push(req.rawLine);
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
    const dupFlag =
      isDupReq && isDupRes
        ? 'dup_both'
        : isDupReq
          ? 'dup_request'
          : isDupRes
            ? 'dup_response'
            : null;

    const anySucceeded = resList.some((r) => r.ok);
    if (anySucceeded) {
      succeededCount++;
    } else {
      retryLines.push(req.rawLine);
    }

    for (const res of resList) {
      joinedRows.push(
        buildRow(customId, res.ok ? 'ok' : 'failed', dupFlag, req, res)
      );
    }
  }

  // Append any responses whose custom_id was not present in input.jsonl
  for (const orphan of orderedOrphanResponses) {
    const isDupRes = (responsesById.get(orphan.customId)?.length ?? 0) > 1;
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
      successCount: totalOkResponses,
      errorCount: totalErrResponses + missingCount,
      totalPromptTokens,
      totalCompletionTokens,
      totalTokens,
      isEstimatedTokens: false,
      schemaIssueCount: 0,
      reconciliation: {
        active: true,
        requestCount: parsedReq.requests.length,
        responseCount: combinedResponseItems.length,
        errorFileCount: parsedErrFile.items.length,
        matchedCount,
        succeededCount,
        failedCount: totalErrResponses,
        missingCount,
        orphanResponseCount: orderedOrphanResponses.length,
        duplicateRequestCount,
        duplicateResponseCount,
        retryableCount: retryLines.length,
        requestError: null,
        errorFileError: null,
        skippedRequestLines: parsedReq.skippedLines,
      },
    },
    retryJsonl: retryLines.join('\n'),
  };
}

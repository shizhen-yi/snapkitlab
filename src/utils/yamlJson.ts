import * as yaml from 'js-yaml';
import type {
  JsonToYamlOptions,
  ParseErrorInfo,
  YamlToJsonOptions,
} from '../types';

export const SAMPLE_JSON = `{
  "service": "dataforge-gateway",
  "version": "2.4.0",
  "environment": "production",
  "server": {
    "host": "0.0.0.0",
    "port": 8443,
    "tls": {
      "enabled": true,
      "minVersion": "TLSv1.3"
    }
  },
  "rateLimit": {
    "windowMs": 60000,
    "maxRequests": 1200,
    "whitelist": ["10.0.0.0/8", "192.168.1.10"]
  },
  "routes": [
    {
      "path": "/api/v1/users",
      "methods": ["GET", "POST"],
      "authRequired": true
    },
    {
      "path": "/healthz",
      "methods": ["GET"],
      "authRequired": false
    }
  ]
}`;

export const SAMPLE_YAML = `service: dataforge-gateway
version: 2.4.0
environment: production
server:
  host: 0.0.0.0
  port: 8443
  tls:
    enabled: true
    minVersion: TLSv1.3
rateLimit:
  windowMs: 60000
  maxRequests: 1200
  whitelist:
    - 10.0.0.0/8
    - 192.168.1.10
routes:
  - path: /api/v1/users
    methods:
      - GET
      - POST
    authRequired: true
  - path: /healthz
    methods:
      - GET
    authRequired: false
`;

function offsetToLineColumn(text: string, offset: number): { line: number; column: number } {
  const clamped = Math.max(0, Math.min(offset, text.length));
  let line = 1;
  let lastNewlineIndex = -1;
  for (let i = 0; i < clamped; i++) {
    if (text.charCodeAt(i) === 10) {
      line++;
      lastNewlineIndex = i;
    }
  }
  return {
    line,
    column: clamped - lastNewlineIndex,
  };
}

/**
 * Lightweight RFC-8259 JSON recursive-descent locator used when modern V8
 * JSON.parse error messages omit "at position N" (e.g. Chrome 120+ / Node 20+).
 * Returns the exact 0-based character offset of the first syntax violation.
 */
function findJsonSyntaxErrorOffset(text: string): number | null {
  const len = text.length;
  let i = 0;

  const skipWs = () => {
    while (i < len) {
      const c = text.charCodeAt(i);
      if (c === 32 || c === 9 || c === 10 || c === 13) i++;
      else break;
    }
  };

  const parseString = (): number | null => {
    if (text[i] !== '"') return i;
    i++;
    while (i < len) {
      const c = text.charCodeAt(i);
      if (c === 92) {
        // backslash escape
        if (i + 1 >= len) return i;
        const esc = text[i + 1];
        if (esc === 'u') {
          if (i + 5 >= len || !/^[0-9a-fA-F]{4}$/.test(text.slice(i + 2, i + 6))) {
            return i;
          }
          i += 6;
          continue;
        }
        if (!'"\\/bfnrt'.includes(esc)) return i + 1;
        i += 2;
        continue;
      }
      if (c === 34) {
        i++;
        return null;
      }
      if (c < 0x20) return i;
      i++;
    }
    return len;
  };

  const parseNumber = (): number | null => {
    const start = i;
    if (text[i] === '-') i++;
    if (i >= len) return start;
    if (text[i] === '0') {
      i++;
      if (i < len && text[i] >= '0' && text[i] <= '9') return i;
    } else if (text[i] >= '1' && text[i] <= '9') {
      while (i < len && text[i] >= '0' && text[i] <= '9') i++;
    } else {
      return i;
    }
    if (i < len && text[i] === '.') {
      i++;
      if (i >= len || text[i] < '0' || text[i] > '9') return i;
      while (i < len && text[i] >= '0' && text[i] <= '9') i++;
    }
    if (i < len && (text[i] === 'e' || text[i] === 'E')) {
      i++;
      if (i < len && (text[i] === '+' || text[i] === '-')) i++;
      if (i >= len || text[i] < '0' || text[i] > '9') return i;
      while (i < len && text[i] >= '0' && text[i] <= '9') i++;
    }
    return null;
  };

  const parseValue = (): number | null => {
    skipWs();
    if (i >= len) return len;
    const ch = text[i];
    if (ch === '"') return parseString();
    if (ch === '{') {
      i++;
      skipWs();
      if (i < len && text[i] === '}') {
        i++;
        return null;
      }
      while (i < len) {
        skipWs();
        if (text[i] !== '"') return i;
        const kErr = parseString();
        if (kErr !== null) return kErr;
        skipWs();
        if (text[i] !== ':') return i;
        i++;
        const vErr = parseValue();
        if (vErr !== null) return vErr;
        skipWs();
        if (text[i] === ',') {
          i++;
          continue;
        }
        if (text[i] === '}') {
          i++;
          return null;
        }
        return i;
      }
      return len;
    }
    if (ch === '[') {
      i++;
      skipWs();
      if (i < len && text[i] === ']') {
        i++;
        return null;
      }
      while (i < len) {
        const vErr = parseValue();
        if (vErr !== null) return vErr;
        skipWs();
        if (text[i] === ',') {
          i++;
          continue;
        }
        if (text[i] === ']') {
          i++;
          return null;
        }
        return i;
      }
      return len;
    }
    if (ch === '-' || (ch >= '0' && ch <= '9')) return parseNumber();
    if (text.startsWith('true', i)) {
      i += 4;
      return null;
    }
    if (text.startsWith('false', i)) {
      i += 5;
      return null;
    }
    if (text.startsWith('null', i)) {
      i += 4;
      return null;
    }
    return i;
  };

  const errOff = parseValue();
  if (errOff !== null) return errOff;
  skipWs();
  if (i < len) return i;
  return null;
}

export function extractJsonError(text: string, error: unknown): ParseErrorInfo {
  const rawMessage = error instanceof Error ? error.message : String(error);

  // Match "(line X column Y)" or "at line X column Y"
  const lineColMatch = rawMessage.match(/line\s+(\d+)\s+column\s+(\d+)/i);
  if (lineColMatch) {
    return {
      message: rawMessage,
      line: Number(lineColMatch[1]),
      column: Number(lineColMatch[2]),
    };
  }

  // Match "at position N"
  const posMatch = rawMessage.match(/position\s+(\d+)/i);
  if (posMatch) {
    const pos = Number(posMatch[1]);
    const loc = offsetToLineColumn(text, pos);
    return {
      message: rawMessage,
      line: loc.line,
      column: loc.column,
    };
  }

  // Locate exact token offset via lightweight JSON scanner (handles Chrome 120+ V8 errors)
  const scannedOffset = findJsonSyntaxErrorOffset(text);
  if (scannedOffset !== null) {
    const loc = offsetToLineColumn(text, scannedOffset);
    return {
      message: rawMessage,
      line: loc.line,
      column: loc.column,
    };
  }

  // Fallback for "Unexpected end of JSON input"
  if (/unexpected end/i.test(rawMessage)) {
    const lines = text.split('\n');
    const lastLine = Math.max(1, lines.length);
    const lastCol = Math.max(1, (lines[lastLine - 1]?.length ?? 0) + 1);
    return {
      message: rawMessage,
      line: lastLine,
      column: lastCol,
    };
  }

  return {
    message: rawMessage,
    line: 1,
    column: 1,
  };
}

export function parseJsonWithDiagnostics(text: string): {
  data: unknown;
  error: ParseErrorInfo | null;
} {
  // Strip UTF-8 BOM (\uFEFF) commonly emitted by Windows editors / PowerShell exports
  const cleanText = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const trimmed = cleanText.trim();
  if (!trimmed) {
    return { data: undefined, error: null };
  }

  try {
    const data = JSON.parse(cleanText);
    return { data, error: null };
  } catch (err) {
    return {
      data: undefined,
      error: extractJsonError(cleanText, err),
    };
  }
}

export function extractYamlError(error: unknown): ParseErrorInfo {
  if (error instanceof yaml.YAMLException) {
    const line = typeof error.mark?.line === 'number' ? error.mark.line + 1 : null;
    const column = typeof error.mark?.column === 'number' ? error.mark.column + 1 : null;
    return {
      message: error.reason || error.message,
      line,
      column,
    };
  }
  const msg = error instanceof Error ? error.message : String(error);
  return {
    message: msg,
    line: 1,
    column: 1,
  };
}

export function parseYamlWithDiagnostics(text: string): {
  data: unknown;
  error: ParseErrorInfo | null;
} {
  const trimmed = text.trim();
  if (!trimmed) {
    return { data: undefined, error: null };
  }

  try {
    const data = yaml.load(text);
    return { data, error: null };
  } catch (err) {
    // Support multi-document YAML streams if user pastes --- separated docs
    if (err instanceof yaml.YAMLException && /single document/i.test(err.message)) {
      try {
        const docs = yaml.loadAll(text);
        return { data: docs, error: null };
      } catch (multiErr) {
        return {
          data: undefined,
          error: extractYamlError(multiErr),
        };
      }
    }
    return {
      data: undefined,
      error: extractYamlError(err),
    };
  }
}

function sortObjectKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortObjectKeysDeep);
  }
  if (value !== null && typeof value === 'object' && !(value instanceof Date)) {
    const record = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(record).sort((a, b) => a.localeCompare(b))) {
      Object.defineProperty(sorted, key, {
        value: sortObjectKeysDeep(record[key]),
        enumerable: true,
        writable: true,
        configurable: true,
      });
    }
    return sorted;
  }
  return value;
}

export function convertJsonToYaml(
  jsonText: string,
  options: JsonToYamlOptions
): { output: string; error: ParseErrorInfo | null } {
  const trimmed = jsonText.trim();
  if (!trimmed) {
    return { output: '', error: null };
  }

  const parsed = parseJsonWithDiagnostics(jsonText);
  if (parsed.error) {
    return { output: '', error: parsed.error };
  }

  const payload = options.sortKeys ? sortObjectKeysDeep(parsed.data) : parsed.data;
  const output = yaml.dump(payload, {
    indent: options.indent,
    forceQuotes: options.forceQuotes,
    quoteStyle: 'double',
    noRefs: true,
    lineWidth: -1,
  });

  return { output, error: null };
}

export function countNonJsonYamlFloats(value: unknown, seen = new WeakSet<object>()): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? 0 : 1;
  }
  if (value === null || typeof value !== 'object') return 0;
  if (seen.has(value)) return 0;
  seen.add(value);
  let count = 0;
  if (Array.isArray(value)) {
    for (const item of value) {
      count += countNonJsonYamlFloats(item, seen);
    }
  } else {
    for (const key of Object.keys(value as Record<string, unknown>)) {
      count += countNonJsonYamlFloats((value as Record<string, unknown>)[key], seen);
    }
  }
  return count;
}

export function convertYamlToJson(
  yamlText: string,
  options: YamlToJsonOptions
): { output: string; error: ParseErrorInfo | null; nonJsonFloatCount?: number } {
  const trimmed = yamlText.trim();
  if (!trimmed) {
    return { output: '', error: null, nonJsonFloatCount: 0 };
  }

  const parsed = parseYamlWithDiagnostics(yamlText);
  if (parsed.error) {
    return { output: '', error: parsed.error, nonJsonFloatCount: 0 };
  }

  if (parsed.data === undefined) {
    return { output: 'null', error: null, nonJsonFloatCount: 0 };
  }

  try {
    const nonJsonFloatCount = countNonJsonYamlFloats(parsed.data);
    const output = options.pretty
      ? JSON.stringify(parsed.data, null, options.indent)
      : JSON.stringify(parsed.data);
    return { output, error: null, nonJsonFloatCount };
  } catch (err) {
    return {
      output: '',
      error: {
        message: err instanceof Error ? err.message : String(err),
        line: 1,
        column: 1,
      },
      nonJsonFloatCount: 0,
    };
  }
}

export function formatJsonString(
  jsonText: string,
  indent: 2 | 4 = 2
): { output: string; error: ParseErrorInfo | null } {
  const parsed = parseJsonWithDiagnostics(jsonText);
  if (parsed.error || parsed.data === undefined) {
    return { output: jsonText, error: parsed.error };
  }
  return { output: JSON.stringify(parsed.data, null, indent), error: null };
}

export function minifyJsonString(
  jsonText: string
): { output: string; error: ParseErrorInfo | null } {
  const parsed = parseJsonWithDiagnostics(jsonText);
  if (parsed.error || parsed.data === undefined) {
    return { output: jsonText, error: parsed.error };
  }
  return { output: JSON.stringify(parsed.data), error: null };
}

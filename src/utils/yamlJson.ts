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

export function convertYamlToJson(
  yamlText: string,
  options: YamlToJsonOptions
): { output: string; error: ParseErrorInfo | null } {
  const trimmed = yamlText.trim();
  if (!trimmed) {
    return { output: '', error: null };
  }

  const parsed = parseYamlWithDiagnostics(yamlText);
  if (parsed.error) {
    return { output: '', error: parsed.error };
  }

  if (parsed.data === undefined) {
    return { output: 'null', error: null };
  }

  try {
    const output = options.pretty
      ? JSON.stringify(parsed.data, null, options.indent)
      : JSON.stringify(parsed.data);
    return { output, error: null };
  } catch (err) {
    return {
      output: '',
      error: {
        message: err instanceof Error ? err.message : String(err),
        line: 1,
        column: 1,
      },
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

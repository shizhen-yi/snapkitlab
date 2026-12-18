const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);
const MIN_SAFE = BigInt(Number.MIN_SAFE_INTEGER);

export function isUnsafeIntegerToken(token: string): boolean {
  // Only pure integers (optional leading '-'), never floats or exponents
  if (!/^-?\d+$/.test(token)) return false;
  const digitCount = token[0] === '-' ? token.length - 1 : token.length;
  if (digitCount < 16) return false;
  try {
    const val = BigInt(token);
    return val > MAX_SAFE || val < MIN_SAFE;
  } catch {
    return false;
  }
}

export interface UnsafePrecisionBreakdown {
  intCount: number;
  decimalCount: number;
  totalCount: number;
}

/**
 * Classifies detected unsafe numeric tokens into long integers (>15 digits) vs
 * high-precision decimals (>15 significant digits) so UI warnings stay accurate.
 */
export function classifyUnsafePrecisionNumbers(tokens: string[]): UnsafePrecisionBreakdown {
  let intCount = 0;
  let decimalCount = 0;
  for (const token of tokens) {
    if (isUnsafeIntegerToken(token)) {
      intCount++;
    } else if (isUnsafeHighPrecisionDecimal(token)) {
      decimalCount++;
    }
  }
  return {
    intCount,
    decimalCount,
    totalCount: intCount + decimalCount,
  };
}

/**
 * Returns true if a decimal literal has >15 total significant digits
 * (e.g. 123456789012345.68 or 123456789012345.69), exceeding Excel's 15-digit
 * precision limit and IEEE-754 exact decimal safety.
 */
export function isUnsafeHighPrecisionDecimal(token: string): boolean {
  if (!/^-?\d+\.\d+$/.test(token)) return false;
  const unsigned = token.startsWith('-') ? token.slice(1) : token;
  const [rawInt, rawFrac] = unsigned.split('.');
  const normInt = rawInt.replace(/^0+(?=\d)/, '') || '0';
  const normFrac = rawFrac.replace(/0+$/, '');
  const sigDigits = normInt === '0' ? normFrac.replace(/^0+/, '') : normInt + normFrac;
  return sigDigits.length > 15;
}

function isUnsafePrecisionToken(token: string, includeDecimals: boolean): boolean {
  if (isUnsafeIntegerToken(token)) return true;
  if (includeDecimals && isUnsafeHighPrecisionDecimal(token)) return true;
  return false;
}

function scanJsonUnsafeNumbers(
  jsonText: string,
  includeDecimals: boolean,
  limit: number
): string[] {
  if (!jsonText || jsonText.length < 16) return [];

  const found: string[] = [];
  const len = jsonText.length;
  let i = 0;

  while (i < len) {
    const ch = jsonText[i];

    // Skip double-quoted strings verbatim
    if (ch === '"') {
      i++;
      while (i < len) {
        if (jsonText[i] === '\\') {
          i += 2;
          continue;
        }
        if (jsonText[i] === '"') {
          i++;
          break;
        }
        i++;
      }
      continue;
    }

    // Check potential JSON number token
    if (ch === '-' || (ch >= '0' && ch <= '9')) {
      const start = i;
      if (ch === '-') i++;
      while (i < len && jsonText[i] >= '0' && jsonText[i] <= '9') i++;

      let hasDecimal = false;
      let hasExponent = false;
      if (i < len && jsonText[i] === '.') {
        hasDecimal = true;
        i++;
        while (i < len && jsonText[i] >= '0' && jsonText[i] <= '9') i++;
      }
      if (i < len && (jsonText[i] === 'e' || jsonText[i] === 'E')) {
        hasExponent = true;
        while (i < len && /[0-9eE.+-]/.test(jsonText[i])) i++;
      }

      if (hasExponent) continue;
      if (hasDecimal && !includeDecimals) continue;

      const token = jsonText.slice(start, i);
      if (isUnsafePrecisionToken(token, includeDecimals)) {
        found.push(token);
        if (found.length >= limit) break;
      }
      continue;
    }

    i++;
  }

  return found;
}

function quoteJsonUnsafeNumbers(
  jsonText: string,
  includeDecimals: boolean
): { output: string; count: number } {
  if (!jsonText || jsonText.length < 16) {
    return { output: jsonText, count: 0 };
  }

  const parts: string[] = [];
  let lastFlush = 0;
  let count = 0;
  const len = jsonText.length;
  let i = 0;

  while (i < len) {
    const ch = jsonText[i];

    if (ch === '"') {
      i++;
      while (i < len) {
        if (jsonText[i] === '\\') {
          i += 2;
          continue;
        }
        if (jsonText[i] === '"') {
          i++;
          break;
        }
        i++;
      }
      continue;
    }

    if (ch === '-' || (ch >= '0' && ch <= '9')) {
      const start = i;
      if (ch === '-') i++;
      while (i < len && jsonText[i] >= '0' && jsonText[i] <= '9') i++;

      let hasDecimal = false;
      let hasExponent = false;
      if (i < len && jsonText[i] === '.') {
        hasDecimal = true;
        i++;
        while (i < len && jsonText[i] >= '0' && jsonText[i] <= '9') i++;
      }
      if (i < len && (jsonText[i] === 'e' || jsonText[i] === 'E')) {
        hasExponent = true;
        while (i < len && /[0-9eE.+-]/.test(jsonText[i])) i++;
      }

      if (hasExponent) continue;
      if (hasDecimal && !includeDecimals) continue;

      const token = jsonText.slice(start, i);
      if (isUnsafePrecisionToken(token, includeDecimals)) {
        parts.push(jsonText.slice(lastFlush, start), `"${token}"`);
        lastFlush = i;
        count++;
      }
      continue;
    }

    i++;
  }

  if (count === 0) {
    return { output: jsonText, count: 0 };
  }

  parts.push(jsonText.slice(lastFlush));
  return { output: parts.join(''), count };
}

/**
 * Scans raw JSON text outside strings and returns up to `limit` unsafe integer literals
 * (e.g. 18-19 digit Java/Go Snowflake IDs that JS JSON.parse would silently round).
 */
export function detectUnsafeIntegers(jsonText: string, limit = 10): string[] {
  return scanJsonUnsafeNumbers(jsonText, false, limit);
}

/**
 * Safely wraps unsafe >15-digit JSON integer literals in double quotes
 * (outside strings) so JSON.parse preserves every digit verbatim.
 */
export function stringifyUnsafeIntegers(jsonText: string): {
  output: string;
  count: number;
} {
  return quoteJsonUnsafeNumbers(jsonText, false);
}

/**
 * Scans raw JSON text for BOTH unsafe >15-digit integers AND high-precision decimals
 * (e.g. 123456789012345.68) that IEEE-754 float parsing would silently round.
 */
export function detectUnsafePrecisionNumbers(jsonText: string, limit = 10): string[] {
  return scanJsonUnsafeNumbers(jsonText, true, limit);
}

/**
 * Safely wraps unsafe >15-digit integers and precision-losing decimals in double quotes
 * directly in raw JSON text so every digit survives JSON.parse verbatim.
 */
export function stringifyUnsafePrecisionNumbers(jsonText: string): {
  output: string;
  count: number;
} {
  return quoteJsonUnsafeNumbers(jsonText, true);
}

/**
 * Replaces unsafe >15-digit integers and >15-significant-digit decimals in raw JSON
 * text with unique quoted sentinel strings so JSON.parse + JSON.stringify can format
 * or reshape JSON / JSONL without losing precision on numeric literals.
 */
export function preserveUnsafeJsonNumbers(jsonText: string): {
  sentinelized: string;
  tokens: string[];
  prefix: string;
} {
  if (!jsonText || jsonText.length < 16) {
    return { sentinelized: jsonText, tokens: [], prefix: '' };
  }

  let prefix = '__SKL_RAW_NUM_';
  while (jsonText.includes(prefix)) {
    prefix += 'X_';
  }

  const parts: string[] = [];
  const tokens: string[] = [];
  let lastFlush = 0;
  const len = jsonText.length;
  let i = 0;

  while (i < len) {
    const ch = jsonText[i];

    if (ch === '"') {
      i++;
      while (i < len) {
        if (jsonText[i] === '\\') {
          i += 2;
          continue;
        }
        if (jsonText[i] === '"') {
          i++;
          break;
        }
        i++;
      }
      continue;
    }

    if (ch === '-' || (ch >= '0' && ch <= '9')) {
      const start = i;
      if (ch === '-') i++;
      while (i < len && jsonText[i] >= '0' && jsonText[i] <= '9') i++;

      let hasExponent = false;
      if (i < len && jsonText[i] === '.') {
        i++;
        while (i < len && jsonText[i] >= '0' && jsonText[i] <= '9') i++;
      }
      if (i < len && (jsonText[i] === 'e' || jsonText[i] === 'E')) {
        hasExponent = true;
        while (i < len && /[0-9eE.+-]/.test(jsonText[i])) i++;
      }

      if (hasExponent) continue;

      const token = jsonText.slice(start, i);
      if (isUnsafePrecisionToken(token, true)) {
        const idx = tokens.length;
        tokens.push(token);
        parts.push(jsonText.slice(lastFlush, start), `"${prefix}${idx}__"`);
        lastFlush = i;
      }
      continue;
    }

    i++;
  }

  if (tokens.length === 0) {
    return { sentinelized: jsonText, tokens: [], prefix: '' };
  }

  parts.push(jsonText.slice(lastFlush));
  return { sentinelized: parts.join(''), tokens, prefix };
}

/**
 * Restores quoted sentinel tokens emitted by `preserveUnsafeJsonNumbers` back to
 * their exact original unquoted JSON numeric literals.
 */
export function restorePreservedJsonNumbers(
  serialized: string,
  tokens: string[],
  prefix: string
): string {
  if (tokens.length === 0 || !prefix) return serialized;
  const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`"${escapedPrefix}(\\d+)__"`, 'g');
  return serialized.replace(re, (fullMatch, idxStr: string) => {
    const idx = Number(idxStr);
    return Number.isInteger(idx) && idx >= 0 && idx < tokens.length
      ? tokens[idx]
      : fullMatch;
  });
}

// Matches a YAML mapping value (`key: 1234567890123456789`) or sequence item (`- 1234567890123456789`)
// with an unquoted numeric scalar and optional trailing inline comment.
const YAML_SCALAR_LINE_RE =
  /^(\s*(?:-\s+|[^#\n:]+?:\s+))(-?\d+(?:\.\d+)?)([ \t]*(?:#.*)?)$/;

function processYamlUnsafeNumbers(
  yamlText: string,
  quote: boolean,
  limit = 10
): { found: string[]; output: string; count: number } {
  if (!yamlText || yamlText.length < 16) {
    return { found: [], output: yamlText, count: 0 };
  }

  const lineEnding = yamlText.includes('\r\n') ? '\r\n' : '\n';
  const lines = yamlText.split(/\r?\n/);
  const found: string[] = [];
  let count = 0;

  let blockScalarIndent: number | null = null;

  const nextLines = lines.map((line) => {
    // Handle YAML block scalars (`|` / `>`) so we never mutate literal text blocks
    if (blockScalarIndent !== null) {
      if (line.trim() === '') return line;
      const indent = line.length - line.trimStart().length;
      if (indent > blockScalarIndent) return line;
      blockScalarIndent = null;
    }

    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return line;

    // Detect start of block scalar
    if (/:\s*[|>][+-]?\d*\s*(?:#.*)?$/.test(line) || /^\s*-\s+[|>][+-]?\d*\s*(?:#.*)?$/.test(line)) {
      blockScalarIndent = line.length - line.trimStart().length;
      return line;
    }

    const match = line.match(YAML_SCALAR_LINE_RE);
    if (!match) return line;

    const [, prefix, token, suffix] = match;
    if (!isUnsafePrecisionToken(token, true)) return line;

    if (found.length < limit) {
      found.push(token);
    }
    count++;
    return quote ? `${prefix}"${token}"${suffix}` : line;
  });

  return {
    found,
    output: quote && count > 0 ? nextLines.join(lineEnding) : yamlText,
    count,
  };
}

/**
 * Scans raw YAML source text (before js-yaml rounds numbers to IEEE-754 floats)
 * for unquoted unsafe >15-digit integers and high-precision decimals.
 */
export function detectUnsafeYamlNumbers(yamlText: string, limit = 10): string[] {
  return processYamlUnsafeNumbers(yamlText, false, limit).found;
}

/**
 * Wraps unquoted unsafe >15-digit integers and high-precision decimals in double quotes
 * directly in raw YAML source text, preserving original unrounded digits verbatim.
 */
export function stringifyUnsafeYamlNumbers(yamlText: string): {
  output: string;
  count: number;
} {
  const res = processYamlUnsafeNumbers(yamlText, true, Number.MAX_SAFE_INTEGER);
  return { output: res.output, count: res.count };
}

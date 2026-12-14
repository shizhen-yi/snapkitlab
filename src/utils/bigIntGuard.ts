const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);
const MIN_SAFE = BigInt(Number.MIN_SAFE_INTEGER);

function isUnsafeIntegerToken(token: string): boolean {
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

/**
 * Scans raw JSON text outside strings and returns up to `limit` unsafe integer literals
 * (e.g. 18-19 digit Java/Go Snowflake IDs that JS JSON.parse would silently round).
 */
export function detectUnsafeIntegers(jsonText: string, limit = 10): string[] {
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
      // If followed by fractional or exponent part, advance past whole float/exp token and skip
      if (i < len && (jsonText[i] === '.' || jsonText[i] === 'e' || jsonText[i] === 'E')) {
        while (i < len && /[0-9eE.+-]/.test(jsonText[i])) i++;
        continue;
      }
      const token = jsonText.slice(start, i);
      if (isUnsafeIntegerToken(token)) {
        found.push(token);
        if (found.length >= limit) break;
      }
      continue;
    }

    i++;
  }

  return found;
}

/**
 * Safely wraps unsafe >15-digit JSON integer literals in double quotes
 * (outside strings) so JSON.parse preserves every digit verbatim.
 */
export function stringifyUnsafeIntegers(jsonText: string): {
  output: string;
  count: number;
} {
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
      if (i < len && (jsonText[i] === '.' || jsonText[i] === 'e' || jsonText[i] === 'E')) {
        while (i < len && /[0-9eE.+-]/.test(jsonText[i])) i++;
        continue;
      }
      const token = jsonText.slice(start, i);
      if (isUnsafeIntegerToken(token)) {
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

export interface JsonRepairResult {
  repaired: string;
  changed: boolean;
  fixes: string[];
  error: string | null;
}

/**
 * Repairs common non-strict JSON mistakes found in JS/Python/log snippets:
 * - // single-line comments and /* block comments *\/ (outside strings)
 * - Single-quoted strings ('foo') -> double-quoted ("foo")
 * - Unquoted object keys ({ name: "Alice" } -> { "name": "Alice" })
 * - Python literals (True, False, None -> true, false, null)
 * - Trailing commas before } or ]
 *
 * Uses a character-level tokenizer so string contents (like URLs "https://..."
 * or text containing "True") are never corrupted.
 */
export function repairLenientJson(rawInput: string, indent: 2 | 4 = 2): JsonRepairResult {
  const hadBom = rawInput.charCodeAt(0) === 0xfeff;
  const input = hadBom ? rawInput.slice(1) : rawInput;
  const trimmed = input.trim();
  if (!trimmed) {
    return { repaired: rawInput, changed: false, fixes: [], error: null };
  }

  // Fast path: already valid JSON (if it had BOM, strip BOM and report repaired)
  try {
    const parsed = JSON.parse(input);
    if (hadBom) {
      return {
        repaired: JSON.stringify(parsed, null, indent),
        changed: true,
        fixes: ['utf8-bom'],
        error: null,
      };
    }
    return { repaired: rawInput, changed: false, fixes: [], error: null };
  } catch {
    // Proceed with repair
  }

  const fixes = new Set<string>();
  if (hadBom) fixes.add('utf8-bom');
  const out: string[] = [];
  const len = input.length;
  let i = 0;

  // Helper to peek last significant non-whitespace char emitted
  const lastSignificantChar = (): string => {
    for (let k = out.length - 1; k >= 0; k--) {
      const chunk = out[k];
      for (let j = chunk.length - 1; j >= 0; j--) {
        const c = chunk[j];
        if (!/\s/.test(c)) return c;
      }
    }
    return '';
  };

  while (i < len) {
    const ch = input[i];

    // 1. Double-quoted string: copy verbatim (respecting escapes)
    if (ch === '"') {
      let str = '"';
      i++;
      while (i < len) {
        const c = input[i];
        if (c === '\\' && i + 1 < len) {
          str += c + input[i + 1];
          i += 2;
          continue;
        }
        if (c === '"') {
          str += '"';
          i++;
          break;
        }
        if (c === '\n') {
          str += '\\n';
          fixes.add('escaped-newlines');
          i++;
          continue;
        }
        if (c === '\r') {
          i++;
          continue;
        }
        str += c;
        i++;
      }
      out.push(str);
      continue;
    }

    // 2. Single-quoted string -> double-quoted string
    if (ch === "'") {
      fixes.add('single-quotes');
      let str = '"';
      i++;
      while (i < len) {
        const c = input[i];
        if (c === '\\' && i + 1 < len) {
          const next = input[i + 1];
          if (next === "'") {
            str += "'";
          } else {
            str += '\\' + next;
          }
          i += 2;
          continue;
        }
        if (c === "'") {
          str += '"';
          i++;
          break;
        }
        if (c === '"') {
          str += '\\"';
          i++;
          continue;
        }
        if (c === '\n') {
          str += '\\n';
          i++;
          continue;
        }
        if (c === '\r') {
          i++;
          continue;
        }
        str += c;
        i++;
      }
      out.push(str);
      continue;
    }

    // 3. Single-line comment // ...
    if (ch === '/' && input[i + 1] === '/') {
      fixes.add('comments');
      i += 2;
      while (i < len && input[i] !== '\n') {
        i++;
      }
      continue;
    }

    // 4. Block comment /* ... */
    if (ch === '/' && input[i + 1] === '*') {
      fixes.add('comments');
      i += 2;
      while (i < len && !(input[i] === '*' && input[i + 1] === '/')) {
        i++;
      }
      if (i < len) i += 2;
      continue;
    }

    // 5. Identifiers: unquoted object keys or Python literals (True/False/None) or undefined
    if (/[A-Za-z_$]/.test(ch)) {
      const start = i;
      while (i < len && /[A-Za-z0-9_$-]/.test(input[i])) {
        i++;
      }
      const word = input.slice(start, i);

      // Look ahead past whitespace to see if this is an object key followed by ':'
      let look = i;
      while (look < len && /\s/.test(input[look])) look++;
      const prev = lastSignificantChar();
      if (input[look] === ':' && (prev === '{' || prev === ',' || prev === '')) {
        fixes.add('unquoted-keys');
        out.push(`"${word}"`);
        continue;
      }

      if (word === 'True') {
        fixes.add('python-literals');
        out.push('true');
        continue;
      }
      if (word === 'False') {
        fixes.add('python-literals');
        out.push('false');
        continue;
      }
      if (word === 'None' || word === 'undefined') {
        fixes.add('python-literals');
        out.push('null');
        continue;
      }

      out.push(word);
      continue;
    }

    out.push(ch);
    i++;
  }

  // Pass 2: remove trailing commas before } or ] (outside strings)
  const firstPass = out.join('');
  const secondPass: string[] = [];
  let j = 0;
  while (j < firstPass.length) {
    const ch = firstPass[j];
    if (ch === '"') {
      let str = '"';
      j++;
      while (j < firstPass.length) {
        const c = firstPass[j];
        if (c === '\\' && j + 1 < firstPass.length) {
          str += c + firstPass[j + 1];
          j += 2;
          continue;
        }
        str += c;
        j++;
        if (c === '"') break;
      }
      secondPass.push(str);
      continue;
    }

    if (ch === ',') {
      let k = j + 1;
      while (k < firstPass.length && /\s/.test(firstPass[k])) k++;
      if (firstPass[k] === '}' || firstPass[k] === ']') {
        fixes.add('trailing-commas');
        j++;
        continue;
      }
    }

    secondPass.push(ch);
    j++;
  }

  const candidate = secondPass.join('');
  try {
    const parsed = JSON.parse(candidate);
    return {
      repaired: JSON.stringify(parsed, null, indent),
      changed: true,
      fixes: Array.from(fixes),
      error: null,
    };
  } catch (err) {
    return {
      repaired: input,
      changed: false,
      fixes: Array.from(fixes),
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

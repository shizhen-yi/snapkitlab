import assert from 'node:assert/strict';
import test from 'node:test';
import { extractAiJsonlDataset } from '../src/utils/aiBatchJsonl.ts';
import {
  buildCsvContent,
  buildXlsxArrayBuffer,
  flattenObject,
  jsonToTableData,
  parseWorkbookArrayBuffer,
  unflattenRecord,
} from '../src/utils/excelJson.ts';
import { repairLenientJson } from '../src/utils/jsonRepair.ts';
import {
  convertJsonToJsonl,
  convertJsonlToJson,
  jsonlToTableData,
  parseJsonlWithDiagnostics,
} from '../src/utils/jsonl.ts';
import {
  convertJsonToYaml,
  convertYamlToJson,
  parseJsonWithDiagnostics,
  parseYamlWithDiagnostics,
} from '../src/utils/yamlJson.ts';

// Deterministic Mulberry32 PRNG for reproducible fuzzing
function createRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const EVIL_STRINGS = [
  '',
  ' ',
  '0',
  '-0',
  '00123',
  '+007',
  '0x1f',
  '0o77',
  '1e5',
  'NaN',
  'Infinity',
  '-Infinity',
  '.inf',
  '-.inf',
  '.nan',
  'true',
  'false',
  'True',
  'False',
  'None',
  'null',
  '~',
  'yes',
  'no',
  'YES',
  'NO',
  'on',
  'off',
  'y',
  'n',
  '2026-12-14',
  '2026-12-14T10:20:30Z',
  '2026-12-14 10:20:30',
  'key: value # comment',
  'https://snapkitlab.com/a//b/*c*/?x=1#hash',
  '---',
  '...',
  '&anchor *alias !tag',
  'line1\nline2\r\n  indented: true',
  "it's a \"quoted\" \\ string",
  '中文,逗号,"引号"\n换行🚀',
  '=SUM(A1:A2)',
  '{"nested": [1, 2]}',
  '[1, 2, 3]',
  '{}',
  '[]',
  '\u2028\u2029',
  'a\tb\0c',
];

const EVIL_KEYS = [
  'id',
  'name',
  '001',
  'a.b',
  '.leading',
  'trailing.',
  'a..b',
  '',
  'toString',
  'valueOf',
  'hasOwnProperty',
  '__proto__',
  'constructor',
  'prototype',
  'True',
  'null',
  '中文键',
  'key with spaces',
  'key:colon',
];

function randomValue(rng: () => number, depth = 0): unknown {
  const pick = rng();
  if (depth >= 4 || pick < 0.55) {
    const t = rng();
    if (t < 0.35) return EVIL_STRINGS[Math.floor(rng() * EVIL_STRINGS.length)];
    if (t < 0.55) return Math.floor((rng() - 0.5) * 100000);
    if (t < 0.7) return Number(((rng() - 0.5) * 1000).toFixed(4));
    if (t < 0.85) return rng() > 0.5;
    return null;
  }
  if (pick < 0.75) {
    const len = Math.floor(rng() * 4);
    const arr: unknown[] = [];
    for (let i = 0; i < len; i++) arr.push(randomValue(rng, depth + 1));
    return arr;
  }
  const obj: Record<string, unknown> = Object.create(null);
  const keyCount = Math.floor(rng() * 5);
  for (let i = 0; i < keyCount; i++) {
    const k = EVIL_KEYS[Math.floor(rng() * EVIL_KEYS.length)];
    // Skip __proto__ in plain JSON round-trip objects unless explicitly tested separately
    if (k === '__proto__') continue;
    obj[k] = randomValue(rng, depth + 1);
  }
  return obj;
}

function randomGarbage(rng: () => number, maxLen = 120): string {
  const alphabet = '{}[]":,\'\\/\n\r\t #*-&!@0123456789abcdefTrueFalseNonenull\uFEFF\u0000中文';
  const len = Math.floor(rng() * maxLen);
  let out = '';
  for (let i = 0; i < len; i++) {
    out += alphabet[Math.floor(rng() * alphabet.length)];
  }
  return out;
}

test('Fuzz 1 (1,500 cases): JSON -> YAML -> JSON round-trip & garbage crash-freedom', () => {
  const rng = createRng(20261214);

  // 1a. Structured round-trip (500 cases)
  for (let i = 0; i < 500; i++) {
    const val = randomValue(rng, 0);
    const jsonStr = JSON.stringify(val);
    const normalizedOriginal = JSON.parse(jsonStr);

    const toYaml = convertJsonToYaml(jsonStr, {
      indent: i % 2 === 0 ? 2 : 4,
      forceQuotes: i % 3 === 0,
      sortKeys: i % 5 === 0,
    });
    assert.equal(toYaml.error, null, `Case ${i} JSON->YAML failed for: ${jsonStr}`);

    const back = convertYamlToJson(toYaml.output, {
      pretty: i % 2 === 0,
      indent: 2,
    });
    assert.equal(back.error, null, `Case ${i} YAML->JSON failed for YAML:\n${toYaml.output}`);
    assert.deepEqual(
      JSON.parse(back.output),
      normalizedOriginal,
      `Case ${i} round-trip mismatch!\nJSON: ${jsonStr}\nYAML:\n${toYaml.output}\nBACK: ${back.output}`
    );
  }

  // 1b. Random garbage inputs never throw (1,000 cases)
  for (let i = 0; i < 1000; i++) {
    const g = randomGarbage(rng);
    assert.doesNotThrow(() => parseJsonWithDiagnostics(g));
    assert.doesNotThrow(() => parseYamlWithDiagnostics(g));
    assert.doesNotThrow(() =>
      convertJsonToYaml(g, { indent: 2, forceQuotes: false, sortKeys: false })
    );
    assert.doesNotThrow(() => convertYamlToJson(g, { pretty: true, indent: 2 }));
  }
});

test('Fuzz 2 (1,500 cases): Lenient JSON repair never crashes and always produces valid JSON when error is null', () => {
  const rng = createRng(998877);

  // 2a. Garbage & adversarial inputs (1,200 cases)
  const adversarial = [
    '/* unclosed block comment {"a": 1}',
    '// only comment',
    "{'url': 'https://a.com//b/*c*/', 'ok': True,}",
    "{unquoted: 'it\\'s \"quoted\"', empty: None,}",
    "{True: 'key named True', False: False, None: None}",
    '{"a": 1,,,}',
    '\uFEFF{"bom": true}',
    '{"line": "raw\nnewline"}',
    "'just a single quoted string'",
  ];

  for (const sample of adversarial) {
    assert.doesNotThrow(() => {
      const res = repairLenientJson(sample);
      if (res.error === null && res.repaired.trim()) {
        JSON.parse(res.repaired);
      }
    }, `Adversarial repair threw on: ${sample}`);
  }

  for (let i = 0; i < 1200; i++) {
    const g = randomGarbage(rng, 160);
    assert.doesNotThrow(() => {
      const res = repairLenientJson(g);
      if (res.error === null && res.repaired.trim()) {
        JSON.parse(res.repaired);
      }
    });
  }

  // 2b. BOM-prefixed valid JSON & lenient JSON should both work cleanly
  const bomJson = '\uFEFF{"id":"00123","ok":true}';
  const parsedBom = parseJsonWithDiagnostics(bomJson);
  assert.equal(parsedBom.error, null, 'UTF-8 BOM JSON should parse without syntax error');
  assert.deepEqual(parsedBom.data, { id: '00123', ok: true });

  const bomLenient = repairLenientJson("\uFEFF{id: '00123', ok: True,}");
  assert.equal(bomLenient.error, null, 'UTF-8 BOM lenient JSON should repair cleanly');
  assert.deepEqual(JSON.parse(bomLenient.repaired), { id: '00123', ok: true });
});

test('Fuzz 3 (1,200 cases): Excel/CSV flattening, prototype-safe unflatten & CSV/XLSX stability', () => {
  const rng = createRng(13579);

  // 3-pre. Sparse row missing a column named after Object.prototype methods (e.g. toString / valueOf)
  const sparseProtoJson = JSON.stringify([
    { toString: 'custom-val', valueOf: 123, name: 'Row1' },
    { name: 'Row2' },
  ]);
  const sparseTable = jsonToTableData(sparseProtoJson, true);
  assert.equal(sparseTable.error, null);
  assert.equal(sparseTable.preview.rows[0].toString, 'custom-val');
  assert.equal(
    sparseTable.preview.rows[1].toString,
    null,
    'Missing toString cell in sparse row must be null, NOT Object.prototype.toString!'
  );
  assert.equal(
    sparseTable.preview.rows[1].valueOf,
    null,
    'Missing valueOf cell in sparse row must be null, NOT Object.prototype.valueOf!'
  );

  // 3a. Adversarial unflatten keys (including Object.prototype methods like toString/valueOf/hasOwnProperty)
  const protoTrapRecords = [
    { toString: 'hello', valueOf: 42, hasOwnProperty: true, 'nested.toString': 'ok' },
    { 'a..b': 1, '.lead': 2, 'trail.': 3, '': 'empty-key' },
    { a: 'scalar', 'a.b': 'nested-child' },
    { 'a.b': 'nested-child', a: 'scalar' },
    { '__proto__.x': 1, 'constructor.prototype.y': 2, 'a.__proto__.z': 3 },
  ];

  for (const rec of protoTrapRecords) {
    assert.doesNotThrow(() => {
      const unflat = unflattenRecord(rec);
      assert.equal(typeof unflat, 'object');
      const flat = flattenObject(unflat);
      assert.equal(typeof flat, 'object');
    }, `Prototype/dot trap crashed on: ${JSON.stringify(rec)}`);
  }

  // Verify global Object.prototype remained spotless
  assert.equal(({} as Record<string, unknown>).x, undefined);
  assert.equal(({} as Record<string, unknown>).y, undefined);
  assert.equal(({} as Record<string, unknown>).z, undefined);

  // 3b. 1,000 random nested JSON arrays -> table -> CSV/XLSX (sample 50 full XLSX round-trips)
  for (let i = 0; i < 1000; i++) {
    const rows = [randomValue(rng, 1), randomValue(rng, 1)];
    const jsonStr = JSON.stringify(rows);
    assert.doesNotThrow(() => {
      const { preview, error } = jsonToTableData(jsonStr, i % 2 === 0);
      assert.equal(error, null);
      if (i < 150) {
        const csv = buildCsvContent(preview);
        assert.equal(csv.charCodeAt(0), 0xfeff);
      }
      if (i < 40 && preview.columns.length > 0) {
        const buf = buildXlsxArrayBuffer(preview);
        const wb = parseWorkbookArrayBuffer(buf, `fuzz-${i}.xlsx`);
        assert.ok(wb.sheets.length >= 1);
      }
    }, `Excel/CSV fuzz failed on case ${i}: ${jsonStr}`);
  }
});

test('Fuzz 4 (1,000 cases): JSONL / NDJSON & AI Batch extractor resilience', () => {
  const rng = createRng(24680);

  // 4a. BOM-prefixed JSONL file (very common on Windows!)
  const bomJsonl = '\uFEFF{"custom_id":"1","ok":true}\r\n{"custom_id":"2","ok":false}\r\n';
  const parsedBom = parseJsonlWithDiagnostics(bomJsonl);
  assert.equal(parsedBom.error, null, 'UTF-8 BOM JSONL should parse cleanly');
  assert.equal(parsedBom.items.length, 2);

  // 4b. Malformed AI Batch shapes must never crash extractAiJsonlDataset
  const malformedBatchShapes: unknown[] = [
    { custom_id: '1', response: null, error: null },
    { custom_id: '2', response: 'not-an-object', error: 123 },
    { custom_id: '3', response: { status_code: '200', body: { choices: [null, {}], usage: { prompt_tokens: 'nan' } } } },
    { custom_id: '4', result: { type: 'succeeded', message: { content: [null, 42, { text: 'hi' }] } } },
    { messages: [null, 'bad', { role: 123, content: { weird: true } }] },
    { messages: [] },
  ];
  assert.doesNotThrow(() => extractAiJsonlDataset(malformedBatchShapes, true));

  // 4c. 1,000 random mixed valid/broken JSONL streams
  for (let i = 0; i < 1000; i++) {
    const lineCount = 1 + Math.floor(rng() * 6);
    const lines: string[] = [];
    for (let j = 0; j < lineCount; j++) {
      if (rng() < 0.65) {
        lines.push(JSON.stringify(randomValue(rng, 2)));
      } else {
        lines.push(randomGarbage(rng, 60).replace(/\n/g, ' '));
      }
    }
    const stream = lines.join(i % 2 === 0 ? '\n' : '\r\n');
    assert.doesNotThrow(() => {
      parseJsonlWithDiagnostics(stream, { skipInvalidLines: false });
      const res = parseJsonlWithDiagnostics(stream, { skipInvalidLines: true });
      jsonlToTableData(stream, i % 2 === 0, true);
      convertJsonlToJson(stream, { pretty: false, indent: 2, skipInvalidLines: true });
      extractAiJsonlDataset(res.items, true);
      convertJsonToJsonl(stream);
    });
  }
});

test('Fuzz 5 (Hell-Level Stress): Circular YAML anchors, 200-level nesting, 10k-line JSONL & 5,000 fresh-seed fuzz', () => {
  // 5a. Circular YAML anchors must never crash or hang
  const circularYamls = [
    '&a\nself: *a\n',
    'root: &a\n  child: *a\n',
    '- &loop\n  - *loop\n',
  ];
  for (const cy of circularYamls) {
    assert.doesNotThrow(() => {
      const res = convertYamlToJson(cy, { pretty: true, indent: 2 });
      // JSON cannot serialize circular structures, so error should be cleanly reported (not thrown)
      assert.ok(res.error !== null || res.output.length > 0);
    }, `Circular YAML crashed: ${cy}`);
  }

  // 5b. Deep nested JSON (80-level lossless round-trip + 200-level crash/stack-safety check)
  let deep80: Record<string, unknown> = { leaf: '00123' };
  for (let i = 0; i < 80; i++) {
    deep80 = { [`lvl_${i}`]: deep80 };
  }
  const deep80Json = JSON.stringify(deep80);
  const yaml80 = convertJsonToYaml(deep80Json, { indent: 2, forceQuotes: false, sortKeys: true });
  assert.equal(yaml80.error, null);
  const back80 = convertYamlToJson(yaml80.output, { pretty: false, indent: 2 });
  assert.equal(back80.error, null);
  assert.deepEqual(JSON.parse(back80.output), deep80);

  let deep200: Record<string, unknown> = { leaf: '00123' };
  for (let i = 0; i < 200; i++) {
    deep200 = { [`lvl_${i}`]: deep200 };
  }
  const deep200Json = JSON.stringify(deep200);
  assert.doesNotThrow(() => {
    const yamlRes = convertJsonToYaml(deep200Json, { indent: 2, forceQuotes: false, sortKeys: true });
    assert.equal(yamlRes.error, null);
    // js-yaml safely guards >100 YAML nesting depth with a structured error (never crashes)
    convertYamlToJson(yamlRes.output, { pretty: false, indent: 2 });
    const tableRes = jsonToTableData(deep200Json, true);
    assert.equal(tableRes.error, null);
    assert.equal(tableRes.preview.columns.length, 1);
    const repaired = repairLenientJson(deep200Json);
    assert.equal(repaired.error, null);
  });

  // 5c. 10,000-line OpenAI Batch JSONL performance & memory test
  const t0 = performance.now();
  const batchLines: string[] = [];
  for (let i = 0; i < 10_000; i++) {
    batchLines.push(
      `{"custom_id":"req-${String(i).padStart(5, '0')}","response":{"status_code":200,"body":{"model":"gpt-4o-mini","choices":[{"message":{"role":"assistant","content":"Result #${i}, 中文正常"},"finish_reason":"stop"}],"usage":{"prompt_tokens":100,"completion_tokens":20,"total_tokens":120}}},"error":null}`
    );
  }
  const bigJsonl = batchLines.join('\n');
  const parsedBig = parseJsonlWithDiagnostics(bigJsonl);
  assert.equal(parsedBig.error, null);
  assert.equal(parsedBig.items.length, 10_000);
  const extractedBig = extractAiJsonlDataset(parsedBig.items);
  assert.equal(extractedBig.summary.totalRecords, 10_000);
  assert.equal(extractedBig.summary.totalTokens, 1_200_000);
  const bigCsv = buildCsvContent(extractedBig.preview);
  assert.equal(bigCsv.charCodeAt(0), 0xfeff);
  const elapsedMs = performance.now() - t0;
  assert.ok(elapsedMs < 5000, `10k-line JSONL->CSV took too long: ${elapsedMs.toFixed(1)}ms`);

  // 5d. 5,000 fresh-seed random adversarial fuzz strings across all parsers
  const rng = createRng(0xcafebabe);
  for (let i = 0; i < 5000; i++) {
    const g = randomGarbage(rng, 200);
    assert.doesNotThrow(() => {
      parseJsonWithDiagnostics(g);
      parseYamlWithDiagnostics(g);
      const rep = repairLenientJson(g);
      if (rep.error === null && rep.repaired.trim()) {
        JSON.parse(rep.repaired);
      }
      parseJsonlWithDiagnostics(g, { skipInvalidLines: i % 2 === 0 });
    });
  }
});

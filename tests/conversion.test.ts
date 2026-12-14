import assert from 'node:assert/strict';
import test from 'node:test';
import * as XLSX from 'xlsx';
import {
  buildCsvContent,
  buildXlsxArrayBuffer,
  flattenObject,
  jsonToTableData,
  parseWorkbookArrayBuffer,
  unflattenRecord,
  workbookToJsonString,
} from '../src/utils/excelJson.ts';
import {
  convertJsonToYaml,
  convertYamlToJson,
  formatJsonString,
  minifyJsonString,
  parseJsonWithDiagnostics,
  parseYamlWithDiagnostics,
} from '../src/utils/yamlJson.ts';

test('1. JSON -> YAML -> JSON type fidelity & special strings round-trip', () => {
  const payload = {
    leadingZeroStr: '00123',
    allZerosStr: '0000',
    signedZeroStr: '+007',
    hexLikeStr: '0x10',
    sciLikeStr: '1e5',
    boolStrings: ['true', 'false', 'null', '~', 'yes', 'no', 'on', 'off', ''],
    realBoolTrue: true,
    realBoolFalse: false,
    realNull: null,
    zeroNum: 0,
    negativeNum: -42,
    floatNum: 3.14159,
    emptyArray: [],
    emptyObject: {},
    colonUrl: 'http://localhost:8080/api/v1?x=1#anchor',
    colonHashText: 'key: value # not a yaml comment',
    multilineText: 'first line\nsecond line: with colon\n  indented # hash',
    quotesText: 'double "quote" and single \'quote\'',
    nested: {
      list: [
        { id: '009', active: true, tags: [] },
        { id: '010', active: false, meta: null },
      ],
    },
  };

  const sourceJson = JSON.stringify(payload, null, 2);

  for (const indent of [2, 4] as const) {
    for (const forceQuotes of [false, true]) {
      const toYaml = convertJsonToYaml(sourceJson, {
        indent,
        forceQuotes,
        sortKeys: false,
      });
      assert.equal(toYaml.error, null, `YAML conversion failed (indent=${indent}, forceQuotes=${forceQuotes})`);
      assert.ok(toYaml.output.length > 0);

      const backToJsonPretty = convertYamlToJson(toYaml.output, {
        pretty: true,
        indent,
      });
      assert.equal(backToJsonPretty.error, null);
      assert.deepEqual(JSON.parse(backToJsonPretty.output), payload);

      const backToJsonMinified = convertYamlToJson(toYaml.output, {
        pretty: false,
        indent,
      });
      assert.equal(backToJsonMinified.error, null);
      assert.ok(!backToJsonMinified.output.includes('\n'));
      assert.deepEqual(JSON.parse(backToJsonMinified.output), payload);
    }
  }
});

test('1b. JSON -> YAML sortKeys sorts nested object keys alphabetically', () => {
  const input = JSON.stringify({
    z: 1,
    a: { d: 4, b: 2 },
    m: [{ y: 2, x: 1 }],
  });

  const res = convertJsonToYaml(input, {
    indent: 2,
    forceQuotes: false,
    sortKeys: true,
  });
  assert.equal(res.error, null);

  const back = convertYamlToJson(res.output, { pretty: true, indent: 2 });
  assert.equal(back.error, null);
  const parsed = JSON.parse(back.output) as Record<string, unknown>;
  assert.deepEqual(Object.keys(parsed), ['a', 'm', 'z']);
  assert.deepEqual(Object.keys(parsed.a as Record<string, unknown>), ['b', 'd']);
  assert.deepEqual(Object.keys((parsed.m as Record<string, unknown>[])[0]), ['x', 'y']);
});

test('2. Nested JSON flattening & Excel (.xlsx) -> JSON unflatten round-trip', () => {
  const records = [
    {
      id: '00123',
      name: 'Alice',
      active: true,
      score: 99.5,
      user: {
        address: {
          city: 'Tokyo',
          zip: '100-0001',
        },
      },
      orders: [
        { sku: 'SKU-1', qty: 2 },
        { sku: 'SKU-2', qty: 1 },
      ],
      note: '[Note] Keep plain text intact',
    },
    {
      id: '00456',
      name: 'Bob',
      active: false,
      score: 84,
      user: {
        address: {
          city: 'Berlin',
        },
        role: 'admin',
      },
      orders: [],
      emptyMeta: {},
      note: null,
    },
  ];

  // Mode A: Flatten nested objects
  const flattened = jsonToTableData(JSON.stringify(records), true);
  assert.equal(flattened.error, null);
  assert.equal(flattened.preview.rawRowCount, 2);
  assert.ok(flattened.preview.columns.includes('user.address.city'));
  assert.ok(flattened.preview.columns.includes('user.address.zip'));
  assert.ok(flattened.preview.columns.includes('user.role'));
  assert.equal(flattened.preview.rows[0]['user.address.city'], 'Tokyo');
  assert.equal(flattened.preview.rows[1]['user.address.zip'], null);
  assert.equal(flattened.preview.rows[1]['emptyMeta'], '{}');

  // Export to .xlsx buffer and parse back
  const xlsxBuffer = buildXlsxArrayBuffer(flattened.preview);
  const parsedWorkbook = parseWorkbookArrayBuffer(xlsxBuffer, 'nested.xlsx');
  assert.equal(parsedWorkbook.sheets.length, 1);

  const restoredJson = workbookToJsonString(parsedWorkbook, 'Sheet1', {
    pretty: true,
    indent: 2,
    unflatten: true,
  });
  const restored = JSON.parse(restoredJson) as Array<Record<string, unknown>>;
  assert.equal(restored.length, 2);
  assert.equal(restored[0].id, '00123');
  assert.equal(restored[0].active, true);
  assert.equal(restored[0].score, 99.5);
  assert.deepEqual(restored[0].user, {
    address: { city: 'Tokyo', zip: '100-0001' },
    role: null,
  });
  assert.deepEqual(restored[0].orders, records[0].orders);
  assert.equal(restored[0].note, '[Note] Keep plain text intact');
  assert.equal(restored[1].id, '00456');
  assert.deepEqual(restored[1].orders, []);
  assert.deepEqual(restored[1].emptyMeta, {});
  assert.deepEqual(restored[1].user, {
    address: { city: 'Berlin', zip: null },
    role: 'admin',
  });

  // Mode B: Keep JSON strings (no flattening)
  const unflattenedTable = jsonToTableData(JSON.stringify(records), false);
  assert.equal(unflattenedTable.error, null);
  assert.ok(unflattenedTable.preview.columns.includes('user'));
  assert.ok(!unflattenedTable.preview.columns.includes('user.address.city'));
  assert.deepEqual(
    JSON.parse(unflattenedTable.preview.rows[0].user as string),
    records[0].user
  );
});

test('2b. Multi-sheet Excel workbook parsing & prototype-pollution guard', () => {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet([{ 'a.b': 1, name: 'Row1' }]),
    'Users'
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet([{ orderId: 'ORD-1', total: 42 }]),
    'Orders'
  );
  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;

  const parsed = parseWorkbookArrayBuffer(buf, 'multi.xlsx');
  assert.equal(parsed.sheets.length, 2);

  const allSheetsJson = JSON.parse(
    workbookToJsonString(parsed, '__ALL__', {
      pretty: false,
      indent: 2,
      unflatten: true,
    })
  ) as Record<string, unknown[]>;

  assert.deepEqual(Object.keys(allSheetsJson), ['Users', 'Orders']);
  assert.deepEqual(allSheetsJson.Users, [{ a: { b: 1 }, name: 'Row1' }]);
  assert.deepEqual(allSheetsJson.Orders, [{ orderId: 'ORD-1', total: 42 }]);

  // Prototype pollution guard in unflattenRecord
  const safeObj = unflattenRecord({
    '__proto__.polluted': 'yes',
    'constructor.prototype.hacked': true,
    'normal.key': 'ok',
  });
  assert.equal(({} as Record<string, unknown>).polluted, undefined);
  assert.equal(({} as Record<string, unknown>).hacked, undefined);
  assert.deepEqual(safeObj, { normal: { key: 'ok' } });

  // flattenObject handles empty nested object cleanly
  assert.deepEqual(flattenObject({ a: {}, b: { c: 2 } }), { a: '{}', 'b.c': 2 });
});

test('3. Chinese encoding & UTF-8 BOM in CSV export', () => {
  const chineseRows = [
    {
      工号: '00886',
      姓名: '林知远',
      部门: { 名称: '基础架构组', 城市: '上海' },
      备注: '包含,逗号与"双引号"的文本',
    },
    {
      工号: '00887',
      姓名: '陈思琪',
      部门: { 名称: '设计系统', 城市: '杭州' },
      备注: '正常文本',
    },
  ];

  const { preview, error } = jsonToTableData(JSON.stringify(chineseRows), true);
  assert.equal(error, null);

  const csvString = buildCsvContent(preview);
  assert.equal(csvString.charCodeAt(0), 0xfeff, 'CSV must start with UTF-8 BOM');

  const utf8Bytes = Buffer.from(csvString, 'utf8');
  assert.deepEqual([...utf8Bytes.subarray(0, 3)], [0xef, 0xbb, 0xbf]);

  // Verify CSV parses back cleanly without garbled Chinese characters
  const parsedCsvWb = parseWorkbookArrayBuffer(utf8Bytes, 'chinese.csv');
  assert.equal(parsedCsvWb.sheets.length, 1);
  assert.equal(parsedCsvWb.sheets[0].rows[0]['姓名'], '林知远');
  assert.equal(parsedCsvWb.sheets[0].rows[0]['部门.城市'], '上海');
  assert.equal(parsedCsvWb.sheets[0].rows[0]['备注'], '包含,逗号与"双引号"的文本');
  assert.equal(parsedCsvWb.sheets[0].rows[1]['姓名'], '陈思琪');

  const csvRestored = JSON.parse(
    workbookToJsonString(parsedCsvWb, parsedCsvWb.sheets[0].name, {
      pretty: true,
      indent: 2,
      unflatten: true,
    })
  ) as Array<Record<string, unknown>>;
  assert.deepEqual(csvRestored[0]['部门'], { 名称: '基础架构组', 城市: '上海' });
  assert.deepEqual(csvRestored[1]['部门'], { 名称: '设计系统', 城市: '杭州' });
});

test('4. Malformed JSON & YAML inputs are safely caught with line diagnostics', () => {
  const badJsons = [
    '{\n  "a": 1,\n}',
    '{\n  "name": "unclosed\n}',
    '{\n  "x": undefined\n}',
    '[1, 2, ',
  ];

  for (const bad of badJsons) {
    assert.doesNotThrow(() => parseJsonWithDiagnostics(bad));
    assert.doesNotThrow(() => convertJsonToYaml(bad, { indent: 2, forceQuotes: false, sortKeys: false }));
    assert.doesNotThrow(() => formatJsonString(bad, 2));
    assert.doesNotThrow(() => minifyJsonString(bad));
    assert.doesNotThrow(() => jsonToTableData(bad, true));

    const diag = parseJsonWithDiagnostics(bad);
    assert.ok(diag.error !== null);
    assert.ok(diag.error.message.length > 0);
    assert.ok(diag.error.line !== null && diag.error.line >= 1);
  }

  // Empty/whitespace JSON returns no error and empty output
  assert.deepEqual(parseJsonWithDiagnostics('   \n '), { data: undefined, error: null });
  assert.deepEqual(convertJsonToYaml('   ', { indent: 2, forceQuotes: false, sortKeys: false }), {
    output: '',
    error: null,
  });

  const badYamls = [
    'a:\n\tb: 1',
    'items: [1, 2',
    "name: 'unclosed",
    'ref: *missing_anchor',
    'key:\n  nested: : invalid',
  ];

  for (const bad of badYamls) {
    assert.doesNotThrow(() => parseYamlWithDiagnostics(bad));
    assert.doesNotThrow(() => convertYamlToJson(bad, { pretty: true, indent: 2 }));

    const diag = parseYamlWithDiagnostics(bad);
    assert.ok(diag.error !== null, `Expected YAML error for: ${bad}`);
    assert.ok(diag.error.message.length > 0);
    assert.ok(diag.error.line !== null && diag.error.line >= 1);
  }

  // Multi-document YAML falls back to array cleanly
  const multiDoc = convertYamlToJson('---\na: 1\n---\nb: 2\n', {
    pretty: false,
    indent: 2,
  });
  assert.equal(multiDoc.error, null);
  assert.deepEqual(JSON.parse(multiDoc.output), [{ a: 1 }, { b: 2 }]);
});

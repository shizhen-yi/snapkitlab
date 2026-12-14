import assert from 'node:assert/strict';
import test from 'node:test';
import * as XLSX from 'xlsx';
import {
  parseWorkbookArrayBuffer,
  workbookToJsonString,
} from '../src/utils/excelJson.ts';

function buildWpsWorkbookBuffer(): ArrayBuffer {
  // Simulate a typical messy WPS .xlsx sheet:
  // - Row 0 (A1:C1): Merged title banner "2026年研发排班表"
  // - Row 1: Actual headers ["部门", "姓名", "城市"], plus a styled phantom empty cell at D2
  // - Row 2-3: Vertical merged cell in 部门 ("基础架构组")
  // - Row 4: Completely blank ghost row (with whitespace)
  // - Row 5-6: Vertical merged cell in 部门 ("AI平台组")
  // - Row 7-9: Trailing ghost blank rows (styled empty cells in WPS)
  const aoa: unknown[][] = [
    ['2026年研发排班表', null, null],
    ['部门', '姓名', '城市', ''],
    ['基础架构组', '林知远', '上海', null],
    [null, '周明轩', '北京', null],
    ['   ', null, '', null],
    ['AI平台组', '陈思琪', '杭州', null],
    [null, 'Alex', 'Singapore', null],
    [null, null, null, null],
    ['', '  ', null, null],
  ];

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 2 } }, // Top merged title banner A1:C1
    { s: { r: 2, c: 0 }, e: { r: 3, c: 0 } }, // Vertical merge: 基础架构组
    { s: { r: 5, c: 0 }, e: { r: 6, c: 0 } }, // Vertical merge: AI平台组
  ];
  // Add a phantom styled blank cell on D3 to trigger SheetJS __EMPTY column
  ws['D3'] = { t: 's', v: '' };

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'WPS导出');
  return XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
}

test('WPS Excel compatibility: handles merged title banner, vertical merges, blank rows & phantom __EMPTY cols', () => {
  const buf = buildWpsWorkbookBuffer();
  const parsed = parseWorkbookArrayBuffer(buf, 'wps-export.xlsx');

  assert.equal(parsed.sheets.length, 1);
  const sheet = parsed.sheets[0];

  // Should cleanly skip the merged title banner & strip phantom __EMPTY columns
  assert.deepEqual(sheet.columns, ['部门', '姓名', '城市']);

  // Should strip all middle and trailing ghost blank rows (only 4 real data rows remain)
  assert.equal(sheet.rows.length, 4);

  // Should propagate vertical merged cell values instead of leaving nulls
  assert.deepEqual(sheet.rows, [
    { 部门: '基础架构组', 姓名: '林知远', 城市: '上海' },
    { 部门: '基础架构组', 姓名: '周明轩', 城市: '北京' },
    { 部门: 'AI平台组', 姓名: '陈思琪', 城市: '杭州' },
    { 部门: 'AI平台组', 姓名: 'Alex', 城市: 'Singapore' },
  ]);

  const jsonOut = JSON.parse(
    workbookToJsonString(parsed, 'WPS导出', {
      pretty: true,
      indent: 2,
      unflatten: false,
    })
  ) as Array<Record<string, unknown>>;
  assert.equal(jsonOut.length, 4);
  assert.equal(jsonOut[1]['部门'], '基础架构组');
  assert.equal(jsonOut[3]['部门'], 'AI平台组');
});

test('WPS Excel compatibility: normal sheet without banner still preserves vertical merges and drops blank rows', () => {
  const aoa: unknown[][] = [
    ['group', 'member', 'score'],
    ['Core', 'Alice', 95],
    [null, 'Bob', 88],
    [null, null, null],
    ['Infra', 'Carol', 91],
  ];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!merges'] = [{ s: { r: 1, c: 0 }, e: { r: 2, c: 0 } }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Team');
  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;

  const parsed = parseWorkbookArrayBuffer(buf, 'team.xlsx');
  assert.equal(parsed.sheets[0].rows.length, 3);
  assert.equal(parsed.sheets[0].rows[1].group, 'Core');
  assert.equal(parsed.sheets[0].rows[2].group, 'Infra');
});

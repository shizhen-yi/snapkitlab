import assert from 'node:assert/strict';
import test from 'node:test';
import { repairLenientJson } from '../src/utils/jsonRepair.ts';

test('1. Repairs comments, trailing commas, single quotes, unquoted keys, and Python literals', () => {
  const messy = `{
    // API config comment
    service: 'snapkitlab-gateway',
    /* block comment */
    url: "https://snapkitlab.com/api/v1?keep=//not-a-comment",
    enabled: True,
    debug: False,
    fallback: None,
    note: "Contains 'single quotes' and True inside string",
    tags: ['json', 'yaml',],
  }`;

  const result = repairLenientJson(messy, 2);
  assert.equal(result.error, null);
  assert.equal(result.changed, true);

  const parsed = JSON.parse(result.repaired) as Record<string, unknown>;
  assert.equal(parsed.service, 'snapkitlab-gateway');
  assert.equal(parsed.url, 'https://snapkitlab.com/api/v1?keep=//not-a-comment');
  assert.equal(parsed.enabled, true);
  assert.equal(parsed.debug, false);
  assert.equal(parsed.fallback, null);
  assert.equal(parsed.note, "Contains 'single quotes' and True inside string");
  assert.deepEqual(parsed.tags, ['json', 'yaml']);
});

test('2. Leaves already-valid JSON untouched', () => {
  const valid = '{"id":"00123","ok":true}';
  const result = repairLenientJson(valid);
  assert.equal(result.error, null);
  assert.equal(result.changed, false);
  assert.equal(result.repaired, valid);
});

test('3. Returns error cleanly for genuinely unrepairable input', () => {
  const broken = '{"a": [1, 2';
  const result = repairLenientJson(broken);
  assert.equal(result.changed, false);
  assert.ok(result.error !== null);
});

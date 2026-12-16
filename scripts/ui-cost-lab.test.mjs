import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { TITLE_SIZE, titleFor, VARIANTS } from '../addons/ui-cost-lab/bp/scripts/variants.js';

const ui = JSON.parse(fs.readFileSync(new URL('../addons/ui-cost-lab/rp/ui/ucost.json', import.meta.url)));
const bytes = (code) => Buffer.from(titleFor(code));

test('every variant receives a title of the same size', () => {
  for (const code of Object.values(VARIANTS)) assert.equal(bytes(code).length, TITLE_SIZE);
});

test('near and deep slices hold the same text', () => {
  for (const code of Object.values(VARIANTS)) {
    assert.equal(bytes(code).subarray(8, 12).toString(), 'Row ');
    assert.equal(bytes(code).subarray(4000, 4004).toString(), 'Row ');
  }
});

test('each title opens its own screen', () => {
  for (const [name, code] of Object.entries(VARIANTS)) {
    assert.deepEqual(ui.router.property_bag['#k' + bytes(code).subarray(0, 8).toString()], [name]);
    assert.ok(ui[`screen_${name}`]);
  }
});

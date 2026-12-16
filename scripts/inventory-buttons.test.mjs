import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { decodeInventoryOptions, pressedButton, VANILLA_TABS } from '../addons/inventory-buttons/server/inventory-options.mjs';
import { files, FIRST_CODE, LABELS } from '../addons/inventory-buttons/tools/build.mjs';

const bytes = (hex) => Buffer.from(hex.replaceAll(' ', ''), 'hex');

test('decodes packets captured from client 1.26.71.1', () => {
  assert.deepEqual(decodeInventoryOptions(bytes('cc 01 04 00 02 00')), {
    leftTab: 102, rightTab: 2, filtering: false, layout: 1, craftingLayout: 0,
  });
  assert.equal(decodeInventoryOptions(bytes('d0 8c 01 04 00 02 00')).leftTab, 9000);
});

test('rejects truncated packets', () => {
  assert.throws(() => decodeInventoryOptions(bytes('cc 01 04')), RangeError);
});

test('vanilla tabs never count as a button press', () => {
  for (let leftTab = 0; leftTab <= VANILLA_TABS; leftTab++)
    assert.equal(pressedButton({ leftTab }, FIRST_CODE, LABELS.length), undefined);
});

test('maps each code to its button and ignores codes outside the range', () => {
  assert.equal(pressedButton({ leftTab: FIRST_CODE }, FIRST_CODE, LABELS.length), 0);
  assert.equal(pressedButton({ leftTab: FIRST_CODE + LABELS.length }, FIRST_CODE, LABELS.length), undefined);
});

test('committed resource pack matches the generator', () => {
  for (const [name, value] of Object.entries(files))
    assert.deepEqual(JSON.parse(readFileSync(new URL('../addons/inventory-buttons/rp/ui/' + name, import.meta.url))), value);
});

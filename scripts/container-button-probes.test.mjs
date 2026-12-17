import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { BUTTONS, files, FURNACE_BUTTONS } from '../addons/container-button-probes/tools/build.mjs';

const CONTAINER_ITEM_KINDS = ['slot_disable', 'crafter', 'drop'];

test('committed UI files match the generator', () => {
  for (const [name, value] of Object.entries(files)) {
    const file = new URL('../addons/container-button-probes/rp/ui/' + name, import.meta.url);
    assert.deepEqual(JSON.parse(fs.readFileSync(file)), value);
  }
});

test('screens without container_items get no slot button', () => {
  for (const [, kind] of [...BUTTONS, ...FURNACE_BUTTONS]) assert.ok(!CONTAINER_ITEM_KINDS.includes(kind));
});

test('furnace tab numbers stay within 1 to 5', () => {
  const tabs = FURNACE_BUTTONS.filter(([, kind]) => kind.endsWith('tab'));
  assert.ok(tabs.length > 0);
  for (const [, , number] of tabs) assert.ok(number >= 1 && number <= 5);
});

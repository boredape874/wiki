import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { read, SETTLE_TICKS, signal } from '../addons/block-buttons/bp/scripts/signal.js';
import { decodeStonecutterRecipe, pressedButton } from '../addons/block-buttons/server/stonecutter-recipe.mjs';

const ui = JSON.parse(fs.readFileSync(new URL('../addons/block-buttons/rp/ui/bbtn.json', import.meta.url)));

test('decodes captured stonecutter packets', () => {
  assert.deepEqual(decodeStonecutterRecipe([0x04, 0x00]), { containerId: 4, recipeIndex: 0 });
  assert.deepEqual(decodeStonecutterRecipe([0x04, 0xe0, 0xc5, 0x08]), { containerId: 4, recipeIndex: 70000 });
});

test('rejects truncated and overlong packets', () => {
  assert.throws(() => decodeStonecutterRecipe([0x04]), RangeError);
  assert.throws(() => decodeStonecutterRecipe([0x04, 0xe0]), RangeError);
  assert.throws(() => decodeStonecutterRecipe([4, 0x80, 0x80, 0x80, 0x80, 0x80]), RangeError);
});

test('ignores real recipe choices', () => {
  assert.equal(pressedButton({ recipeIndex: 10 }, 1000, 12), undefined);
  assert.equal(pressedButton({ recipeIndex: 1011 }, 1000, 12), 11);
  assert.equal(pressedButton({ recipeIndex: 1012 }, 1000, 12), undefined);
});

test('crafter button n leaves n slots disabled from any state', () => {
  for (let before = 0; before < 512; before++) {
    ui.crafter.controls[0].bar.controls.forEach((entry, n) => {
      let mask = before;
      for (const control of Object.values(entry)[0].controls) {
        const { button_mappings: [{ to_button_id: id }], property_bag: bag } = Object.values(control)[0];
        if (bag) mask |= 1 << bag['#collection_index'];
        else mask &= ~(1 << Number(id.at(-1)));
      }
      assert.equal(mask, 2 ** (n + 1) - 1);
    });
  }
});

test('reports a level once after it settles', () => {
  const state = signal();
  const seen = [1, 4, 4, 4, 4, 4, 4, 2, 2, 2, 2].map((power, tick) => read(state, power, tick)).filter(Boolean);
  assert.equal(SETTLE_TICKS, 3);
  assert.deepEqual(seen, [4, 2]);
});

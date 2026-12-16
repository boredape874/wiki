import assert from 'node:assert/strict';
import test from 'node:test';
import { covers, frame, mapCenter, mapIdBetween } from '../addons/map-hud/bp/scripts/map-id.js';

const map = { id: '-30064771071', dimension: 'minecraft:overworld', x: 0, z: 128 };

test('accepts a map ID only when nothing else took an entity ID in between', () => {
  assert.equal(mapIdBetween(-30064771072n, -30064771066n), -30064771071n);
  assert.equal(mapIdBetween(-30064771072n, -30064771065n), undefined);
  assert.equal(mapIdBetween(-30064771072n, -30064771071n), undefined);
});

test('finds the 128 block area that holds a coordinate', () => {
  assert.deepEqual([0, 63.9, 64, -64, -64.1, 200].map(mapCenter), [0, 0, 128, 0, -128, 256]);
});

test('covers exactly the blocks of the map in its own dimension', () => {
  assert.equal(covers(map, map.dimension, { x: -64, z: 191.9 }), true);
  assert.equal(covers(map, map.dimension, { x: 64, z: 128 }), false);
  assert.equal(covers(map, 'minecraft:nether', { x: 0, z: 128 }), false);
});

test('keeps the texture key behind two three digit positions', () => {
  assert.equal(frame(map, { x: -64, z: 191.9 }), 'MH:000127map/-30064771071_0');
});

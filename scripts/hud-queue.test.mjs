// Deterministic model of a five-channel HUD. Start after the initial join delay.
// Only replaceable states belong in this queue. Discrete alerts reserve a tick.
import test from 'node:test';
import assert from 'node:assert/strict';

import { simulate as steps } from '../addons/hud-queue/bp/scripts/model.js';

function simulate(...args) {
  const iterator = steps(...args);
  for (let t = 0; t < 400; t++) assert.equal(iterator.next().value.tick, t);
  const result = iterator.next();
  assert.equal(result.done, true);
  return result.value;
}

test('a free tick per channel keeps the original queue current', () => {
  const a = simulate('fifo', 5, 0);
  const b = simulate('latest', 5, 0);
  assert.deepEqual(a, { ...b, policy: 'fifo' });
  assert.equal(a.stale, 0);
  assert.equal(a.sent, 400);
  console.table([a, b]);
});

test('coalescing pending states keeps each channel in rotation under load', () => {
  const rows = [];
  for (const [period, alert] of [[5, 20], [2, 0]]) {
    const fifo = simulate('fifo', period, alert);
    const latest = simulate('latest', period, alert);
    const ring = simulate('ring', period, alert);
    for (const result of [latest, ring]) {
      assert.equal(result.sent, fifo.sent);
      assert.equal(result.stale, 0);
      assert.equal(result.peak, 5);
      assert.ok(result.worstAge < period);
    }
    assert.equal(ring.minPerChannel, ring.sent / 5);
    assert.equal(ring.maxPerChannel, ring.minPerChannel);
    if (alert) assert.ok(latest.minPerChannel < ring.minPerChannel);
    assert.ok(fifo.stale > 0 && fifo.backlog > 0);
    rows.push(fifo, latest, ring);
  }
  console.table(rows);
});

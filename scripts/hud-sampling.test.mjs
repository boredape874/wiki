import test from 'node:test';
import assert from 'node:assert/strict';

// A change increments the authoritative revision. Only final values matter.
import { run as steps } from '../addons/hud-sampling/bp/scripts/model.js';

function run(...args) {
  const iterator = steps(...args);
  for (let t = 0; t < 400; t++) assert.equal(iterator.next().value.tick, t);
  const result = iterator.next();
  assert.equal(result.done, true);
  return result.value;
}

test('compare sampled revisions with identical initial snapshots and final convergence', () => {
  const rows = [];
  for (const load of ['sparse', 'burst', 'hot', 'miss']) {
    const [poll, rotate, instant, phased] = ['poll', 'rotate', 'instant', 'phased'].map(p => run(p, load));
    rows.push(poll, rotate, instant, phased);
    assert.equal(rotate.total, poll.total);
    assert.equal(rotate.peak, 100);
    assert.ok(rotate.maxAge <= 4);
    assert.equal(poll.total, 40000);
    assert.ok(phased.peak <= 100);
    if (load === 'miss') assert.equal(phased.maxAge, 99);
    else {
      assert.ok(phased.maxAge <= 4);
      assert.equal(instant.maxAge, 0);
    }
    if (load === 'hot') assert.ok(instant.total > poll.total);
    if (load === 'burst') assert.equal(instant.peak, 500);
  }
  console.table(rows);
});

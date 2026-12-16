import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

const ui = JSON.parse(readFileSync(new URL('../addons/motion-lab/rp/ui/motion_lab.json', import.meta.url)));
const cue = (tab, mode) => Object.assign({}, ...ui[tab + '_' + mode].controls);
const close = (x, y) => assert.ok(Math.abs(x - y) < 1e-7, x + ' != ' + y);

test('only the delta uses clip, and both modes reach the same endpoint', () => {
  for (const [tab, low, high] of [['charge', 20, 80], ['damage', 35, 80]]) {
    const { base, delta, track } = cue(tab, 'move');
    const still = cue(tab, 'still');
    assert.equal(delta.offset[0], base.offset[0] + base.size[0]);
    assert.equal(delta.keep_ratio, false);
    assert.equal(delta.clip_pixelperfect, false);
    assert.equal(delta.clip_direction, 'left');
    close(base.size[0] * 100 / track.size[0], low);
    close((base.size[0] + delta.size[0]) * 100 / track.size[0], high);
    close(still.base.size[0] + (still.final?.size[0] ?? 0), tab === 'damage' ? 77 : 176);
    assert.ok(!still.delta && !still.underline.anims);
  }
});

// Independent numerical experiment for a renderer with access to elapsed time.
function follow(current, target, dt, halfLife = 100) {
  return target + (current - target) * 2 ** (-dt / halfLife);
}
test('a half-life tracks the same value across frame rates and a long frame', () => {
  const rows = [];
  for (const hz of [30, 60, 120]) {
    let fixed = 20, timed = 20;
    for (let i = 0; i < hz / 5; i++) {
      fixed += (80 - fixed) * .1;
      timed = follow(timed, 80, 1000 / hz);
    }
    close(timed, 65);
    rows.push({ hz, fixed: fixed.toFixed(2), timed: timed.toFixed(2) });
  }
  close([12, 8, 130, 50].reduce((x, dt) => follow(x, 80, dt), 20), 65);
  console.table(rows);
});

test('reversing the target starts at the displayed value', () => {
  const before = follow(20, 80, 100);
  close(before, 50);
  close(follow(before, 35, 0), 50);
  close(follow(before, 35, 100), 42.5);
  close(follow(80, 35, 100), 57.5);
});

test('scroll anchoring compensates for inserts and clamps after removal', () => {
  const offset = (index, inset, rows, viewport) =>
    Math.max(0, Math.min(index * 18 + inset, rows * 18 - viewport));
  const y = offset(4, 6, 12, 72);
  assert.equal(y, 78);
  assert.equal(offset(6, 6, 14, 72) - y, 36);
  assert.equal(offset(6, 6, 9, 72), 90);
  assert.equal(offset(0, 6, 2, 72), 0);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { chosen, ROW, rowText, SLIDER_TITLE, sliderTitle, VISIBLE } from '../addons/virtual-list/bp/scripts/data.js';

const picked = (row) => Array.from({ length: VISIBLE }, (_, i) => i === row);

test('every row has the same byte width', () => {
  const header = Buffer.byteLength(SLIDER_TITLE);
  assert.equal(header, 10);
  assert.equal(Buffer.byteLength(sliderTitle(10000)), header + 10000 * ROW);
  assert.equal(rowText(9999).length, ROW);
});

test('rows start with a letter because JSON UI reads a remainder that starts with digits as a number', () => {
  for (const index of [0, 4999, 9999]) assert.match(rowText(index), /^[A-Za-z]/);
});

test('maps the slider start and the marked rows to indexes', () => {
  assert.deepEqual(chosen([0, ...picked(0)], 10000), [0]);
  assert.deepEqual(chosen([9990, ...picked(9)], 10000), [9999]);
  assert.deepEqual(chosen([5, true, false, true], 10000), [5, 7]);
});

test('ignores starts and rows outside the list', () => {
  assert.deepEqual(chosen([9995, ...picked(0)], 10000), []);
  assert.deepEqual(chosen([-1, ...picked(0)], 10000), []);
  assert.deepEqual(chosen([1.5, ...picked(0)], 10000), []);
  assert.deepEqual(chosen([0, ...picked(-1), true], 10000), []);
});

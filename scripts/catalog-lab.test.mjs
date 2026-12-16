import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import { encode, record, ranges, page, selectedId } from '../addons/catalog-lab/bp/scripts/catalog.js';

test('all routes keep the selected ID, including partial final ranges', () => {
  for (const count of [1, 2, 10, 100, 500, 1999, 2000]) {
    const ids = [];
    const groups = ranges(count);
    assert.ok(groups.length <= Math.ceil(Math.sqrt(count)));
    for (const group of groups) {
      const rows = page('B', group.start, group.end);
      assert.ok(rows.length <= Math.ceil(Math.sqrt(count)));
      for (const [selection, item] of rows.entries()) {
        assert.equal(selectedId(rows, { selection }), item.id);
        ids.push(item.id);
      }
      for (const response of [{}, { selection: -1 }, { selection: rows.length }, { selection: 0, canceled: true }]) {
        assert.equal(selectedId(rows, response), undefined);
      }
    }
    assert.deepEqual(ids, Array.from({ length: count }, (_, i) => i + 1));
  }
});

test('compact fields keep the header separate from numeric and multilingual names', () => {
  for (const name of ['007', '한글', 'A😀', 'P100']) {
    for (let percent = 0; percent <= 100; percent++) {
      const item = { ...record(0), name, percent };
      const { text } = encode(item, 'B');
      assert.equal(Number(text.slice(1, 4)), percent);
      assert.equal(text.slice(5), '§r' + name + '\n' + item.detail);
    }
  }
  for (const name of ['a|b', 'x\ny', '§b']) assert.throws(() => encode({ ...record(0), name }, 'B'));
  for (const percent of [-1, 2.5, 101, NaN]) assert.throws(() => encode({ ...record(0), percent }, 'B'));
  assert.throws(() => encode({ ...record(0), name: '한글' }, 'A'));
});

function size(rows) {
  const data = JSON.stringify(rows.map(({text, texture}) =>
    texture ? { text, image: { type: 'path', data: texture } } : { text }));
  return {
    text: rows.reduce((sum, row) => sum + Buffer.byteLength(row.text), 0),
    json: Buffer.byteLength(data),
    deflate: deflateRawSync(data, { level: 6 }).length
  };
}

test('measure raw label bytes and a repeatable serialization proxy separately', () => {
  const measurements = [];
  for (const count of [10, 100, 500, 2000]) {
    for (const mode of 'ABC') measurements.push({ count, mode, ...size(page(mode, 0, count)) });
  }
  const groups = ranges(2000);
  const labels = groups.map(g => ({ text: 'Items ' + (g.start + 1) + ' - ' + g.end }));
  measurements.push({count: groups.length, mode:'D ranges', ...size(labels)});
  for (const g of [groups[0], groups.at(-2), groups.at(-1)]) {
    measurements.push({count:g.end-g.start, mode:'D from ' + (g.start+1), ...size(page('B', g.start, g.end))});
  }
  console.table(measurements);
  const [a,b,c] = measurements.filter(m => m.count === 2000);
  assert.ok(b.text < a.text && c.text < b.text);
});

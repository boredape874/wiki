import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

// Pass the vanilla resource pack directory from BDS 1.26.65.1.
const root = path.join(process.argv[2], '__brarchive', 'texts');
const results = [];
for (const locale of ['ja_JP', 'zh_TW']) {
  for (const empty of [true, false]) {
    const name = empty ? locale + '.brarchive' : locale + '/font.brarchive';
    const data = readFileSync(path.join(root, name));
    assert.equal(data.subarray(0, 8).toString('hex'), '7d2725b1a0527026');
    const count = data.readUInt32LE(8);
    assert.equal(data.readUInt32LE(12), 1);
    assert.equal(count === 0, empty);
    const payload = 16 + 256 * count;
    let end = 0;
    for (let i = 0; i < count; i++) {
      const row = 16 + 256 * i;
      const offset = data.readUInt32LE(row + 248);
      const size = data.readUInt32LE(row + 252);
      assert.equal(offset, end);
      assert.ok(size >= 8);
      assert.equal(data.subarray(payload + offset, payload + offset + 8).toString('hex'), '89504e470d0a1a0a');
      end = offset + size;
    }
    assert.equal(payload + end, data.length);
    results.push({ file: name, bytes: data.length, entries: count, pngSignatures: count });
  }
}
console.log(JSON.stringify(results, null, 2));

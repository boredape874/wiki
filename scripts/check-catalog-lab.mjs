// Pass local checkouts. Reads UI files only and does not launch the game.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { record, encode, ranges } from '../addons/catalog-lab/bp/scripts/catalog.js';

const [tester, vanilla] = process.argv.slice(2);
if (!tester || !vanilla) throw Error('Usage: node scripts/check-catalog-lab.mjs <json-ui-tester> <resource_pack>');
const engine = name => import(pathToFileURL(path.resolve(tester, 'src/engine', name + '.js')));
const { analyzeScreen } = await engine('analyze');
const { serverFormHost } = await engine('host');
const { createMeasure } = await engine('font');
const { walk } = await engine('bind');
const measure = createMeasure(JSON.parse(fs.readFileSync(path.join(tester, 'data/font-metrics.json'), 'utf8')));

function pack(root, vanilla) {
  const files = {};
  const dir = path.join(root, 'ui');
  for (const entry of fs.readdirSync(dir, { recursive: true })) {
    if (/\.(json|uidx|r4ui)$/i.test(entry)) files['ui/' + entry.replaceAll('\\', '/')] = fs.readFileSync(path.join(dir, entry), 'utf8');
  }
  return { name: vanilla ? 'vanilla' : 'catalog-lab', files, vanilla };
}
const packs = [pack(vanilla, true), pack(fileURLToPath(new URL('../addons/catalog-lab/rp', import.meta.url)), false)];
const root = 'server_form.third_party_server_screen';
function run(mode, buttons, platform) {
  const host = serverFormHost({ kind: 'action', title: '§b§wcl:' + mode, body: String(buttons.length),
    buttons });
  const result = analyzeScreen({ packs, root, host, platform, measure });
  const cells = [];
  walk(result.tree, n => {
    if (n.props.type === 'button' && n.details?.has('form_buttons')) cells.push(n);
  });
  return { ...result, cells };
}

function check(mode, items, platform) {
  const rows = items.map(item => encode(item, mode));
  const { cells, session, findings } = run(mode, rows, platform);
  assert.equal(cells.length, items.length);
  const issues = new Set(findings.filter(f => f.where?.includes('catlab')).map(f => f.msg));
  assert.deepEqual([...issues].filter(msg => !msg.includes('[COL-34]')), []);
  let controls = 0, bindings = 0;
  for (const [i, cell] of cells.entries()) {
    const item = items[i];
    const labels = [];
    let ratio, texture;
    walk(cell, n => {
      controls++;
      bindings += n.props.bindings?.length ?? 0;
      if (!n.effVisible) return;
      if (n.props.type === 'label') labels.push(n.eff.text.replace(/^§r/, '').trimEnd());
      if (n.name === 'bar') ratio = n.eff.clip_ratio;
      if (n.name === 'icon') texture = n.eff.texture;
    });
    assert.equal(texture, item.texture);
    const text = item.name + '\n' + item.detail;
    assert.equal(labels.join('\n'), mode === 'C' ? text + '  ' + item.percent + '%' : text);
    if (mode === 'C') assert.equal(ratio, undefined);
    else assert.ok(Math.abs(ratio - (1 - item.percent / 100)) < .00001, mode + ' bar ' + item.id);
    if (i === 0 || i === cells.length - 1 || i === Math.floor(cells.length / 2)) {
      assert.match(session.press(cell).msg, new RegExp('selection = ' + i + '$'));
    }
  }
  assert.equal(controls, { A:9, B:8, C:6 }[mode] * items.length);
  assert.equal(bindings, { A:9, B:7, C:3 }[mode] * items.length);
  console.log(platform, mode, items.length, controls, bindings, [...issues].map(s => s.match(/COL-34/)?.[0]));
}

for (const platform of ['desktop','pocket']) {
  // Reproduce the rejected numeric-prefix variant without changing the pack.
  const file = 'ui/catlab.json';
  const original = packs[1].files[file];
  packs[1].files[file] = original.replace('%.5s', '%.4s').replace("(('%.4s' * #form_button_text) - 'P')", "(('%.3s' * #form_button_text) - 0)");
  const bad = run('B', [{ text: '007|Item 2\nRow 1 / R', texture: record(1).texture }], platform);
  assert.ok(bad.findings.some(f => f.msg.includes('TXT-06')));
  assert.ok(!bad.texts.some(t => t.text.includes('Item 2')));
  packs[1].files[file] = original;

  for (const mode of 'BC') check(mode, [
    { ...record(0), name: '한글', detail: '두 줄' },
    { ...record(1), name: '007', detail: '재료' },
    { ...record(2), name: 'P100', detail: 'P100' },
    { ...record(3), name: 'A😀', detail: '한글' }
  ], platform);
  for (const mode of 'ABC') {
    for (const count of [10, 101, 500, 2000]) check(mode, Array.from({length:count}, (_, i) => record(i)), platform);
  }
  const last = ranges(2000).at(-1);
  check('B', Array.from({length: last.end-last.start}, (_, i) => record(last.start+i)), platform);
}

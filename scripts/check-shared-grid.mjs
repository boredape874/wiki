// Pass local checkouts. Reads UI files only and does not launch the game.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { row } from '../addons/shared-grid/bp/scripts/rows.js';

const [tester, vanilla] = process.argv.slice(2);
if (!tester || !vanilla) throw Error('Usage: node scripts/check-shared-grid.mjs <json-ui-tester> <resource_pack>');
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
  return { name: vanilla ? 'vanilla' : 'shared-grid', files, vanilla };
}
const packs = [pack(vanilla, true), pack(fileURLToPath(new URL('../addons/shared-grid/rp', import.meta.url)), false)];
const root = 'server_form.third_party_server_screen';
function run(mode, count, platform, seconds = 0) {
  const host = serverFormHost({ kind: 'action', title: '§b§wsl:' + mode, body: String(count),
    buttons: Array.from({ length: count }, (_, i) => row(i)) });
  const result = analyzeScreen({ packs, root, host, platform, measure, seconds });
  const cells = [];
  walk(result.tree, n => {
    if (n.props.type === 'button' && n.details?.has('form_buttons')) cells.push(n);
  });
  return { ...result, cells };
}
function checkCell(cell, index, state) {
  const visible = [];
  let nodes = 0, bindings = 0;
  walk(cell, n => {
    nodes++;
    bindings += n.props.bindings?.length ?? 0;
    if (n.effVisible) visible.push(n);
  });
  const one = name => {
    const found = visible.filter(n => n.name === name);
    assert.equal(found.length, 1, cell.name + ' ' + index + ' ' + name);
    return found[0];
  };
  assert.deepEqual(visible.filter(n => ['default','hover','pressed'].includes(n.name)).map(n => n.name), [state]);
  const expected = row(index);
  assert.equal(one('name').eff.text + one('desc').eff.text, expected.text.slice(0, 32));
  assert.equal(one('icon').eff.texture, expected.texture);
  const ratio = one('bar').eff.clip_ratio;
  assert.ok(Math.abs(ratio - (1 - Number(expected.text.slice(32)) / 100)) < 0.00001, 'ratio at ' + index + ': ' + ratio);
  assert.equal(visible.some(n => n.name === 'rail'), cell.name === 'cell_c' && state !== 'default');
  return { nodes, bindings, rects: [cell, one('icon'), one('name'), one('desc'), one('bar')].map(n => n.rect) };
}

function trial(mode, count, platform) {
  const { session, cells, count: total, findings, texts } = run(mode, count, platform);
  assert.equal(cells.length, count);
  const sample = [0, 1, Math.floor(count / 2), count - 1];
  const geometry = [];
  let nodes = 0, bindings = 0;
  for (const [i, cell] of cells.entries()) {
    const data = checkCell(cell, i, 'default');
    nodes += data.nodes;
    bindings += data.bindings;
    geometry.push(data.rects);
  }
  for (const i of sample) {
    assert.match(session.press(cells[i]).msg, new RegExp('selection = ' + i + '$'));
  }
  if (count === 10) {
    const first = cells[0];
    for (const state of ['hover', 'pressed']) {
      session.hoverUids.add(first.uid);
      if (state === 'pressed') session.pressUids.add(first.uid);
      session.applyAll();
      assert.deepEqual(checkCell(first, 0, state).rects, geometry[0]);
    }
    if (mode === 'C') {
      const end = run(mode, count, platform, .2);
      assert.equal(texts[0].rect[0] - end.texts[0].rect[0], 8);
      assert.deepEqual(end.cells[0].rect, first.rect);
    }
  }
  const issues = [...new Set(findings.filter(f => f.where?.includes('sglab')).map(f => f.msg))];
  assert.equal(nodes, count * { A: 22, B: 9, C: 11 }[mode]);
  assert.equal(bindings, count * (mode === 'A' ? 25 : 9));
  assert.deepEqual(issues.filter(msg => !msg.includes('[COL-34]')), []);
  console.log({ mode, count, platform, total, nodes, bindings, issues });
  return geometry;
}
for (const platform of ['desktop','pocket']) {
  for (const count of [10, 100, 500, 2000]) {
    const baseline = trial('A', count, platform);
    for (const mode of ['B', 'C']) assert.deepEqual(trial(mode, count, platform), baseline);
  }
}

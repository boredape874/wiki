// Pass local checkouts. Reads UI files only and does not launch the game.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [tester, vanilla] = process.argv.slice(2);
if (!tester || !vanilla) throw Error('Usage: node scripts/check-motion-lab.mjs <json-ui-tester> <resource_pack>');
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
  return { name: vanilla ? 'vanilla' : 'motion-lab', files, vanilla };
}
const packs = [pack(vanilla, true), pack(fileURLToPath(new URL('../addons/motion-lab/rp', import.meta.url)), false)];
const root = 'server_form.third_party_server_screen';
const { layoutTree, scrollToEdge, scrollViewAt } = await engine('layout');
// Load the independent reset pack exactly as shipped.
const rebuildPacks = [packs[0], pack(fileURLToPath(new URL('../addons/motion-reset/rp', import.meta.url)), false)];

function setup(mode = 'M', platform, screen, rebuild = false) {
  const host = serverFormHost({kind:'action',title:(rebuild ? '§b§wmr:' : '§b§wml:') + mode, body:rebuild ? 'Motion Reset v1.0.0' : 'Motion Lab v1.0.0', buttons:[{text:'Close'}]});
  const result = analyzeScreen({ packs: rebuild ? rebuildPacks : packs, root, host, platform, measure, screen });
  const { tree, session } = result;
  const layout = () => layoutTree(tree, screen, { measure });
  function all() {
    const nodes = [];
    walk(tree, node => nodes.push(node));
    return nodes;
  }
  const get = name => all().find(n => n.name === name && n.effVisible);
  function tick(n = 1) {
    for (let i = 0; i < n; i++) {
      for (const node of all()) if (node.effVisible) session.anim.rendered(node);
      session.advanceAnimations(.05);
      layout();
    }
  }
  function select(name) {
    session.press(get(name + '_tab'));
    session.run(host);
    layout();
  }
  const view = () => all().find(n => n.props.type === 'scroll_view' && n.effVisible);
  return { result, all, get, tick, select, view, layout, session };
}
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < .001, value + ' differs from ' + expected);
}
function test(mode, platform, screen, rebuild) {
  const { result, get, tick, all, view, layout, select } = setup(mode, platform, screen, rebuild);
  const moving = mode === 'M';
  assert.deepEqual(result.findings.filter(f => f.where?.includes('mlab')), []);
  const box = get('frame').rect;
  assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.w <= screen.w && box.y + box.h <= screen.h);
  const fixed = ['close', 'charge_tab', 'damage_tab', 'footer'];
  const rects = () => fixed.map(name => get(name).rect);
  const original = rects();
  const title = get('title').rect.y;
  const first = view();
  const oldCue = get('metric');
  const width = () => get('base').rect.w + (get('delta')
    ? get('delta').rect.w * (1 - get('delta').eff.clip_ratio)
    : get('final')?.rect.w ?? 0);
  function active(key) {
    assert.equal(all().filter(n => n.props.type === 'scroll_view' && n.effVisible).length, 1);
    assert.equal(all().filter(n => n.name === 'metric').length, 1);
    assert.equal(get(key + '_tab').eff.toggle_state, true);
    assert.equal(get('underline').rect.x, get(key + '_tab').rect.x);
    assert.deepEqual(rects(), original);
    const laid = layout();
    const { x, y, w, h } = view().rect;
    assert.equal(h, 72);
    assert.equal(scrollViewAt(laid, x + w / 2, y + h / 2)?.uid, view().uid);
    for (const {x, y, w, h} of original) assert.ok(!scrollViewAt(laid, x + w / 2, y + h / 2));
  }
  active('charge');
  near(width(), moving ? 44 : 176);
  tick(4);
  near(title - get('title').rect.y, moving ? 9 : 0);
  near(width(), moving ? 159.5 : 176);
  tick(5);
  near(width(), 176);
  scrollToEdge(first, true);
  layout();
  near(first.scrollPos, 144);
  select('damage');
  active('damage');
  const other = view();
  assert.equal(other.scrollPos, 0);
  near(get('base').rect.w, 77);
  near(width(), moving ? 176 : 77);
  tick(3);
  near(width(), moving ? 176 : 77);
  tick(4);
  near(width(), moving ? 126.5 : 77);
  tick(5);
  near(width(), 77);
  scrollToEdge(other, true);
  layout();
  near(other.scrollPos, 90);
  select('charge');
  active('charge');
  assert.notEqual(get('metric').uid, oldCue.uid);
  near(width(), moving ? 44 : 176);
  assert.equal(view().uid === first.uid, !rebuild);
  assert.equal(view().scrollPos, rebuild ? 0 : 144);
  select('damage');
  active('damage');
  assert.equal(view().scrollPos, rebuild ? 0 : 90);
  for (const key of ['charge','damage','charge','damage']) {
    tick(1);
    select(key);
    active(key);
  }
  tick(12);
  near(width(), 77);
  console.log(platform, screen.w, mode, rebuild ? 'rebuild' : 'retain', 'OK');
}
for (const platform of ['desktop','pocket']) {
  for (const screen of [{w:427,h:240}, {w:320,h:180}]) {
    for (const mode of ['M','S']) {
      for (const rebuild of [false,true]) test(mode, platform, screen, rebuild);
    }
  }
}

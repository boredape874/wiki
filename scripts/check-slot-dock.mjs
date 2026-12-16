// Pass local checkouts. Reads UI files only and does not launch the game.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [tester, vanilla] = process.argv.slice(2);
if (!tester || !vanilla) throw Error('Usage: node scripts/check-slot-dock.mjs <json-ui-tester> <resource_pack>');
const engine = name => import(pathToFileURL(path.resolve(tester, 'src/engine', name + '.js')));
const { analyzeScreen } = await engine('analyze');
const { chestHost } = await engine('host');
const { createMeasure } = await engine('font');
const { walk } = await engine('bind');
const measure = createMeasure(JSON.parse(fs.readFileSync(path.join(tester, 'data/font-metrics.json'), 'utf8')));

function pack(root, vanilla) {
  const files = {};
  const dir = path.join(root, 'ui');
  for (const entry of fs.readdirSync(dir, { recursive: true })) {
    if (/\.(json|uidx|r4ui)$/i.test(entry)) files['ui/' + entry.replaceAll('\\', '/')] = fs.readFileSync(path.join(dir, entry), 'utf8');
  }
  return { name: vanilla ? 'vanilla' : 'slot-dock', files, vanilla };
}
const packs = [pack(vanilla, true), pack(fileURLToPath(new URL('../addons/slot-dock/rp', import.meta.url)), false)];

const { layoutTree } = await engine('layout');
for (const platform of ['desktop','pocket']) {
  const inventory = platform === 'desktop' ? 'crafting.inventory_screen' : 'crafting_pocket.inventory_screen_pocket';
  for (const root of [inventory,'chest.small_chest_screen','chest.large_chest_screen']) {
    const count = root.includes('large') ? 54 : root === inventory ? 0 : 27;
    const host = chestHost({title:'Test',slots:Array.from({length:count},()=>({}))});
    for (const screen of [{w:427,h:240},{w:320,h:180}]) {
      const {tree,session,findings} = analyzeScreen({packs,root,host,platform,measure,screen});
      const find = name => {
        const hits = [];
        walk(tree, n => { if(n.name===name && n.effVisible) hits.push(n); });
        return hits;
      };
      const get = name => {
        assert.equal(find(name).length,1,root+' '+platform+' '+name);
        return find(name)[0];
      };
      const {x,y,w,h} = get('slot_dock').rect;
      assert.ok(x>=0 && y>=0 && x+w<=screen.w && y+h<=screen.h);
      for (const key of ['P','J','X']) get('probe_'+key);
      for (const name of ['A','B','A']) {
        if (!get('virtual_'+name).eff.toggle_state) {
          session.press(get('virtual_'+name));
          session.run(host);
          layoutTree(tree,screen,{measure});
        }
        assert.equal(get('virtual_'+name).eff.toggle_state,true);
        get('result_'+name);
        assert.equal(find('result_'+(name==='A'?'B':'A')).length,0);
      }
      for (const [key, kind, id] of [['P','custom','sdock_ping'],['J','custom','jump'],['X','engine','menu_exit']]) {
        const answer = session.press(get('probe_'+key));
        assert.equal(answer.kind,kind);
        assert.ok(answer.msg.includes('button.'+id));
      }
      assert.deepEqual(findings.filter(f=>f.where?.includes('sdock')), []);
      const hit = new Set();
      walk(tree, n => {
        const r = n.rect;
        if (!n.effVisible || !r || !['button','toggle','grid','input_panel'].includes(n.props.type) || n.name.startsWith('virtual_') || n.name.startsWith('probe_')) return;
        if (r.w > 0 && r.h > 0 && r.w < screen.w && r.h < screen.h && r.x < x+w && r.x+r.w > x && r.y < y+h && r.y+r.h > y)
          hit.add(n.name+'@'+Math.round(r.y));
      });
      assert.equal([...hit].some(k=>/item_button|grid_item|_grid@/.test(k)),false);
      console.log(platform,root,screen.w,[...hit].slice(0,7).join(','));
    }
  }
}

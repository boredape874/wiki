// Pass local checkouts. Reads UI files only and does not launch the game.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [tester, vanilla] = process.argv.slice(2);
if (!tester || !vanilla) throw Error('Usage: node scripts/check-radar-lab.mjs <json-ui-tester> <resource_pack>');
const engine = name => import(pathToFileURL(path.resolve(tester, 'src/engine', name + '.js')));
const { analyzeScreen } = await engine('analyze');
const { hudHost } = await engine('host');
const { createMeasure } = await engine('font');
const { walk } = await engine('bind');
const measure = createMeasure(JSON.parse(fs.readFileSync(path.join(tester, 'data/font-metrics.json'), 'utf8')));

function pack(root, vanilla) {
  const files = {};
  const dir = path.join(root, 'ui');
  for (const entry of fs.readdirSync(dir, { recursive: true })) {
    if (/\.(json|uidx|r4ui)$/i.test(entry)) files['ui/' + entry.replaceAll('\\', '/')] = fs.readFileSync(path.join(dir, entry), 'utf8');
  }
  return { name: vanilla ? 'vanilla' : 'radar-lab', files, vanilla };
}
const packs = [pack(vanilla, true), pack(fileURLToPath(new URL('../addons/radar-lab/rp', import.meta.url)), false)];


const { layoutTree }=await engine('layout');
import { encode } from '../addons/radar-lab/bp/scripts/model.js';
const cells='wlgfrdsuw'.repeat(9);
let count=0;
for (const platform of ['desktop','pocket']) for (const screen of [{w:427,h:240},{w:320,h:180}]) {
  const render=title=>analyzeScreen({packs,root:'hud.hud_screen',host:hudHost({title}),platform,measure,screen});
  const nodes = result => {
    const visible=new Map();
    walk(result.tree,n=>{if(n.effVisible) visible.set(n.name,n);});
    return visible;
  };
  const ordinary=nodes(render('Ordinary title'));
  assert.ok(ordinary.has('hud_title_text'));
  assert.ok(!ordinary.has('north'));
  const dots=[[45,45],[0,90],null,[90,0]];
  for (const mode of ['T','A','B']) {
    const result=render(encode(mode,dots,mode==='T'?cells:''));
    const v=nodes(result);
    assert.ok(v.has('north'));
    assert.equal(v.has('route_A'),mode==='A');
    assert.equal(v.has('route_B'),mode==='B');
    assert.equal(v.has('land'),mode==='T');
    assert.deepEqual(result.findings.filter(f=>f.where?.includes('radarlab')),[]);
    if(mode==='T') for(let i=0;i<81;i++)
      assert.equal(v.get('cell_'+i).eff.texture,'textures/radar/'+cells[i]);
    const check=(points,view)=>{
      points.forEach((p,i)=>{
        const dot=view.get('dot_'+i);
        if(!p) return assert.equal(dot,undefined);
        const {x,y,w,h}=dot.rect;
        assert.ok(Math.abs(x+w/2-(screen.w-99+p[0]))<.001 && Math.abs(y+h/2-(12+p[1]))<.001,
          JSON.stringify([p,dot.rect]));
      });
    };
    check(dots,v);
    const next=[[1,2],[18,79],[90,90],null];
    result.session.run(hudHost({title:encode('B',next)}));
    layoutTree(result.tree,screen,{measure});
    const updated=nodes(result);
    assert.ok(updated.has('route_B') && !updated.has('land'));
    check(next,updated);
    console.log(platform,screen.w,mode,'-> B OK');
    count++;
  }
}
console.log(count,'HUD comparisons');

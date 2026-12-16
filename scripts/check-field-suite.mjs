// Pass local checkouts. Reads UI files only and does not launch the game.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [tester, vanilla] = process.argv.slice(2);
if (!tester || !vanilla) throw Error('Usage: node scripts/check-field-suite.mjs <json-ui-tester> <resource_pack>');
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
  return { name: vanilla ? 'vanilla' : 'field-suite', files, vanilla };
}
import {pack as packet,packGuarded,sample} from '../addons/hud-bus/bp/scripts/bus.js';
import {frame,initial,view,act} from '../addons/window-lab/bp/scripts/list.js';
import {encode} from '../addons/radar-plus/bp/scripts/model.js';
const vanillaPack=pack(vanilla,true);
const {layoutTree}=await engine('layout');
const {serverFormHost,chestHost}=await engine('host');
for(const size of [320,427]) for (const platform of ['desktop','pocket']) for(const name of ['hud-bus','window-lab','radar-plus','polish-lab']) {
  const screen={w:size,h:size===320?180:240};
  const packs=[vanillaPack,pack(fileURLToPath(new URL('../addons/'+name+'/rp',import.meta.url)),false)];
  const form=name==='polish-lab';
  const root=form?'server_form.third_party_server_screen':'hud.hud_screen';
  const formHost=mode=>serverFormHost({kind:'action',title:'§b§wpl:'+mode,body:'Polish Lab',buttons:[{text:'Close'}]});
  const host=form?formHost('M'):hudHost({title:'Plain'});
  const {tree,session,findings}=analyzeScreen({packs,root,host,platform,measure,screen});
  const get=k=>{
    let found;
    walk(tree,n=>{if(n.name===k && n.effVisible) found=n;});
    return found;
  };
  function show(title){
    const h=hudHost({title});
    for(let i=0;i<3;i++){session.run(h);layoutTree(tree,screen,{measure});}
  }
  if(name==='hud-bus'){
    show(packet(1,sample(0)));
    assert.equal(get('HP')?.eff.text,'HP 100');assert.ok(get('pin'));
    show('Other title');
    assert.equal(get('HP')?.eff.text,'HP 100');
    show(packet(12,sample(40)));
    assert.equal(get('HP')?.eff.text,'HP 90');
    show('V1:OFF');
    assert.ok(!get('bus_display'));
    const sequences=()=>{
      const found={};
      walk(tree,n=>{if(n.name==='GSEQ'&&n.effVisible)found[n.parent.parent.name]=n.eff.text;});
      return [found.plain_view,found.guard_view];
    };
    show(packGuarded(1,12,sample(40)));assert.deepEqual(sequences(),['SEQ 12','SEQ 12']);
    show(packGuarded(1,10,sample(36)));assert.deepEqual(sequences(),['SEQ 10','SEQ 12']);
    show(packGuarded(1,13,sample(44)));assert.deepEqual(sequences(),['SEQ 13','SEQ 13']);
    show(packGuarded(2,1,sample(0)));assert.deepEqual(sequences(),['SEQ 1','SEQ 1']);
    show(packGuarded(3,999,sample(0)));
    show(packGuarded(3,1000,sample(0)));assert.deepEqual(sequences(),['SEQ 0','SEQ 0']);
    show('V2:OFF');assert.deepEqual(sequences(),[undefined,undefined]);
    show('M1:control');assert.ok(get('known'));
    show('M1:map/42_1');assert.equal(get('ref')?.eff.texture,'map/42_1');
    show('M1:off');assert.ok(!get('mapref'));
  }
  if(name==='window-lab'){
    const s=initial();show(frame(view(s)));
    const first=get('row0');
    assert.equal(first?.eff.text,'Item 1');
    show(frame(act(s,'end')));
    assert.equal(get('row7')?.eff.text,'Item 10000');assert.equal(get('row0').uid,first.uid);
    show('W1:OFF');assert.ok(!get('wl_display'));
  }
  if(name==='radar-plus'){
    show(encode('A',[[45,45],[90,45],null,[0,45]]).replace('R7:','P7:')+'exaxe');
    assert.equal(get('route_A').eff.texture,'textures/radar/Ae');
    assert.equal(get('arrow_1').eff.texture,'textures/radar/arrowa');
    assert.ok(get('dot_0'));assert.ok(!get('dot_2'));
    show(encode('T',[[45,45]],'w'.repeat(81)).replace('R7:','P7:'));
    assert.equal(get('cell_80').eff.texture,'textures/radar/w');
  }
  if(form){
    for (const k of ['timer','drag','lock','pick','preview','close'])assert.ok(get(k),k);
    assert.equal(get('drag').props.draggable,'both');
    assert.equal(session.press(get('close')).kind,'engine');
    const still=analyzeScreen({packs,root,host:formHost('S'),platform,measure,screen});
    let heading;
    walk(still.tree,n=>{if(n.name==='heading'&&n.effVisible)heading=n.eff.text;});
    assert.equal(heading,'STUDIO   /   STILL');
  }
  assert.deepEqual(findings.filter(f=>/bus\.|busguard\.|wl\.|polish\.|radarplus\./.test(f.where)).map(f=>f.msg),[]);
  console.log(name,platform,size,'OK');
}
const signalPacks=[vanillaPack,pack(fileURLToPath(new URL('../addons/slot-signal/rp',import.meta.url)),false)];
for(const platform of ['desktop','pocket']) for(const root of [platform==='desktop'?'crafting.inventory_screen':'crafting_pocket.inventory_screen_pocket','chest.small_chest_screen','chest.large_chest_screen']){
  const {tree,session}=analyzeScreen({packs:signalPacks,root,host:chestHost({title:'Test',slots:[]}),platform,measure,screen:{w:427,h:240}});
  const pressed=[];
  walk(tree,n=>{
    if(n.effVisible && /^probe_[JSXP]$/.test(n.name)){
      const a=session.press(n);
      assert.equal(a.kind,n.name==='probe_X'?'engine':'custom');
      pressed.push(n.name);
    }
  });
  assert.equal(pressed.length,4);
  console.log('slot-signal',platform,root,'OK');
}

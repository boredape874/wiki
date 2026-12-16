import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {project,point,encode,scan,packed} from '../addons/radar-lab/bp/scripts/model.js';

test('map bounds, axis direction and every packed position round-trip',()=>{
  const origin={x:-48,z:17};
  assert.deepEqual(project(origin,origin,128),[45,45]);
  assert.deepEqual(project({x:-16,z:-15},origin,128),[68,23]);
  assert.deepEqual(project({x:-112,z:81},origin,128),[0,90]);
  assert.equal(project({x:16.01,z:17},origin,128),null);
  assert.equal(packed(null),0);
  for(let x=0;x<=90;x++) for(let y=0;y<=90;y++){
    const n=packed([x,y])-1;
    assert.deepEqual([n%91,Math.floor(n/91)],[x,y]);
  }
  for (const k of ['A','B']) for (let i=0;i<=1000;i++) {
    const p=point(k,i/1000);
    assert.ok(p.every(a=>a>.04 && a<.96));
    assert.equal(encode(k,[p.map(v=>Math.round(v*90))]).length,20);
  }
});

test('surface cache limits queries, scrolls in both directions and clears on dimension change',()=>{
  const coords=new Set();
  let calls=0;
  const dimension={id:'overworld',getTopmostBlock({x,z}) {
    calls++; coords.add(x+'/'+z);
    return {typeId:x===0?'minecraft:water':'minecraft:sand'};
  }};
  const state={};
  let result;
  for(let i=0;i<9;i++) result=scan(dimension,{x:0,z:0},state);
  assert.equal(calls,81); assert.equal(coords.size,81);
  assert.equal(result,'ddddwdddd'.repeat(9));
  assert.equal(scan(dimension,{x:4,z:0},state),'dddwddddd'.repeat(9));
  assert.equal(scan(dimension,{x:0,z:0},state),result);
  assert.equal(calls,99);
  assert.equal(encode('T',[],result).length,101);
  assert.equal(scan({id:'other',getTopmostBlock(){throw Error('unloaded');}},{x:0,z:0},state),'u'.repeat(81));
});

function game() {
  const players=[], listeners={};
  const dimension={id:'overworld',getTopmostBlock(){return {typeId:'minecraft:grass_block'};}};
  const on=k=>({subscribe(fn){listeners[k]=fn;}});
  const system={currentTick:0,afterEvents:{scriptEventReceive:on('cmd')},runInterval(fn,period){assert.equal(period,4);listeners.run=fn;}};
  const world={getDimension:()=>dimension,getAllPlayers:()=>players,afterEvents:{itemUse:on('item'),playerLeave:on('leave')}};
  const source=fs.readFileSync(new URL('../addons/radar-lab/bp/scripts/main.js',import.meta.url),'utf8');
  vm.runInNewContext(source.replace(/^import .*$/gm,''),{system,world,project,point,encode,scan,
    draw(p,key,dots,frame){p.frames.push(frame);},hide(p){p.frames.push('off');},console:{warn(e){if(!String(e).startsWith("[Radar] scriptevent")) throw Error(e);}}});
  function create(x=0) {
    const p={dimension,id:String(players.length),location:{x,z:0},frames:[],typeId:'minecraft:player',sendMessage(){},
      getComponent:()=>({container:{getItem:()=>({typeId:p.hand})}}),
      cmd(message){listeners.cmd({sourceEntity:p,message,id:'bwiki:radar'});}};
    players.push(p);
    return p;
  }
  function tick(){system.currentTick+=4;listeners.run();}
  return {players,create,tick,listeners};
}
test('shared course selection, capacity, exit, range, rejoin and dimension isolation',()=>{
  const {create,players,tick,listeners}=game();
  const a=create(), b=create(32), c=create(-64), d=create(64), e=create(16);
  a.cmd('race_a');
  for(const p of [b,c,d,e]) p.cmd('join');
  tick();
  assert.equal(a.frames.at(-1),'R7:A4545684500459045');
  b.location.x=65; tick();
  assert.equal(a.frames.at(-1),'R7:A4545999900459045');
  listeners.leave({playerId:b.id}); players.splice(1,1); tick();
  assert.equal(a.frames.at(-1),'R7:A4545564500459045');
  a.cmd('race_b'); tick();
  assert.equal(c.frames.at(-1).slice(0,4),'R7:B');
  d.dimension={id:'nether'}; tick();
  assert.equal(d.frames.at(-1),'off');
  assert.equal(a.frames.at(-1).slice(-4),'9999');
  a.cmd('off'); assert.equal(a.frames.at(-1),'off');
});

test('hands-free terrain, held gating and refresh interval',()=>{
  const {create,tick}=game();
  const p=create();
  p.cmd('held'); tick(); assert.equal(p.frames.length,0);
  p.hand='minecraft:compass';
  for(let i=0;i<9;i++) tick();
  assert.equal(p.frames.at(-1),'R7:T4545999999999999'+'g'.repeat(81));
  const n=p.frames.length;
  for(let i=0;i<4;i++) tick();
  assert.equal(p.frames.length,n);
  tick(); assert.equal(p.frames.length,n+1);
  p.hand='minecraft:air'; tick(); assert.equal(p.frames.at(-1),'off');
  p.hand='minecraft:filled_map';tick();assert.equal(p.frames.at(-1).length,101);
  p.cmd('terrain');p.hand=undefined;tick();assert.equal(p.frames.at(-1).length,101);
});
import { preview } from '../addons/radar-lab/tools/preview.mjs';

test('offline course preview switches textures, advances, pauses and scrubs using the BP path',()=>{
  const html=preview();
  const script=html.split('<script>')[1].split('</script>')[0];
  let advance;
  const el=()=>({children:[],append(...items){this.children.push(...items);},setAttribute(k,v){this[k]=v;}});
  const ui={};
  const context={Image:class {style={};},document:{createElement:el,getElementById:id=>ui[id]??=el()},
    setInterval(fn){advance=fn;},matchMedia:()=>({matches:false})};
  vm.runInNewContext(script,context);
  assert.equal(ui.map.children.length,4);
  assert.equal(ui.rows.children.length,4);
  const first=ui.route.src;
  ui.b.onclick();
  assert.notEqual(ui.route.src,first);
  advance();
  assert.equal(ui.scrub.value,4);
  ui.play.onclick();advance();
  assert.equal(ui.scrub.value,4);
  ui.scrub.oninput({target:{value:128}});
  const expected=point('B',128/300).map(v=>Math.round(v*90)).join(' / ');
  assert.equal(ui.rows.children[0].children[2].textContent,expected);
  ui.a.onclick();
  assert.equal(ui.route.src,first);
});
test('server course overrides player requests and supports non-command join',()=>{
  const {create,tick,listeners}=game();
  const p=create(64);
  const set=(message,sourceType='Server')=>listeners.cmd({id:'bwiki:course',sourceType,message});
  set('B 32 0');
  p.isSneaking=true;
  listeners.item({source:p,itemStack:{typeId:'bwiki:radar_lab_test'}});
  tick();
  assert.equal(p.frames.at(-1).slice(0,8),'R7:B6845');
  p.cmd('race_a'); set('A 64 0','Entity'); set('B invalid 0');
  tick();
  assert.equal(p.frames.length,1);
  set('A 64 0');tick();
  assert.equal(p.frames.at(-1).slice(0,8),'R7:A4545');
  set('unlock'); p.cmd('race_b');tick();
  assert.equal(p.frames.at(-1).slice(0,8),'R7:B4545');
});

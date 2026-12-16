import test from 'node:test';
import assert from 'node:assert/strict';
import {terrain,mark,smooth,target,advance} from '../addons/radar-plus/bp/scripts/plus.js';
import {scan} from '../addons/radar-lab/bp/scripts/model.js';
import {accepts,packGuarded,step,modes} from '../addons/hud-bus/bp/scripts/bus.js';
import {view,restore,act,initial,frame} from '../addons/window-lab/bp/scripts/list.js';
import fs from 'node:fs';
import vm from 'node:vm';

test('fixed-size windows cover every ID, retain the selected item and reverse round trip',()=>{
  const s=initial(),ids=[];
  for(let i=0;i<1250;i++){
    const v=view(s);
    assert.equal(v.buffer.length,12);
    assert.equal(frame(v).length,43);
    ids.push(...v.ids);
    if(i<1249) act(s,'next');
  }
  assert.deepEqual(ids,Array.from({length:10000},(_,i)=>i+1));
  s.selected=9993;
  assert.equal(act(s,'reverse').ids.at(-1),s.selected);
  act(s,'reverse');act(s,'refresh');
  assert.equal(s.start,9992);
  assert.deepEqual(restore(JSON.stringify(s)),s);
  assert.deepEqual(restore('not json'),initial());
  s.query='10000';assert.deepEqual(view(s).ids,[10000]);
  s.query='00000';assert.deepEqual(view(s).ids,[]);
  s.query='';act(s,'tab');assert.equal(view(s).n,5000);
});
test('transport schedule, intentional loss, replay and competing title',()=>{
  const table=[];
  for(const mode of modes.slice(0,-1)){
    const s={mode,seq:0,dropped:0}, frames=[];
    for(let i=0;i<400;i++){
      const r=step(s,i);
      if(r.title) frames.push([i,r.title]);
    }
    const data=frames.filter(([,v])=>v.startsWith('V1:'));
    assert.ok(data.every(([,v])=>v.length===27));
    if(mode==='full') assert.equal(data.length,100);
    else assert.ok(data.length<100);
    if(mode==='loss'){
      assert.equal(s.dropped,5);
      assert.equal(data.find(([t])=>t>=40)[0],60);
    }
    if(mode==='collision')assert.equal(frames.find(([t])=>t===42)[1],'Other title');
    if(mode==='stale')assert.equal(data.find(([t])=>t===44)[1],data.find(([t])=>t===36)[1]);
    table.push({mode,frames:frames.length,dropped:s.dropped});
  }
  console.table(table);
});
function receiveGuarded(mode){
  const s={mode,seq:0,dropped:0,generation:7},seen=[];
  let saved='';
  for(let i=0;i<400;i++){
    const {title}=step(s,i);
    if(title&&accepts(saved,title))saved=title;
    seen.push(saved);
  }
  return seen;
}
test('guarded bus ignores replays, follows a new generation and sticks when the generation is reused',()=>{
  const replay=receiveGuarded('guard-stale'),reset=receiveGuarded('guard-reset'),reuse=receiveGuarded('guard-reuse');
  assert.equal(replay[44],replay[40]);
  assert.notEqual(replay[48],replay[40]);
  assert.equal(reset[200].slice(3,8),'ai001');
  assert.equal(reuse[200],reuse[199]);
  assert.ok(accepts(packGuarded(1,999,[]),packGuarded(1,1000,[])));
  assert.ok(!accepts(packGuarded(1,1000,[]),packGuarded(1,999,[])));
});
test('eight nearby viewers share samples and fog stays private',()=>{
  const table=[];
  for(const gap of [0,4,16,36]){
    const users=Array.from({length:8},()=>({seen:new Set()})), cache=new Map();
    let calls=0;
    const dim={id:'a',getTopmostBlock(){calls++;return {typeId:'minecraft:water'};}};
    for(let t=0;t<36;t+=4) users.forEach((u,i)=>terrain(dim,{x:i*gap,z:0},u,cache,t,4,false,false));
    assert.equal(calls,81+7*9*Math.min(9,gap/4));
    assert.equal(terrain(dim,{x:0,z:0},users[0],cache,33,4,false,true).cells.split('w').length-1,21);
    assert.equal(users[1].seen.size,0);
    table.push({gap,base:648,calls});
  }
  console.table(table);
});
test('repeatable movement traces: old samples, unknown cells, failures, layer isolation',()=>{
  const results=[];
  for(const [dx,dz] of [[0,0],[1,0],[1,1],[2,2],[4,4],[8,0]]) {
    const state={seen:new Set()},cache=new Map(),old={},last=new Map();
    let oldAge=0,newAge=0,miss=0,oldMiss=0,t=0;
    const dim={id:'a',getTopmostBlock({x,z}){last.set(x+','+z,t);return {typeId:'minecraft:water'};}};
    const next={id:'a',getTopmostBlock(){return {typeId:'minecraft:water'};}};
    for(let k=-9;k<40;k++) {
      t=(9+k)*4;
      const pos={x:4*Math.round(Math.max(0,k)*dx/4),z:4*Math.round(Math.max(0,k)*dz/4)};
      const previous=scan(dim,pos,old);
      const result=terrain(next,pos,state,cache,t,4,false,false);
      assert.ok(result.reads<=9);
      if(k<0)continue;
      oldMiss=Math.max(oldMiss,previous.split('u').length-1);
      miss=Math.max(miss,result.cells.split('u').length-1);
      newAge=Math.max(newAge,result.oldest);
      for(const c of old.cells) if(c.code!=='u')oldAge=Math.max(oldAge,t-last.get(c.x+','+c.z));
    }
    results.push({dx,dz,oldAge,newAge,oldMiss,miss});
  }
  console.table(results);
  assert.ok(results[1].newAge<results[1].oldAge);
  const p={x:0,y:4,z:0},d={id:'overworld',getBlock({y}){if(y===3)return{typeId:'minecraft:lava'};throw Error();}};
  const c=new Map();
  assert.equal(terrain(d,p,{},c,0,4,true,false).cells[40],'l');
  assert.equal(terrain(d,{...p,y:5},{},c,4,4,true,false).cells[40],'u');
});
test('rotation, edge arrows, interpolation, jump cut and ordered checkpoints',()=>{
  const p={x:0,z:0};
  assert.deepEqual(mark({x:100,z:0},p,128),{pos:[90,45],edge:'a'});
  assert.deepEqual(mark({x:0,z:100},p,128,8).pos,[45,0]);
  assert.deepEqual(smooth(p,{x:20,z:0},.25),{x:5,z:0});
  assert.equal(smooth(p,{x:60,z:0},.25).x,60);
  for(const key of ['A','B']) {
    const r={...p,key},u={passed:0};
    advance(r,u,target(r,1));assert.equal(u.passed,0);
    for(let i=0;i<16;i++){
      const q=target(r,i%8);
      for(let t=0;t<16;t++)assert.equal(mark(q,r,128/.84,t).edge,'x');
      advance(r,u,q);advance(r,u,q);assert.equal(u.passed,i+1);
    }
  }
});
test('Slot Signal records trial labels without acting on the buttons',()=>{
  const src=fs.readFileSync(new URL('../addons/slot-signal/bp/scripts/main.js',import.meta.url),'utf8');
  const h={},tasks=[],text=[];
  const event=k=>({subscribe(fn){h[k]=fn;}});
  const world={afterEvents:Object.fromEntries(['playerLeave','playerInteractWithBlock','itemUse','playerButtonInput'].map(k=>[k,event(k)]))};
  const system={currentTick:0,afterEvents:{scriptEventReceive:event('cmd')},runTimeout(fn,t){tasks.push({fn,t});}};
  const p={id:'p',typeId:'minecraft:player',sendMessage:m=>text.push(m)};
  vm.runInNewContext(src.replace(/^import .*$/gm,''),{world,system,console:{warn(){}}});
  for(const trial of ['jump','sneak','idle','control']){
    h.cmd({id:'bwiki:signal',sourceEntity:p,message:trial});
    if(trial!=='idle')h.playerButtonInput({player:p,button:'Jump',newButtonState:'Pressed'});
    const task=tasks.pop(); assert.equal(task.t,200);task.fn();
    const row=JSON.parse(text.at(-2).split('] ')[1]);
    assert.equal(row.trial,trial);assert.equal(row.expected,trial==='jump'?1:0);
  }
  assert.doesNotMatch(src,/\.(setItem|addItem|transferItem|runCommand|spawnItem)\(/);
});
import {parseCSV,summarize,report} from './field-report.mjs';
test('offline CSV summary excludes failures, unknown values and blank runs from timing metrics',()=>{
 const rows=parseCSV('\uFEFF조건,실제 관찰,판정,시간 ms,기기\r\n"A, B","one\ntwo",통과,0,PC\r\n"A, B",yes,통과,4,PC\r\n"A, B",no,실패,90,PC\r\n"A, B",,보류,,PC\r\n"A, B",,,,PC\r\n"A, B",yes,통과,3,Phone');
 const [g,h]=summarize(rows,'시간 ms');
 assert.equal(g.median,2);assert.equal(g.p95,4);assert.equal(g.skip,1);
 assert.equal(g.empty,1);assert.equal(g.fail,1);assert.equal(g.total,3);
 assert.equal(h.n,1);assert.equal(h.p95,3);
 assert.throws(()=>parseCSV('a,b\nc'));
 new vm.Script(report().split('<script>')[1].split('</script>')[0]);
});

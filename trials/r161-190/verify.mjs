import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {unzipSync,strFromU8} from 'fflate';
import {cases,profiles} from './matrix.mjs';

const bundle=unzipSync(readFileSync(new URL('../../build-preview/vv/VV-Lab.zip',import.meta.url)));
for(const line of strFromU8(bundle['SHA256SUMS.txt']).trim().split('\n')){
  const [hash,name]=line.split('  ');
  assert.equal(createHash('sha256').update(bundle[name]).digest('hex'),hash);
}
const rows=strFromU8(bundle['field.csv']).trim().split(/\r?\n/).slice(1);
const cards=strFromU8(bundle['FIELD.md']);
assert.equal(rows.length,213);
assert.equal(new Set(cases.map(c=>c.key)).size,71);
const uuids=new Set();
let ran=0;
for(const pack of Object.keys(profiles)){
  const files=unzipSync(bundle[pack+'.mcaddon']);
  const read=k=>strFromU8(files[k]);
  const json=k=>JSON.parse(read(k));
  for(const k of Object.keys(files))if(k.endsWith('.json'))json(k);
  const bp=json('bp/manifest.json'),rp=json('rp/manifest.json');
  assert.equal(bp.dependencies[2].uuid,rp.header.uuid);
  for(const {uuid} of [bp.header,rp.header,...bp.modules,...rp.modules]){
    assert(!uuids.has(uuid));uuids.add(uuid);
  }
  assert.equal(Boolean(files['rp/textures/vv/high.hdr']),pack==='hdr');
  for(const k of Object.keys(files).filter(k=>k.startsWith('rp/entity/'))){
    const {identifier,textures,geometry}=json(k)['minecraft:client_entity'].description;
    const name=identifier.split(':')[1];
    assert.equal(json('bp/entities/'+name+'.json')['minecraft:entity'].description.identifier,identifier);
    assert.equal(json('rp/models/entity/'+name+'.geo.json')['minecraft:geometry'][0].description.identifier,geometry.default);
    assert(files['rp/'+textures.default+(name==='high'?'.hdr':'.png')]);
  }
  const events={},pending=new Map(),live=new Set(),errors=[];
  const event=id=>({subscribe:fn=>events[id]=fn});
  let seq=0,forms=0,cam=false,title='',effect=false,fog=false;
  const system={currentTick:0,afterEvents:{scriptEventReceive:event('run')},
    runInterval:fn=>events.update=fn,runTimeout(fn,dt){pending.set(++seq,{fn,at:this.currentTick+dt});return seq},
    clearRun:id=>pending.delete(id)};
  async function step(count){
    while(count--){
      system.currentTick++;
      for(const [id,q] of pending)if(q.at<=system.currentTick){pending.delete(id);q.fn()}
      events.update();await Promise.resolve();
    }
  }
  const p={id:'test',typeId:'minecraft:player',isValid:true,getHeadLocation:()=>({x:0,y:99,z:0}),
    dimension:{id:'world',spawnEntity(id){
      if(!files['bp/entities/'+id.slice(3)+'.json'])throw Error(id);
      const e={isValid:true,setRotation(){},teleport(){},remove(){live.delete(e);e.isValid=false}};
      live.add(e);return e;
    }},camera:{setCamera(){cam=true},clear(){cam=false}},onScreenDisplay:{setTitle:t=>title=t},
    getEffect:()=>effect,addEffect(){effect=true},removeEffect(){effect=false},
    runCommand:s=>fog=s.includes('push'),sendMessage:s=>{if(s.startsWith('VV error'))errors.push(s)}};
  const world={getAllPlayers:()=>[p],afterEvents:{itemUse:event('use'),playerLeave:event('leave'),playerDimensionChange:event('dimension')}};
  class Form{title(){return this}body(){return this}button(){return this}async show(){forms++;return {selection:0}}}
  const code=read('bp/scripts/cases.js').replace('export const','const')+read('bp/scripts/main.js').replace(/^import .*$/gm,'');
  new Function('world','system','ActionFormData','console',code)(world,system,Form,{warn(){}});
  const run=message=>events.run({sourceEntity:p,id:'vv:run',message});
  run('179B');await step(16);assert(!effect);
  run('179B confirm');run('stop');await step(16);assert(!effect);
  run('near');await step(16);run('far');await step(16);
  for(const c of cases.filter(c=>c.profile===pack)){
    assert(cards.includes(c.cmd));
    assert.equal(rows.filter(l=>l.startsWith('R'+c.n+',')&&l.split(',')[3]===c.m).length,3);
    forms=0;run(c.cmd.slice('/scriptevent vv:run '.length));await step(160);
    assert.deepEqual(errors,[]);
    assert.equal(title,'VV:'+c.key);
    assert.equal(forms,c.scene==='form'?1:c.scene==='cycle'?3:0);
    assert.equal(effect,c.scene==='nausea');
    assert.equal(fog,c.scene==='fog');
    assert.equal(cam,!['walk','water','nausea','local'].includes(c.scene));
    if(cam)assert(live.size>0);
    if(c.n===173)assert.equal(live.size,2);
    if(c.n===172)assert.equal(live.size,3);
    if(c.scene==='quad')assert.equal(live.size,5);
    run('stop');assert(!cam&&!effect&&!fog&&!title&&!live.size);
    ran++;
  }
}
assert.equal(ran,71);
const script=strFromU8(bundle['measure.html']).split('<script>')[1].split('</script>')[0];
const width=new Function('document',script+'\nreturn width')({querySelector:()=>({getContext(){}})});
assert.equal(width(Array(30).fill(100)),undefined);
for(const row of [[0,0,0,0,0,100,100,100,100,100],[100,100,100,100,100,0,0,0,0,0]])
  assert(Math.abs(width(row)-.8)<1e-6);
console.log('OK',ran,'simulated commands,',rows.length,'rows,',uuids.size,'UUIDs, edge controls');

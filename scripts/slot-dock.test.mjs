import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import vm from 'node:vm';

const read = path => fs.readFileSync(new URL('../addons/slot-dock/' + path, import.meta.url),'utf8');
const src = read('bp/scripts/main.js');
function setup(replies=[]) {
  const handlers = {}, tasks = [], messages = [], attempts = [];
  const listen = key => ({subscribe(fn) { handlers[key] = fn; }});
  const world = {afterEvents:Object.fromEntries(['itemUse','playerLeave','playerButtonInput','playerInteractWithBlock'].map(k=>[k,listen(k)]))};
  const system = {
    currentTick:0, afterEvents:{scriptEventReceive:listen('cmd')},
    runTimeout(fn,n) { tasks.push([system.currentTick+n,fn]); }
  };
  class ActionFormData {
    title() { return this; }
    body() { return this; }
    button() { return this; }
    show() { attempts.push(system.currentTick); return replies.shift(); }
  }
  vm.runInNewContext(src.replace(/^import .*$/gm,''),{system,world,ActionFormData,console:{warn(){}}});
  const bag = {size:2, getItem(i) { return this[i]; }};
  const player = {id:'p',typeId:'minecraft:player',sendMessage:m=>messages.push(m),getComponent:()=>({container:bag})};
  const start = message=>handlers.cmd({sourceEntity:player,id:'bwiki:dock',message});
  async function advance(end) {
    while (system.currentTick < end) {
      system.currentTick++;
      for (const [tick,fn] of tasks) if(tick===system.currentTick) fn();
      await new Promise(resolve=>setImmediate(resolve));
    }
  }
  return {handlers,player,bag,start,advance,attempts,messages};
}

test('dock observes only its player, reads both snapshots and never opens a form in watch mode',async()=>{
  const r=setup();
  r.start('watch');
  const chest={size:27,getItem(i){return this[i];}};
  r.handlers.playerInteractWithBlock({player:r.player,block:{typeId:'minecraft:chest',getComponent:()=>({container:chest})}});
  for (const player of [{id:'q'},r.player]) r.handlers.playerButtonInput({player,button:'Jump',newButtonState:'Pressed'});
  r.bag[1]={typeId:'stone',amount:1};
  chest[0]={typeId:'glass',amount:3};
  await r.advance(600);
  assert.match(r.messages.at(-1),/timeout busy=0 inputs=1 playerDiff=1 chestDiff=1/);
  assert.deepEqual(r.attempts,[]);
});

const busy = {canceled:true,cancelationReason:'UserBusy'};
test('only explicit form selections count and retries are bounded',async()=>{
  for(const selection of [0,1]) {
    const r=setup([busy,busy,{selection}]);
    r.start('bridge');
    await r.advance(600);
    assert.deepEqual(r.attempts,[100,110,120]);
    assert.ok(r.messages.at(-1).includes('form='+selection+' attempt=120 busy=2'));
  }
  const r=setup(Array(30).fill(busy));
  r.start('bridge');
  await r.advance(600);
  assert.equal(r.attempts.length,30);
  assert.match(r.messages.at(-1),/busy-limit/);
});

test('cancel, leave, restart and late responses do not report a selection',async()=>{
  for(const scenario of ['cancel','leave','restart','timeout']) {
    let resolve;
    const r=setup([new Promise(done=>{resolve=done;})]);
    r.start('bridge');
    await r.advance(101);
    if(scenario==='leave') r.handlers.playerLeave({playerId:'p'});
    if(scenario==='restart') r.start('watch');
    if(scenario==='timeout') await r.advance(600);
    resolve(scenario==='cancel'?{canceled:true,cancelationReason:'UserClosed'}:{selection:0});
    await r.advance(702);
    assert.equal(r.messages.some(s=>s.includes('form=')),false);
    assert.equal(r.attempts.length,1);
  }
});

test('dock adds controls only, with no slot transaction or inventory write',()=>{
  const ui=read('rp/ui/slot_dock.json');
  assert.doesNotMatch(ui,/collection_details|container_items|button\.(slot_|drop|container_|form_button_click)/);
  assert.doesNotMatch(src,/\.(setItem|addItem|swapItems|moveItem|transferItem|runCommand|spawnItem)\(/);
  for(const file of ['inventory_screen','inventory_screen_pocket','chest_screen','pocket_containers']) {
    const {namespace,...targets}=JSON.parse(read('rp/ui/'+file+'.json'));
    for(const panel of Object.values(targets)) {
      const [edit]=panel.modifications;
      assert.equal(edit.array_name,'controls');
      assert.equal(edit.operation,'insert_back');
    }
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { run } from '../addons/hud-sampling/bp/scripts/model.js';
import { simulate } from '../addons/hud-queue/bp/scripts/model.js';

for (const [id, steps, expected] of [['hud-queue',simulate,9],['hud-sampling',run,16]]) {
  test(id + ' launcher handles every menu route, cancel, stop and leave', async () => {
    const src = fs.readFileSync(new URL('../addons/'+id+'/bp/scripts/main.js', import.meta.url),'utf8');
    const events = {}, timers = new Set(), messages = [], frames = [], logs = [];
    let menu, choices;
    const world = { afterEvents: Object.fromEntries(['itemUse','playerLeave'].map(key =>
      [key, {subscribe(fn) { events[key] = fn; }}])) };
    const system = {
      currentTick:0, run:fn=>fn(), clearRun:fn=>timers.delete(fn),
      runInterval(fn, period) { assert.equal(period,1); timers.add(fn); return fn; }
    };
    class ActionFormData {
      labels = [];
      title() { return this; }
      button(label) { this.labels.push(label); return this; }
      async show() {
        menu.push(this.labels);
        const selection = choices.shift();
        return {selection, canceled:selection === undefined};
      }
    }
    vm.runInNewContext(src.replace(/^import .*$/gm,''), {
      steps, system, world, ActionFormData, console:{warn:s=>logs.push(s)}
    });
    const source = {id:'p',sendMessage:s=>messages.push(s),onScreenDisplay:{setActionBar:s=>frames.push(s)}};
    const itemStack = {typeId:'bwiki:'+id.replace('-','_')+'_test'};
    async function use(...args) {
      menu = [];
      choices = args;
      events.itemUse({source,itemStack});
      await new Promise(resolve=>setImmediate(resolve));
    }
    await use();
    await use(0);
    assert.equal(timers.size,0);
    await use(0,0);
    assert.equal(timers.size,1);
    await use();
    assert.equal(timers.size,0);
    await use(0,0);
    events.playerLeave({playerId:source.id});
    assert.equal(timers.size,0);
    const [loads,policies] = menu;
    assert.equal(loads.length*policies.length,expected);
    for (const [i,load] of loads.entries()) for (const [j,policy] of policies.entries()) {
      frames.length = 0;
      await use(i,j);
      assert.equal(timers.size,1);
      for(let t=0;t<400;t++) {
        system.currentTick++;
        for(const fn of timers) fn();
        assert.ok(frames[t].startsWith([policy,load,t,''].join(' ')));
      }
      assert.equal(timers.size,0);
      const line = messages.pop();
      assert.equal(logs.pop(),line);
      const r = JSON.parse(line.slice(line.indexOf('{')));
      assert.equal(r.gameTicks,400);
      assert.equal(r.policy,policy);
      assert.equal(r.load,load);
      if (policy==='ring' && load==='alert') assert.equal(r.minPerChannel,76);
      if (policy==='phased' && load==='miss') assert.equal(r.maxAge,99);
    }
  });
}

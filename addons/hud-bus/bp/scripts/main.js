import {system,world} from '@minecraft/server';
import {guarded,step,modes} from './bus.js';
const PACK_VERSION = "v1.1.0";
const runs=new Map();
function stop(p){
  const s=runs.get(p.id);
  if (!s) return;
  runs.delete(p.id);
  p.onScreenDisplay.setTitle(guarded(s.mode)?'V2:OFF':'V1:OFF',{fadeInDuration:0,stayDuration:2,fadeOutDuration:0});
  if(s.mode==='alerts') p.onScreenDisplay.setActionBar('');
  const line='[Bus] '+JSON.stringify({mode:s.mode,ticks:s.t,titles:s.calls,skipped:s.dropped,chars:s.chars,secondary:s.secondary,elapsedMs:Date.now()-s.started});
  p.sendMessage(line);
  console.warn(line);
}
function start(p,mode) {
  if(!modes.includes(mode)) return;
  stop(p);
  if(mode!=='off') runs.set(p.id,{mode,t:0,seq:0,generation:Math.floor(Date.now()/1000)%676,calls:0,dropped:0,chars:0,secondary:0,started:Date.now()});
  p.sendMessage('HUD Bus '+PACK_VERSION+' '+mode);
}
const last=new Map();
world.afterEvents.itemUse.subscribe(({source:p,itemStack})=>{
  if(itemStack?.typeId!=='bwiki:hud_bus_test') return;
  const i=((last.get(p.id)??-1)+1)%modes.length;
  last.set(p.id,i);start(p,modes[i]);
});
system.afterEvents.scriptEventReceive.subscribe(({id,sourceEntity:p,message})=>{
  if(id==='bwiki:mapref' && p?.typeId==='minecraft:player'){
    const value=message.trim();
    if(!/^(?:-?\d{1,20}_\d{1,10}|control|off)$/.test(value))return;
    stop(p);
    p.onScreenDisplay.setTitle('M1:'+(value==='off'||value==='control'?value:'map/'+value),{fadeInDuration:0,stayDuration:100,fadeOutDuration:0});
    return;
  }
  if(id==='bwiki:bus'&&p?.typeId==='minecraft:player')start(p,message.trim());
});
world.afterEvents.playerLeave.subscribe(({playerId:id})=>{runs.delete(id);last.delete(id);});
system.runInterval(()=>{
  if(!runs.size)return;
  for(const p of world.getAllPlayers()){
    const s=runs.get(p.id);
    if(!s) continue;
    if(s.t===400){stop(p);continue;}
    const r=step(s,s.t++);
    if(r.title){
      const opts={fadeInDuration:0,stayDuration:30,fadeOutDuration:0};
      if(r.subtitle) opts.subtitle=r.subtitle;
      p.onScreenDisplay.setTitle(r.title,opts);
      s.calls++;s.chars+=r.title.length;
    } else if(r.subtitle){p.onScreenDisplay.updateSubtitle(r.subtitle);s.secondary++;}
    else if(r.action){p.onScreenDisplay.setActionBar(r.action);s.secondary++;}
  }
},1);

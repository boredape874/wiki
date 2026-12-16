import {system,world} from '@minecraft/server';
import {encode,point} from './model.js';
import {mark,terrain,target,advance,smooth} from './plus.js';
const PACK_VERSION = "v1.0.0";
const modes=['demo','smooth','rotate','terrain','near','wide','fog','slice','private','stagger','off'];
const users=new Map(),rooms=new Map(),shared=new Map();
let serial=0;
function stop(p){
  if(users.delete(p.id)) p.onScreenDisplay.setTitle(' ',{fadeInDuration:0,stayDuration:1,fadeOutDuration:0});
}
function set(p,mode){
  const d=p.dimension.id,old=users.get(p.id);
  if(mode==='status') return p.sendMessage(old?JSON.stringify({mode:old.mode,reads:old.reads,age:old.age,frames:old.frames,passed:old.passed,seq:old.seq}):'off');
  if(mode==='a'||mode==='b'){
    rooms.set(d,{...p.location,key:mode.toUpperCase()});
    for(const u of users.values()) if(u.dim===d && u.mode==='join') {u.passed=0;u.history.clear();}
    mode='join';
  }
  if(mode==='join'&&!rooms.has(d)) return p.sendMessage('Set course a or b first');
  if(![...modes,'join'].includes(mode)) return;
  stop(p);
  if(mode!=='off') users.set(p.id,{mode,dim:d,phase:serial++%4,seen:new Set(),cache:new Map(),history:new Map(),reads:0,age:0,frames:0,passed:0,seq:0});
  p.sendMessage('Radar Plus '+PACK_VERSION+' '+mode);
}
world.afterEvents.itemUse.subscribe(({source,itemStack})=>{
  if(itemStack?.typeId==='bwiki:radar_plus_test') set(source,source.isSneaking?'join':modes[modes.indexOf(users.get(source.id)?.mode)+1]);
});
system.afterEvents.scriptEventReceive.subscribe(({sourceEntity:p,id,message})=>{
  if(id==='bwiki:plus' && p?.typeId==='minecraft:player') set(p,message.trim());
});
world.afterEvents.playerLeave.subscribe(({playerId})=>users.delete(playerId));
function draw(p,s,t,group){
  const mode=s.mode;
  const demo=['demo','smooth','rotate'].includes(mode);
  const race=mode==='join';
  const moving=race||mode==='smooth'||mode==='rotate';
  if(!moving && t%4!==(mode==='stagger'?s.phase:0)) return;
  let center={x:0,z:0},width=128/.84,key='A',turn=0,cells='',points=[],rank=0;
  if(demo) {
    turn=mode==='rotate'?Math.floor(t/20)%16:0;
    for(let i=0;i<3;i++){
      const sample=tick=>{
        const [x,z]=point('A',tick/240+i*.23);
        return {x:128*(x-.5),z:128*(z-.5)};
      };
      const base=t-t%4;
      points.push(moving?smooth(sample(base-4),sample(base),t%4/4):sample(base));
    }
    points.push({x:130,z:0});
  } else if(race) {
    center=rooms.get(s.dim); key=center.key;
    // Yaw 0 faces south. Rotate both the image and markers in the same 16 steps.
    turn=((Math.round((180-p.getRotation().y)/22.5)%16)+16)%16;
    const peers=group.filter(o=>o.id!==p.id);
    const next=target(center,s.passed%8);
    const live=new Set();
    for(const o of [p,...peers.slice(0,2)]){
      live.add(o.id);
      let h=s.history.get(o.id);
      if(!h || t%4===0){h={a:h?.b??o.location,b:o.location};s.history.set(o.id,h);}
      points.push(smooth(h.a,h.b,t%4/4));
    }
    for(const id of s.history.keys()) if(!live.has(id)) s.history.delete(id);
    points[3]=next;
    rank=group.findIndex(o=>o.id===p.id)+1;
  } else {
    const step=mode==='near'?2:mode==='wide'?8:4;
    const r=terrain(p.dimension,p.location,s,mode==='private'?s.cache:shared,t,step,mode==='slice',mode==='fog');
    key='T';width=9*step;center=r.center;cells=r.cells;
    s.reads+=r.reads;s.age=Math.max(s.age,r.oldest);
    points=[p.location];
  }
  const dots=Array.from({length:4},(_,i)=>mark(points[i],center,width,turn));
  const frame=encode(key,dots.map(d=>d.pos),cells)+(key==='T'?'':'abcdefghijklmnop'[turn]+dots.map(d=>d.edge).join(''));
  if(s.last!==frame || t-s.sent>=20){
    p.onScreenDisplay.setTitle(frame,{fadeInDuration:0,stayDuration:35,fadeOutDuration:0});
    s.last=frame;s.sent=t;s.frames++;
  }
  if(race && t%10===0) p.onScreenDisplay.setActionBar('Rank '+rank+'/'+group.length+'   Lap '+(1+Math.floor(s.passed/8))+'   CP '+(1+s.passed%8)+'/8   XZ '+Math.round(points[3].x)+','+Math.round(points[3].z));
  s.seq++;
}
system.runInterval(()=>{
  const t=system.currentTick,groups=new Map(),players=world.getAllPlayers();
  for(const p of players){
    const s=users.get(p.id);
    if(!s) continue;
    if(p.dimension.id!==s.dim){stop(p);continue;}
    if(s.mode==='join'){
      advance(rooms.get(s.dim),s,p.location);
      if(!groups.has(s.dim)) groups.set(s.dim,[]);
      groups.get(s.dim).push(p);
    }
    if(t%100===0) for(const [k,v] of s.cache) if(t-v.at>100) s.cache.delete(k);
  }
  for(const group of groups.values()) group.sort((a,b)=>users.get(b.id).passed-users.get(a.id).passed || a.id.localeCompare(b.id));
  if(t%100===0) for(const [k,v] of shared) if(t-v.at>100) shared.delete(k);
  for(const p of players) {
    const s=users.get(p.id);
    if(s) try{draw(p,s,t,groups.get(s.dim));}catch(e){stop(p);console.warn('[Radar Plus] '+e);}
  }
},1);

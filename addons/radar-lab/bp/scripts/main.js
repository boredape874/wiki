import { system, world } from "@minecraft/server";
import { project, point, scan, encode } from "./model.js";
import { draw, hide } from "./display.js";

const PACK_VERSION = "v1.0.0";
const item = "bwiki:radar_lab_test";
const modes = ["demo_a","demo_b","terrain","held","off"];
const viewers = new Map();
const rooms = new Map();
const interval = 4;

function stop(p) {
  const s=viewers.get(p.id);
  if (s?.shown) hide(p);
  viewers.delete(p.id);
}
function start(p, mode) {
  const dim=p.dimension.id;
  if (mode==="status") {
    const s=viewers.get(p.id);
    p.sendMessage("[Radar] "+ (s ? s.mode+" frames="+s.frames+" reads="+s.reads+" unknown="+s.unknown+" payload="+s.last : "off"));
    return;
  }
  if (mode==="join" && !rooms.has(dim)) return p.sendMessage("[Radar] Start race_a or race_b first");
  if (mode==="race_a" || mode==="race_b") {
    if (rooms.get(dim)?.locked) return p.sendMessage("[Radar] Course set by server. Use join.");
    rooms.set(dim,{key:mode.endsWith("a")?"A":"B",x:p.location.x,z:p.location.z});
    mode="join";
  }
  if (![...modes,"join"].includes(mode)) return;
  const old=viewers.get(p.id);
  const peers=old?.dim===dim && old.mode===mode ? old.peers : [];
  stop(p);
  if (mode!=="off") viewers.set(p.id,{mode,dim,frames:0,reads:0,unknown:0,cache:{},peers});
  const room=rooms.get(dim);
  p.sendMessage("[Radar "+PACK_VERSION+"] "+mode+(mode==="join"?" "+room.key+" center "+room.x.toFixed(1)+","+room.z.toFixed(1):""));
}
world.afterEvents.itemUse.subscribe(({source,itemStack})=>{
  if (itemStack?.typeId!==item) return;
  if (source.isSneaking) return start(source,"join");
  const index=modes.indexOf(viewers.get(source.id)?.mode);
  start(source,modes[index+1]);
});
system.afterEvents.scriptEventReceive.subscribe(({id,sourceEntity:p,message,sourceType})=>{
  if(id==="bwiki:course" && sourceType==="Server") {
    const [course,x,z,extra]=message.trim().split(/\s+/);
    const dim=world.getDimension("overworld").id;
    if (course==="unlock" && x===undefined) {
      const room=rooms.get(dim);
      if(room) room.locked=false;
      return;
    }
    if(!["A","B"].includes(course) || extra!==undefined ||
        ![x,z].every(v=>Number.isFinite(Number(v)) && Math.abs(Number(v))<=30000000)) {
      console.warn("[Radar] scriptevent bwiki:course A 0 0");
      return;
    }
    rooms.set(dim,{key:course,x:Number(x),z:Number(z),locked:true});
    return;
  }
  if(id==="bwiki:radar" && p?.typeId==="minecraft:player") start(p,message.trim());
});
world.afterEvents.playerLeave.subscribe(({playerId})=>viewers.delete(playerId));

function update(p,s,players) {
  if (s.dim!==p.dimension.id) return stop(p);
  const held=s.mode==="held";
  if (held) {
    const hand=p.getComponent("minecraft:inventory")?.container?.getItem(p.selectedSlotIndex)?.typeId;
    if (![item,"minecraft:compass","minecraft:filled_map"].includes(hand)) {
      if(s.shown) hide(p);
      s.shown=false;
      return;
    }
  }
  const demo=s.mode.startsWith("demo");
  const race=s.mode==="join";
  const room=rooms.get(s.dim);
  const key=race?room.key:demo?(s.mode==="demo_a"?"A":"B"):"T";
  const pos=p.location;
  const center=race?room:{x:Math.round(pos.x/4)*4,z:Math.round(pos.z/4)*4};
  const width=race?128:36;
  let cells="", dots;
  if (demo) {
    dots=[0,1,2,3].map(i=>point(key,(system.currentTick*(1+i*.06))/300+i*.21).map(v=>Math.round(v*90)));
  } else {
    const peers=players.filter(o=>o.id!==p.id && o.dimension.id===s.dim &&
      viewers.get(o.id)?.dim===s.dim && (race?viewers.get(o.id).mode==="join":viewers.get(o.id).mode==="terrain"));
    const byId=new Map(peers.map(o=>[o.id,o]));
    for (let i=0;i<3;i++) if (!byId.has(s.peers[i])) {
      s.peers[i]=peers.find(o=>!s.peers.includes(o.id))?.id;
    }
    dots=[p,...s.peers.map(id=>byId.get(id))].map(o=>project(o?.location,center,width));
    if(!race) {
      cells=scan(p.dimension,center,s.cache);
      s.reads+=9;
      s.unknown=cells.split('u').length-1;
    }
  }
  const frame=encode(key,dots,cells);
  if(s.shown && s.last===frame && system.currentTick-s.sent<20) return;
  draw(p,key,dots,frame);
  s.last=frame;
  s.sent=system.currentTick;
  s.shown=true;
  s.frames++;
}
system.runInterval(()=>{
  const players=world.getAllPlayers();
  for(const p of players) {
    const s=viewers.get(p.id);
    if(!s) continue;
    try {update(p,s,players);}
    catch(e) {viewers.delete(p.id); console.warn("[Radar] "+e);}
  }
},interval);

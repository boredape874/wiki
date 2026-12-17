import {world,system} from '@minecraft/server';
import {ActionFormData} from '@minecraft/server-ui';
import {cases,pack} from './cases.js';

const active=new Map(), points=new Map(), queued=new Map();
const shift=(p,x,y,z)=>({x:p.x+x,y:p.y+y,z:p.z+z});
function stop(p){
  const s=active.get(p.id);
  if(!s)return;
  active.delete(p.id);
  for(const e of s.entities)if(e.isValid)e.remove();
  if(!p.isValid)return;
  if(s.camera)p.camera.clear();
  if(s.fog)p.runCommand('fog @s remove vv_lab');
  if(s.effect)p.removeEffect('nausea');
  p.onScreenDisplay.setTitle('',{fadeInDuration:0,stayDuration:1,fadeOutDuration:0});
}
function log(p,msg){
  console.warn('[VV] '+JSON.stringify({tick:system.currentTick,pack,id:p.id,at:p.location,msg}));
}
async function form(p,s,count){
  if(active.get(p.id)!==s)return;
  const r=await new ActionFormData().title('VV '+s.row.key+' / '+count)
    .body('RGB   Aa 123   흰색 경계').button('§cRED    §aGREEN    §9BLUE','textures/vv/chart').show(p);
  if(active.get(p.id)!==s)return;
  log(p,r.cancelationReason??'button');
  if(count>1)system.runTimeout(()=>form(p,s,count-1).catch(console.warn),40);
}
function start(p,input){
  const [key,ok]=input.trim().split(/\s+/);
  if(key==='stop'){stop(p);return}
  if(key==='near'||key==='far'){
    const pair=points.get(p.id)??{};
    pair[key]={pos:p.getHeadLocation(),dim:p.dimension.id};
    points.set(p.id,pair);
    log(p,key);p.sendMessage('VV saved '+key);return;
  }
  const row=cases.find(c=>c.key===key);
  if(!row){p.sendMessage('VV '+pack+' / 161A, near, far, stop');return}
  if(row.profile!==pack){p.sendMessage('VV required pack = '+row.profile);return}
  const t=row.scene;
  if(t==='nausea'&&(ok!=='confirm'||p.getEffect('nausea'))){
    p.sendMessage('VV 179B skipped');return;
  }
  stop(p);
  const mark=points.get(p.id)?.[t];
  if(['near','far'].includes(t)&&mark?.dim!==p.dimension.id){
    p.sendMessage('Save /scriptevent vv:run '+t+' first');return;
  }
  const a=mark?.pos??p.getHeadLocation();
  const s={row,entities:[],tick:system.currentTick};
  active.set(p.id,s);
  function add(name,x,y,z){
    const e=p.dimension.spawnEntity('vv:'+name,shift(a,x,y,z));
    s.entities.push(e);
    e.setRotation({x:0,y:0});
    return e;
  }
  log(p,{key,cameraOrigin:a});
  if(!['walk','water','local','nausea'].includes(t)){
    p.camera.setCamera('minecraft:free',{location:a,facingLocation:shift(a,0,0,8)});
    s.camera=true;
    if(t==='depth'||t==='fog'){
      for(const [x,z] of [[-4,6],[0,12],[9,18]])add('target',x,0,z);
    }else if(t==='lamp'||t==='hdr')add(t==='hdr'?'high':'lamp',0,0,8);
    else add('chart',0,0,8);
    if(t==='fog'){p.runCommand('fog @s push vv:short vv_lab');s.fog=true}
    if(['glass','double','quad','flat','slope','smooth','rough','grain','cells','drift'].includes(t)){
      for(let i=0;i<({double:2,quad:4}[t]??1);i++){
        const e=add(t==='drift'?'grain':t,0,0,1.3+.08*i);
        if(t==='drift'){s.grain=e;s.origin=a}
      }
    }
  }
  if(row.n===187||row.n===172||['motion','cells','source','water'].includes(t)){
    s.stripe=add('stripe',0,0,7);
    s.origin=a;
  }
  if(t==='nausea'){
    p.addEffect('nausea',160,{amplifier:0,showParticles:false});s.effect=true;
  }
  p.onScreenDisplay.setTitle('VV:'+key,{fadeInDuration:0,stayDuration:2400,fadeOutDuration:0});
  if(t==='form'||t==='cycle')system.runTimeout(()=>form(p,s,t==='cycle'?3:1).catch(console.warn),60);
}
function run(p,arg){
  if(!p.isValid)return;
  try{start(p,arg)}catch(e){stop(p);p.sendMessage('VV error '+e);console.warn(String(e))}
}
system.afterEvents.scriptEventReceive.subscribe(e=>{
  const p=e.sourceEntity;
  if(e.id==='vv:run'&&p?.typeId==='minecraft:player'){
    const arg=e.message, id=p.id;
    if(queued.has(id))system.clearRun(queued.get(id));
    queued.delete(id);
    if(arg.trim()==='stop')run(p,'stop');
    else queued.set(id,system.runTimeout(()=>{queued.delete(id);run(p,arg)},15));
  }
});
world.afterEvents.itemUse.subscribe(({source:p,itemStack})=>{
  if(itemStack.typeId!=='vv:launcher')return;
  const rows=['stop','near','far',...cases.filter(c=>c.profile===pack&&c.scene!=='nausea').map(c=>c.key)];
  const menu=new ActionFormData().title('VV '+pack);
  for(const key of rows)menu.button(key+' '+(cases.find(c=>c.key===key)?.action??''));
  menu.show(p).then(r=>{if(!r.canceled)run(p,rows[r.selection])}).catch(console.warn);
});
system.runInterval(()=>{
  for(const p of world.getAllPlayers()){
    const s=active.get(p.id);
    if(!s)continue;
    const dt=system.currentTick-s.tick;
    if(dt>=2400){stop(p);continue}
    if(dt===160)s.effect=false;
    if(s.stripe?.isValid)s.stripe.teleport(shift(s.origin,2.4*Math.sin(dt*Math.PI/40),0,7));
    if(s.grain?.isValid)s.grain.teleport(shift(s.origin,.12*Math.sin(dt*.2),0,1.3));
  }
},1);
world.afterEvents.playerLeave.subscribe(({playerId:id})=>{
  for(const e of active.get(id)?.entities??[])if(e.isValid)e.remove();
  active.delete(id);points.delete(id);
});
world.afterEvents.playerDimensionChange.subscribe(({player})=>stop(player));

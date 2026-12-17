import {system,world} from '@minecraft/server';
import {ActionFormData} from '@minecraft/server-ui';
import {config as c} from './config.js';
import * as lab from './GROUP.js';

const sessions=new Map();
function modes(n){
  if(c.lock)return c.tag==='overlay-pass-repeat'?'BC':c.lock.mode;
  return ({104:'AC',133:'A',151:'A',152:'A',156:'A',157:'A'})[n]||c.variants[n]||'AB';
}
const allowed=n=>c.lock?n===c.lock.n:c.ids.includes(n);
function stop(id,reason){
  const s=sessions.get(id);
  if(!s)return;
  sessions.delete(id);
  try{s.cleanup?.()}catch(e){s.log('cleanup_error',String(e))}
  s.log('end',{reason,calls:s.calls,chars:s.chars,elapsed:Date.now()-s.start});
  if(s.p.isValid){
    if(s.calls)s.p.onScreenDisplay.setTitle(s.n===107?'V2:OFF':'RT:off',{fadeInDuration:0,stayDuration:1,fadeOutDuration:0});
    s.p.sendMessage('RT '+s.key+' '+reason+' titles='+s.calls);
  }
}
async function menu(p){
  const ns=c.ids.filter(allowed);
  const q=await ns.reduce((f,n)=>f.button('R'+n),new ActionFormData().title('RT '+c.tag)).show(p);
  if(q.canceled)return;
  const n=ns[q.selection],opts=[...modes(n)];
  const r=await opts.reduce((f,m)=>f.button('R'+n+' '+m),new ActionFormData().title('RT mode')).show(p);
  if(!r.canceled)launch(p,n+' '+opts[r.selection]);
}
function launch(p,text){
  const [arg,m='A',...args]=text.trim().split(/\s+/);
  if(arg==='stop'){stop(p.id,'stop');return}
  if(arg==='menu'){menu(p).catch(e=>p.sendMessage(String(e)));return}
  if(arg==='cleanup'){lab.cleanup?.(p);return}
  const n=Number(arg);
  if(!allowed(n)||m.length!==1||!modes(n).includes(m))return p.sendMessage('Wrong kit/mode: '+c.tag);
  stop(p.id,'replaced');
  const id=p.id, key=n+m,run=Date.now();
  const s={p,n,m,key,args,id,start:run,calls:0,chars:0,t:0,limit:600,
    active:()=>sessions.get(id)===s,
    log:(event,data)=>console.warn('RT '+JSON.stringify({kit:c.tag,key,run,id,t:s.t,tick:system.currentTick,event,data})),
    send(value,duration=660){
      if(!s.active())return;
      if(value.startsWith(s.key))value='R'+value;
      p.onScreenDisplay.setTitle(value,{fadeInDuration:0,fadeOutDuration:0,stayDuration:duration});
      s.calls++;s.chars+=value.length;
    },
    end:why=>{if(s.active())stop(id,why)},
    fail:e=>{s.log('error',String(e));s.end('error')}
  };
  p.sendMessage('RT '+c.tag+' '+key+' '+run);
  sessions.set(id,s);
  s.log('start',args);
  try{Promise.resolve(lab.start(s,sessions)).catch(s.fail)}catch(e){s.fail(e)}
}
system.runInterval(()=>{
  for(const s of sessions.values()){
    try{
      if(!s.p.isValid){s.end('left');continue}
      if(s.t>=s.limit){s.end('timeout');continue}
      lab.tick?.(s);
      s.t++;
    }catch(e){s.fail(e)}
  }
},1);
world.afterEvents.playerLeave.subscribe(e=>stop(e.playerId,'leave'));
world.afterEvents.itemUse.subscribe(({source,itemStack})=>{
  if(itemStack?.typeId==='rt:launcher')system.run(()=>launch(source,sessions.has(source.id)?'stop':'menu'));
});
system.afterEvents.scriptEventReceive.subscribe(e=>{
  if(e.id==='rt:go'&&e.sourceEntity?.typeId==='minecraft:player'){
    const p=e.sourceEntity,msg=e.message;
    system.runTimeout(()=>{if(p.isValid)launch(p,msg)},msg==='stop'?1:12);
  }
});
lab.listen?.(sessions);
system.run(()=>console.warn('RT ready '+c.tag+' 1.0.0'));

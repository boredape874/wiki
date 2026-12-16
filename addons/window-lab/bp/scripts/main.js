import {system,world} from '@minecraft/server';
import {ActionFormData,ModalFormData} from '@minecraft/server-ui';
import {view,act,frame,restore,initial} from './list.js';
const PACK_VERSION = "v1.0.0";
const key='bwiki:window_lab_v1',busy=new Set(),live=new Set();
const tasks=new Map();
function halt(id){if(tasks.has(id)){system.clearRun(tasks.get(id));tasks.delete(id);}}
const load=p=>restore(p.getDynamicProperty(key));
const save=(p,s)=>p.setDynamicProperty(key,JSON.stringify(s));
const ops=['prev','next','up','down','home','end','reverse','tab','search','refresh','live','reset','close'];
function display(p,s) {
  live.add(p.id);
  p.onScreenDisplay.setTitle(frame(view(s)),{fadeInDuration:0,stayDuration:600,fadeOutDuration:0});
  p.sendMessage('[Window] start='+s.start+' selected='+s.selected+' revision='+s.revision);
}
function end(p){halt(p.id);if(live.delete(p.id))p.onScreenDisplay.setTitle('W1:OFF',{fadeInDuration:0,stayDuration:2,fadeOutDuration:0});}
async function open(p){
  let s=load(p);
  while(true){
    const start=Date.now(),v=view(s);
    save(p,s);
    const form=new ActionFormData().title('Window '+PACK_VERSION+' / '+v.n)
      .body((s.tab?'Even':'All')+' • '+(s.desc?'DESC':'ASC')+' • '+(s.query||'*')+
        ' • rows '+(v.ids.length?s.start+1:0)+'-'+(s.start+v.ids.length)+' • selected '+s.selected+' • rev '+s.revision);
    for(const id of v.ids)form.button((id===s.selected?'* ':'')+'Item '+id+'  / '+((id+s.revision)%100));
    for(const op of ops)form.button(op);
    const built=Date.now()-start;
    const r=await form.show(p);
    if(r.canceled)return;
    const id=v.ids[r.selection],op=ops[r.selection-v.ids.length];
    console.warn('[Window] '+JSON.stringify({start:s.start,rows:v.ids.length,built,id,op}));
    if(id) s.selected=id;
    else if(op==='search'){
      const a=await new ModalFormData().title('Search ID').textField('Digits only','Empty = all').show(p);
      if(!a.canceled){
        const q=a.formValues?.[0]??'';
        if(/^\d{0,5}$/.test(q)){s.query=q;s.start=0;}
        else p.sendMessage('Use up to five digits');
      }
    }else if(op==='live'){display(p,s);return;}
    else if(op==='reset')s=initial();
    else if(op==='close'||!op)return;
    else act(s,op);
    view(s);save(p,s);
    await new Promise(done=>system.run(done));
  }
}
world.afterEvents.itemUse.subscribe(({source:p,itemStack})=>{
  if(itemStack?.typeId!=='bwiki:window_lab_test'||busy.has(p.id))return;
  if(live.has(p.id)){end(p);return;}
  busy.add(p.id);
  system.run(()=>open(p).catch(e=>console.warn(String(e))).finally(()=>busy.delete(p.id)));
});
system.afterEvents.scriptEventReceive.subscribe(({sourceEntity:p,id,message:m})=>{
  if(p?.typeId!=='minecraft:player'||id!=='bwiki:window'||busy.has(p.id))return;
  halt(p.id);
  if(m==='off'){live.add(p.id);return end(p);}
  if(!ops.includes(m)&&m!=='auto')return;
  const s=m==='reset'?initial():load(p);
  if(m==='auto'){
    display(p,s);
    let n=0;
    const task=system.runInterval(()=>{
      if(!live.has(p.id)||busy.has(p.id)||++n>40){halt(p.id);return;}
      act(s,'down');display(p,s);save(p,s);
    },5);
    tasks.set(p.id,task);
    return;
  }
  act(s,m);save(p,s);display(p,s);
});
world.afterEvents.playerLeave.subscribe(({playerId:id})=>{halt(id);live.delete(id);busy.delete(id);});

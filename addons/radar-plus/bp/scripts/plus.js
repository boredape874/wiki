import {classify, point} from './model.js';

export function rotate(x,z,turn) {
  const angle=turn*Math.PI/8, c=Math.cos(angle), s=Math.sin(angle);
  return [x*c-z*s,x*s+z*c];
}
export function mark(loc,center,width,turn=0) {
  if(!loc) return {pos:null,edge:'x'};
  const [x,z]=rotate(loc.x-center.x,loc.z-center.z,turn);
  const factor=Math.max(Math.abs(x),Math.abs(z))/(width/2);
  const scale=90/width/Math.max(1,factor);
  const edge=factor<=1?'x':'abcdefgh'[(Math.round(Math.atan2(z,x)*4/Math.PI)+8)%8];
  return {pos:[x,z].map(v=>Math.round(45+scale*v)),edge};
}
export function smooth(a,b,t) {
  if(!a || !b || Math.hypot(a.x-b.x,a.z-b.z)>38.4) return b;
  return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};
}
export function target(room,index) {
  const [u,v]=point(room.key,index/8);
  return {x:room.x+(u-.5)*128,z:room.z+(v-.5)*128};
}
export function advance(room,s,pos) {
  const p=target(room,s.passed%8);
  if(Math.hypot(p.x-pos.x,p.z-pos.z)<=6) s.passed++;
}
export function terrain(d,p,state,shared,tick,step,layer,fog,budget=9) {
  const x=Math.round(p.x/step)*step,z=Math.round(p.z/step)*step;
  const y=layer?Math.floor(p.y)-1:'top';
  const rows=[];
  for(let i=0;i<81;i++){
    const dx=i%9-4,dz=Math.floor(i/9)-4;
    const a=x+dx*step,b=z+dz*step;
    const key=[d.id,a,b,y].join('/');
    const dist=dx*dx+dz*dz;
    if(fog && dist<=6) state.seen.add(key);
    const covered=fog && !state.seen.has(key);
    rows.push({key,a,b,dist,covered,entry:shared.get(key)});
  }
  const pending=rows.filter(r=>!r.covered && (!r.entry || tick-r.entry.at>=36));
  pending.sort((a,b)=>(a.entry?.at??-1)-(b.entry?.at??-1) || a.dist-b.dist);
  let reads=0;
  for(const r of pending.slice(0,budget)){
    let code='u';
    try {
      const block=layer?d.getBlock({x:r.a,y,z:r.b}):d.getTopmostBlock({x:r.a,z:r.b});
      if(block && !block.isAir) code=classify(block.typeId);
    } catch { /* unloaded columns remain unknown */ }
    shared.set(r.key,{at:tick,code}); reads++;
  }
  if(fog && state.seen.size>4096) for(const k of state.seen){state.seen.delete(k);if(state.seen.size<=3072) break;}
  return {center:{x,z},reads,cells:rows.map(r=>r.covered?'u':shared.get(r.key)?.code??'u').join(''),
    oldest:Math.max(0,...rows.filter(r=>!r.covered).map(r=>tick-(shared.get(r.key)?.at??tick)))};
}

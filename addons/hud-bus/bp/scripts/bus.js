export const keys=['hp','mp','quest','party','coins','x','z'];
export const modes=['full','dirty','loss','stale','collision','split','alerts','off'];
export function sample(t) {
  const b=Math.floor(t/20);
  return [100-5*(b%11), (b*13)%101, Math.floor(b/3), 1+b%4,
    10+Math.min(90,Math.floor(t/2)), 10+(b*7)%80, 10+(b*11)%80];
}
export const pack=(seq,values)=>'V1:'+ [seq%1000,...values].map(n=>String(n).padStart(3,'0')).join('');
export function step(s,t) {
  const data=sample(t), mode=s.mode;
  if(mode==='collision' && t===42) return {title:'Other title'};
  if(mode==='split' && t%20===10) return {subtitle:'S'+t};
  if(mode==='alerts' && t%20===10) return {action:'Quest '+data[2]};
  if(t%4) return {};
  const body=data.join('/');
  if(mode!=='full' && body===s.body && t-s.sent<20) return {};
  s.body=body; s.sent=t;
  const title=pack(++s.seq,data);
  if(mode==='loss' && t>=40 && t<60){s.dropped++;return {};}
  if(mode==='stale' && t===44) return {title:s.previous};
  s.previous=s.latest;
  s.latest=title;
  return {title,subtitle:mode==='split'?'S'+t:undefined};
}

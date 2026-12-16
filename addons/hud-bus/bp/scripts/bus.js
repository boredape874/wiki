export const keys=['hp','mp','quest','party','coins','x','z'];
export const modes=['full','dirty','loss','stale','collision','split','alerts','guard-stale','guard-reset','guard-reuse','off'];
export function sample(t) {
  const b=Math.floor(t/20);
  return [100-5*(b%11), (b*13)%101, Math.floor(b/3), 1+b%4,
    10+Math.min(90,Math.floor(t/2)), 10+(b*7)%80, 10+(b*11)%80];
}
const digits=(seq,values)=>[seq%1000,...values].map(n=>String(n).padStart(3,'0')).join('');
const letter=n=>String.fromCharCode(97+n%26);
export const guarded=mode=>mode.startsWith('guard-');
export const pack=(seq,values)=>'V1:'+digits(seq,values);
export const packGuarded=(generation,seq,values)=>'V2:'+letter(Math.floor(generation/26))+letter(generation)+digits(seq,values);
export function accepts(saved,raw) {
  if(!raw.startsWith('V2:')) return false;
  if(raw.slice(0,5)!==saved.slice(0,5)) return true;
  const delta=raw.slice(5,8)-saved.slice(5,8);
  return (delta>0&&delta<500)||delta<-500;
}
export function step(s,t) {
  const data=sample(t), mode=s.mode;
  if(mode==='collision' && t===42) return {title:'Other title'};
  if(mode==='split' && t%20===10) return {subtitle:'S'+t};
  if(mode==='alerts' && t%20===10) return {action:'Quest '+data[2]};
  if(t%4) return {};
  const body=data.join('/');
  if(mode!=='full' && body===s.body && t-s.sent<20) return {};
  s.body=body; s.sent=t;
  if((mode==='guard-reset'||mode==='guard-reuse') && t===200) s.seq=0;
  if(mode==='guard-reset' && t===200) s.generation++;
  const seq=++s.seq;
  const title=guarded(mode)?packGuarded(s.generation,seq,data):pack(seq,data);
  if(mode==='loss' && t>=40 && t<60){s.dropped++;return {};}
  if((mode==='stale'||mode==='guard-stale') && t===44) return {title:s.previous};
  s.previous=s.latest;
  s.latest=title;
  return {title,subtitle:mode==='split'?'S'+t:undefined};
}

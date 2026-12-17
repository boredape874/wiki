import {signature,signal,guard,digits,decode} from './model.js';
import {packGuarded,sample} from './bus.js';
export function start(s,sessions){
  s.limit=s.n===125?1200:200;
  // Separate runs by generation so the previous latch cannot poison the next control.
  s.base=(Math.floor(Date.now()/1000)%338)*2;
  s.mark=s.args[0]||String(1+[...sessions.keys()].indexOf(s.id));
}
export function tick(s){
  const {n,m,t,key}=s;
  let x=signal(n,m,t),text=key+digits(x);
  if(n===101){
    const k=signature(x);
    if((m==='B'&&k===s.prev)||(m==='C'&&t%5))return;
    s.prev=k;
  }
  if(n===107){
    const pair=guard(m,t/20);
    if(!pair)return;
    text=packGuarded(s.base+pair[0],pair[1],sample(t));s.log('guard',text);
  }
  if(n===114){
    if(t%10)return;
    const num=(t/10)%8,flags=[num&1,(num>>1)&1,num>>2];
    const raw=m==='C'?String(num):flags.join(m==='A'?'':'/');
    s.log('decode',{raw,values:decode(raw,m)});
    text=key+raw;
  }
  if(n===121)text=key+(m==='B'?s.mark:'common')+'/'+Math.floor(t/20);
  if(n===125){
    if(t&&(m==='A'||t%40))return;
    text=key+s.start;
  }
  if(text!==s.last||n===125){s.send(text,1300);s.last=text}
}

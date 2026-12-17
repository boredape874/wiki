import {world,system} from '@minecraft/server';
import {stamp} from './model.js';
const cache=new Map();
function invalidate({block}){
  const {x,z}=block.location;
  cache.delete(stamp(block.dimension.id,x,z));
}
export function listen(){
  world.afterEvents.playerBreakBlock.subscribe(invalidate);
  world.afterEvents.playerPlaceBlock.subscribe(invalidate);
}
export function start(s){
  s.limit=1200;s.mine=new Map();s.reads=0;s.hit=0;s.invalid=0;
  s.cleanup=()=>s.log('summary',{reads:s.reads,hit:s.hit,invalid:s.invalid});
  if(s.n<123){
    if(!s.args.length||s.args.length>64||s.args.some(x=>!/^[-]?\d{1,20}$/.test(x))){
      s.p.sendMessage('Supply numeric map IDs after mode. Book control only.');s.send('M1:control');return;
    }
    s.maps=s.args;s.limit=Math.max(1200,s.args.length*40+120);s.send('M1:control',s.limit+10);
  }
}
export function tick(s){
  const {p,t,m,n}=s;
  if(n<123){
    if(!s.maps)return;
    if(n===106&&m==='B'&&t===200)s.send('M1:control');
    if((n===105&&t>=40&&!(t%40)&&t<=40*(s.maps.length+1))||t===40||(n===106&&m==='B'&&t===220)){
      const id=s.maps[(t/40-1)%s.maps.length]||s.maps[0];
      s.send('M1:map/'+id+'_0',s.limit);s.log('map',id);
    }
    return;
  }
  if(t%4)return;
  const d=p.dimension,db=m==='B'?cache:s.mine,now=system.currentTick;
  if(db.size>4096)db.clear();
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const x=Math.floor(p.location.x)+i,z=Math.floor(p.location.z)+j,key=stamp(d.id,x,z);
    let v=db.get(key);
    if(!v||now-v.at>=36){
      try{
        const b=d.getTopmostBlock({x,z});
        v={at:now,y:b?.y,type:b?.typeId||'empty'};db.set(key,v);s.reads++;
      }catch(e){s.invalid++;s.log('unloaded',[key,String(e)]);continue}
    }else s.hit++;
    if(n===124&&j===0&&i===1)s.log('east',{key,...v,now});
  }
  if(!(t%20))s.log('counts',[s.reads,s.hit,s.invalid]);
}

import {gray} from './model.js';
export function start(s){
  const {n,m,p}=s,d=p.dimension;
  const x=Math.floor(p.location.x)-8,y=Math.floor(p.location.y)+1,z=Math.floor(p.location.z)+6;
  const cells=Array.from({length:16},(_,i)=>({x:x+i,y,z}));
  if(cells.some(q=>d.getBlock(q)?.typeId!=='minecraft:air'))throw Error('Need 16 loaded air cells toward +Z');
  const kind=({126:{A:null,B:'ports',C:'single'},127:{A:'single',B:'lod'},128:{A:'single',B:'quad'},129:{A:'split',B:'packed'},130:{A:'split',B:'split'}})[n][m];
  const step=kind==='quad'?4:1;
  s.units=[];s.blocks=[];s.writes=0;
  s.cleanup=()=>{
    s.log('writes',s.writes);
    for(const e of s.units)if(e.isValid)e.remove();
    for(const q of s.blocks)try{const b=d.getBlock(q);if(b?.typeId==='rt:core')b.setType('minecraft:air')}catch(e){s.log('cleanup_cell',q)}
  };
  s.log('row',{x,y,z,kind});
  for(let i=0;i<16;i+=step){
    if(n===126&&m!=='C'){d.getBlock(cells[i]).setType('rt:core');s.blocks.push(cells[i])}
    if(kind)s.units.push(d.spawnEntity('rt:'+kind,{x:x+i+step/2,y,z:z+.5}));
  }
}
export function tick(s){
  if(s.n<129||s.t%10)return;
  const i=(s.t/10)%16,mask=s.n===130?gray(i):i;
  for(const unit of s.units){
    if(!unit.isValid)continue;
    if(s.key==='129B'){unit.setProperty('rt:mask',mask);s.writes++;continue}
    for(let j=0;j<4;j++)if(s.key!=='130B'||s.prev===undefined||((s.prev^mask)&(1<<j))){
      unit.setProperty('rt:f'+j,(mask>>j)&1);s.writes++;
    }
  }
  s.log('mask',{mask,writes:s.writes});s.prev=mask;
}

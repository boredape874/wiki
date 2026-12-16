// Rebuild the two course masks, swatches and JSON UI from the same path definition.
import fs from 'node:fs';
import {zlibSync} from 'fflate';

const root=new URL('../rp/',import.meta.url);
const write=(file,body)=>fs.writeFileSync(new URL(file,root),body);
const json=(name,data)=>write('ui/'+name+'.json',JSON.stringify(data,null,2)+'\n');
fs.mkdirSync(new URL('textures/polish/',root),{recursive:true});
fs.mkdirSync(new URL('ui/',root),{recursive:true});
function word(n) {
  const b=Buffer.alloc(4);
  b.writeUInt32BE(n>>>0);
  return b;
}
function chunk(key,bytes) {
  const data=Buffer.concat([Buffer.from(key),bytes]);
  let crc=-1;
  for (const n of data) {
    crc^=n;
    for(let i=0;i<8;i++) crc=(crc>>>1)^((crc&1)?0xedb88320:0);
  }
  return Buffer.concat([word(bytes.length),data,word(crc^-1)]);
}
function png(name,w,h,fn) {
  const data=Buffer.alloc((w*4+1)*h);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++)
    data.set(fn(x,y),y*(w*4+1)+1+4*x);
  write('textures/polish/'+name+'.png',Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([word(w),word(h),Buffer.from([8,6,0,0,0])])),
    chunk('IDAT',zlibSync(data)),chunk('IEND',Buffer.alloc(0))
  ]));
}
png('timer',32*16,32,(x,y)=>{
  const n=Math.floor(x/32),u=x%32-15.5,v=y-15.5,d=Math.hypot(u,v);
  if(d<10||d>15) return [0,0,0,0];
  const phase=(Math.atan2(u,-v)/Math.PI/2+1)%1;
  return phase<n/15?[60,231,197,255]:[49,72,104,255];
});

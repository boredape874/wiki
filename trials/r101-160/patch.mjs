// Independent reference pixels for the R106 central patch, no network I/O.
import {writeFileSync} from 'node:fs';
for(const side of [1,4,16,64,128]){
  const data=Buffer.alloc(side*side*4);
  for(let i=0;i<data.length;i+=4)data.set([250,160,32,255],i);
  writeFileSync('patch-'+side+'.rgba',data);
  console.log({side,offset:Math.floor((128-side)/2),rawBytes:data.length});
}

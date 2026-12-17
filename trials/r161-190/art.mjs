import {zlibSync} from 'fflate';

const be=x=>{const b=Buffer.alloc(4);b.writeUInt32BE(x>>>0);return b};
function chunk(type,data){
  const bytes=Buffer.concat([Buffer.from(type),data]);
  let crc=-1;
  for(const b of bytes){
    crc^=b;
    for(let i=0;i<8;i++)crc=crc&1?(crc>>>1)^0xedb88320:crc>>>1;
  }
  return Buffer.concat([be(data.length),bytes,be(~crc)]);
}
export function png(w,h,pixel){
  const rows=Buffer.alloc(h*(4*w+1));
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const [r,g,b,a=255]=pixel(x,y);
    rows.set([r,g,b,a],y*(4*w+1)+1+x*4);
  }
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([be(w),be(h),Buffer.from([8,6,0,0,0])])),
    chunk('IDAT',zlibSync(rows)),chunk('IEND',Buffer.alloc(0))]);
}
const mono=x=>[x,x,x];
const colors=[[240,30,30],[30,240,30],[30,30,240],[30,240,240],[240,30,240],[240,240,30],mono(240),mono(16)];
export function chart(x,y){
  if(y<32)return colors[x>>5];
  if(y<64)return mono((x>>4)*17);
  if(y<96)return mono(((x>>3)+(y>>3))%2?235:20);
  if(y<128)return mono(x<128?24:232);
  return mono((x>>(y-128>>3))%2?255:0);
}
const noise=(x,y)=>((Math.imul(x+47,374761393)^Math.imul(y+11,668265263))>>>0)%251;
const seeds=Array.from({length:128},(_,i)=>[i%16*16+2+noise(i,4)%12,(i>>4)*16+2+noise(i,8)%12]);
function cells(x,y){
  let best=Infinity,idx=0;
  for(let i=0;i<seeds.length;i++){
    const [a,b]=seeds[i],d=(x-a)**2+(y-b)**2;
    if(d<best){best=d;idx=i}
  }
  return [...colors[idx%8],85];
}
// Radiance RGBE, 32x32. Four RLE channels per scanline. The centre is
// linear RGB (4,4,4); black borders leave room for measuring halos.
function hdr(){
  const header=Buffer.from('#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 32 +X 32\n\n'.trimEnd()+'\n');
  const scan=[];
  for(let y=0;y<32;y++){
    scan.push(2,2,0,32);
    for(const v of [128,128,128,131]){
      if(y<8||y>=24)scan.push(160,0);
      else scan.push(136,0,144,v,136,0);
    }
  }
  return Buffer.concat([header,Buffer.from(scan)]);
}
export function assets(put){
  const texture=(key,w,h,fn)=>put('textures/vv/'+key+'.png',png(w,h,fn));
  texture('chart',256,160,chart);
  texture('stripe',16,16,(x,y)=>colors[(x>>2)+4*(y>>3)]);
  texture('cells',256,128,cells);
  texture('grain',128,128,(x,y)=>[245,245,245,40+(noise(x,y)%101)]);
  for(const [name,alpha] of Object.entries({glass:90,double:50,quad:26,flat:90,slope:90,smooth:90,rough:90}))
    texture(name,16,16,()=>[245,245,245,alpha]);
  const lamp=(x,y)=>x>=8&&x<24&&y>=8&&y<24;
  texture('lamp',32,32,(x,y)=>mono(lamp(x,y)?255:0));
  for(const key of ['lamp','flat','slope','smooth','rough']){
    const size=key==='lamp'?32:16;
    const ts={color:key,metalness_emissive_roughness:key+'_mer'};
    texture(key+'_mer',size,size,(x,y)=>[0,key==='lamp'&&lamp(x,y)?255:0,key==='smooth'?0:key==='rough'?255:128]);
    if(key!=='lamp'){
      ts.normal=key+'_normal';
      texture(ts.normal,16,16,(x,y)=>key==='slope'?(y<8?[128,204,230]:[128,51,230]):[128,128,255]);
    }
    put('textures/vv/'+key+'.texture_set.json',{format_version:'1.16.100','minecraft:texture_set':ts});
  }
}
export function highRange(put){
  put('textures/vv/high.hdr',hdr());
  put('textures/vv/high_mer.png',png(32,32,(x,y)=>[0,x>=8&&x<24&&y>=8&&y<24?255:0,128]));
  put('textures/vv/high.texture_set.json',{format_version:'1.16.100','minecraft:texture_set':{color:'high',metalness_emissive_roughness:'high_mer'}});
}

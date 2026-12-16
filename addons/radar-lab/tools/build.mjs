// Rebuild the two course masks, swatches and JSON UI from the same path definition.
import fs from 'node:fs';
import {zlibSync} from 'fflate';
import {point} from '../bp/scripts/model.js';
const root=new URL('../rp/',import.meta.url);
const write=(file,body)=>fs.writeFileSync(new URL(file,root),body);
const json=(name,data)=>write('ui/'+name+'.json',JSON.stringify(data,null,2)+'\n');
fs.mkdirSync(new URL('textures/radar/',root),{recursive:true});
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
  write('textures/radar/'+name+'.png',Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([word(w),word(h),Buffer.from([8,6,0,0,0])])),
    chunk('IDAT',zlibSync(data)),chunk('IEND',Buffer.alloc(0))
  ]));
}
for (const mode of ['A','B']) {
  const n=256,dist=new Float32Array(n*n).fill(100);
  for(let i=0;i<2048;i++) {
    const [u,v]=point(mode,i/2048).map(c=>c*n);
    for(let y=Math.floor(v)-14;y<=v+14;y++) for(let x=Math.floor(u)-14;x<=u+14;x++) {
      const k=y*n+x;
      dist[k]=Math.min(dist[k],Math.hypot(x+.5-u,y+.5-v));
    }
  }
  const [sx,sy]=point(mode,0).map(c=>c*n);
  const [nx,ny]=point(mode,.001).map(c=>c*n);
  const len=Math.hypot(nx-sx,ny-sy);
  png(mode,n,n,(x,y)=>{
    const d=dist[y*n+x];
    if (d<10 && Math.hypot(x-sx,y-sy)<12 && Math.abs((x-sx)*(nx-sx)+(y-sy)*(ny-sy))<4*len) {
      const c=((x>>2)^(y>>2))&1?253:34;
      return [c,c,c,236];
    }
    if(d<7) return [134,140,148,180];
    if(d<9) return [231,235,240,218];
    if(d<12) return [17,23,32,125];
    return [0,0,0,0];
  });
}
const palette={u:[50,56,68],w:[46,133,199],g:[120,177,88],f:[40,106,72],r:[139,145,151],s:[232,244,251],d:[222,184,117],l:[235,86,41]};
for (const [key,color] of Object.entries(palette)) png(key,4,4,()=>[...color,224]);
for (const [i,color] of [[40,248,244],[255,190,39],[245,86,122],[199,144,255]].entries())
  png('p'+i,16,16,(x,y)=>{
    const d=Math.hypot(x-7.5,y-7.5);
    return d>7.9?[0,0,0,0]:d>6?[12,18,29,255]:i===0&&d<3?[255,255,255,255]:[...color,255];
  });

const raw={binding_name:'#hud_title_text_string',binding_name_override:'#raw'};
const view=(s,t)=>({binding_type:'view',source_property_name:s,target_property_name:t});
const read=(a,b)=>"(('%."+b+"s' * #raw) - ('%."+a+"s' * #raw))";
const prefix="(('%.3s' * #raw) = 'R7:')";
const is=k=>"(('%.4s' * #raw) = 'R7:"+k+"')";
const controls=[];
const add=(name,value)=>controls.push({[name]:value});
const image=(texture,size,layer)=>({type:'image',size,texture,layer});
add('shade',{...image('textures/ui/White',[98,98],0),color:[.035,.06,.095],alpha:.63});
for (const m of ['A','B']) add('route_'+m,{...image('textures/radar/'+m,[90,90],1),bindings:[raw,view(is(m),'#visible')]});
const tiles=[];
for(let i=0;i<81;i++) tiles.push({['cell_'+i+'@radarlab.cell']:{
  offset:[10*(i%9),10*Math.floor(i/9)],'$sample':"('textures/radar/' + "+read(20+i,21+i)+")"
}});
add('land',{type:'panel',size:[90,90],layer:1,bindings:[raw,view(is('T'),'#visible')],controls:tiles});
for(let i=3;i>=0;i--) {
  const a=4+i*4;
  add('pin_'+i,{type:'panel',size:[0,0],layer:8-i,controls:[{['dot_'+i]:image('textures/radar/p'+i,i?[6,6]:[8,8],1)}],
    anchor_from:'top_left',anchor_to:'top_left',use_anchored_offset:true,offset:[0,0],
    bindings:[raw,view('('+read(a,a+2)+' - 0)','#px'),view('('+read(a+2,a+4)+' - 0)','#pz'),
      view('(#px < 91)','#visible'),view('(#px * .011111111)','#anchored_offset_value_x'),view('(#pz * .011111111)','#anchored_offset_value_y')]});
}
add('north',{type:'label',text:'N',localize:false,offset:[0,-44],layer:10,font_scale_factor:.7});
json('radar',{namespace:'radarlab',cell:{...image('#texture',[10,10],1),anchor_from:'top_left',anchor_to:'top_left',allow_debug_missing_texture:false,bindings:[raw,view('$sample','#texture')]},
  map:{type:'panel',size:[90,90],layer:20,anchor_from:'top_right',anchor_to:'top_right',offset:[-9,12],bindings:[raw,view(prefix,'#visible')],controls}});
json('_ui_defs',{ui_defs:['ui/radar.json']});
const mod=(array_name,value)=>({modifications:[{array_name,operation:'insert_back',value}]});
json('hud_screen',{namespace:'hud',hud_title_text:mod('bindings',[raw,view('(not '+prefix+')','#visible')]),
  root_panel:mod('controls',[{'radar_factory':{type:'panel',size:['100%','100%'],factory:{name:'hud_title_text_factory',control_ids:{hud_title_text:'hud_title_text@radarlab.map'}}}}])});

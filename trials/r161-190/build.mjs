import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {zipSync,strToU8} from 'fflate';
import {profiles,cases} from './matrix.mjs';
import {content} from './pack.mjs';

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('\r','');
const dir=new URL('../../build-preview/vv/',import.meta.url);
mkdirSync(dir,{recursive:true});
const hash=data=>createHash('sha256').update(data).digest('hex');
const zip=files=>zipSync(files,{mtime:new Date(2020,0,1),level:6});
const version=[1,0,0];
const files={};
for(const pack of Object.keys(profiles)){
  const archive={};
  const folder=root=>(key,v)=>archive[root+'/'+key]=v instanceof Uint8Array?v:strToU8(typeof v==='string'?v:JSON.stringify(v,null,2));
  const bp=folder('bp'),rp=folder('rp');
  const uuid=k=>hash('vv-trials-v1/'+pack+'/'+k).slice(0,32).replace(/^(.{8})(.{4}).(.{3}).(.{3})(.{12})$/,'$1-$2-4$3-8$4-$5');
  const header=k=>({name:'VV Lab '+pack+' '+k,description:'R161-190 | Activate only this pair',version,uuid:uuid(k),min_engine_version:[1,26,70]});
  const mod=type=>({type,version,uuid:uuid(type)});
  bp('manifest.json',{format_version:2,header:header('BP'),modules:[mod('data'),{...mod('script'),language:'javascript',entry:'scripts/main.js'}],
    dependencies:[{module_name:'@minecraft/server',version:'2.12.0'},{module_name:'@minecraft/server-ui',version:'2.4.0'},{uuid:uuid('RP'),version}]});
  rp('manifest.json',{format_version:2,header:header('RP'),modules:[mod('resources')],capabilities:['pbr']});
  bp('scripts/main.js',read('runtime.js'));
  bp('scripts/cases.js','export const pack='+JSON.stringify(pack)+', cases='+JSON.stringify(cases)+';\n');
  content(bp,rp,pack);
  files[pack+'.mcaddon']=zip(archive);
}
const cards=read('README.md').split('\n').filter(l=>/^\| R\d{3} /.test(l)).map(l=>l.split('|').slice(1,-1).map(s=>s.trim()));
const csv=[read('runs.csv').split('\n')[0]];
const guide=['# 실행 카드 · VV Lab','', '먼저 START.md에서 장면을 준비한다. 팩 이름은 .mcaddon 파일의 이름이다. 각 행은 한 명령과 추가로 해야 하는 수동 조작을 나타낸다.',''];
for(const [id,title,method,metric,expected] of cards){
  guide.push('## '+id+' '+title,'',method,'','| 팩 | 명령 | 조작 |','| --- | --- | --- |');
  for(const c of cases.filter(c=>'R'+c.n===id)){
    guide.push('| '+c.profile+' | '+String.fromCharCode(96)+c.cmd+String.fromCharCode(96)+' | '+c.action+' |');
    for(let i=1;i<=3;i++)csv.push([id,title,i,c.m,c.scene==='source'?'hold':'pending','','','','',c.profile,'',c.scene,metric,'','','',''].map(x=>String(x).includes(',')?'"'+x+'"':x).join(','));
  }
  guide.push('','기록할 값은 '+metric+'.','','예상 및 주의점 — '+expected,'');
}
if(cards.length!==30||csv.length!==1+3*cases.length)throw Error('incomplete trial matrix');
files['FIELD.md']=strToU8(guide.join('\n'));
files['field.csv']=strToU8('\uFEFF'+csv.join('\r\n')+'\r\n');
for(const name of ['START.md','measure.html','README.md'])files[name]=strToU8(read(name)
  .replaceAll('../../docs/','https://github.com/mcbe-dev/wiki/blob/main/docs/')
  .replace('../r101-160/START.md','https://github.com/mcbe-dev/wiki/blob/research/ui-runtime-trials/trials/r101-160/START.md'));
files['SHA256SUMS.txt']=strToU8(Object.entries(files).map(([name,b])=>hash(b)+'  '+name+'\n').join(''));
for(const [k,v] of Object.entries(files))writeFileSync(new URL(k,dir),v);
writeFileSync(new URL('VV-Lab.zip',dir),zip(files));
console.log(Object.keys(profiles).length,'packs,',cases.length,'variants,',csv.length-1,'rows',dir.href);

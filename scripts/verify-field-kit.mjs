import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { unzipSync, zipSync } from 'fflate';
import { parseCSV } from './field-report.mjs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
const dir=fileURLToPath(new URL('../static/labs/field-kit/',import.meta.url));
const read=name=>fs.readFileSync(dir+name);
const zip=name=>unzipSync(read(name));
const all=zip('ui-field-kit.zip');
const decode=bytes=>Buffer.from(bytes).toString('utf8');
const dirs=Object.keys(all).filter(k=>k.endsWith('/results.csv')).map(k=>k.split('/')[0]).sort();
assert.equal(dirs.length,17);
let total=0;
const manifests=new Set(),report=[];
function check(id,geo=false){
  const filename='test-'+id+'.zip', files=zip(filename);
  assert.ok(files['guide-ko.txt'] && files['results.csv']);
  const [header,...rows]=parseCSV(decode(files['results.csv']));
  assert.ok(header.includes('판정'));
  for(const r of rows)assert.ok(r[0]&&r[1]&&r.slice(2).every(x=>x===''));
  const packs=Object.keys(files).filter(k=>k.endsWith('.mcaddon'));
  assert.equal(packs.length,1);
  const pack=unzipSync(files[packs[0]]);
  if(!geo)assert.ok(fs.readFileSync(new URL('../static/downloads/'+packs[0],import.meta.url)).equals(files[packs[0]]));
  const meta=Object.keys(pack).filter(k=>k.endsWith('/manifest.json')).map(k=>JSON.parse(decode(pack[k])));
  assert.equal(meta.length,2);
  const bp=meta.find(m=>m.modules.some(x=>x.type==='data')),rp=meta.find(m=>m.modules.some(x=>x.type==='resources'));
  assert.ok(bp.dependencies.some(x=>x.uuid===rp.header.uuid));
  for(const m of meta)for(const obj of [m.header,...m.modules]){
    assert.ok(!manifests.has(obj.uuid),id+' duplicate '+obj.uuid);manifests.add(obj.uuid);
  }
  for(const [path,bytes] of Object.entries(pack)){
    if(geo&&path.endsWith('.json'))JSON.parse(decode(bytes));
    if(path.endsWith('.js')){
      const src=decode(bytes);
      for(const match of src.matchAll(/from ["']\.\/([^"']+)["']/g))
        assert.ok(pack[path.slice(0,path.lastIndexOf('/')+1)+match[1]],path);
      if(geo)new vm.Script(src.replace(/^import .*$/gm,'').replace(/^export /gm,''));
    }
  }
  if(geo){
    const client=JSON.parse(decode(pack['geo_rp/entity/player.entity.json']))['minecraft:client_entity'].description;
    const pre=client.scripts.pre_animation.filter(s=>s.includes('math.lerp')&&s.includes('v.radar_p'));
    assert.equal(pre.length,id.endsWith('-smooth')?8:0);
    assert.equal(JSON.parse(decode(pack['geo_rp/models/entity/player.geo.json']))['minecraft:geometry'].length,6);
  }
  if(id==='radar-plus'){
    for(const c of 'AB')for(const k of 'abcdefghijklmnop')assert.ok(pack['radar-plus_rp/textures/radar/'+c+k+'.png']);
    for(const k of 'abcdefghx')assert.ok(pack['radar-plus_rp/textures/radar/arrow'+k+'.png']);
  }
  if(id==='polish-lab'){
    const b=Buffer.from(pack['polish-lab_rp/textures/polish/timer.png']);
    assert.equal(b.readUInt32BE(16),512);assert.equal(b.readUInt32BE(20),32);
  }
  total+=rows.length;
  report.push({id,cases:rows.length,sha256:createHash('sha256').update(read(filename)).digest('hex')});
  return files;
}
for(const folder of dirs){
  const files=check(folder.slice(3));
  for(const [key,bytes] of Object.entries(files))assert.ok(Buffer.from(bytes).equals(all[folder+'/'+key]),key);
}
assert.equal(total,227);
assert.ok(read('report.html').equals(all['report.html']));
if(process.argv.includes('--geo')){
  check('radar-geo',true);check('radar-geo-smooth',true);
  assert.equal(total,256);
}
console.log(JSON.stringify({packs:report.length,cases:total,report},null,2));
if(process.argv.includes('--bundle')){
  assert.equal(total,253,'Use --geo --bundle together');
  const combined={...all};
  for(const [i,id] of ['radar-geo','radar-geo-smooth'].entries()){
    for(const [file,bytes] of Object.entries(zip('test-'+id+'.zip')))combined[(18+i)+'-'+id+'/'+file]=bytes;
  }
  const guide='\n\n18-radar-geo 원본과 19-radar-geo-smooth 보간판은 같은 월드에서 동시에 켜지 않는다. 두 판 모두 별도 시험 월드에서만 사용한다. 전체 19개 팩과 253개 조건이다. checksums.json은 개별 ZIP의 SHA-256을 적는다.\n';
  combined['START-ko.txt']=Buffer.from(decode(all['START-ko.txt']).replace('Geo 두 판은 별도 압축으로 설치한다.','Geo 두 판은 폴더 18, 19에 별도로 들어 있다.')+guide);
  combined['checksums.json']=Buffer.from(JSON.stringify(report,null,2));
  const bundle=zipSync(combined,{mtime:new Date(2026,0,1),level:6});
  const check=unzipSync(bundle);
  for(const [key,bytes] of Object.entries(combined))assert.ok(Buffer.from(bytes).equals(check[key]));
  fs.writeFileSync(dir+'ui-field-complete.zip',bundle);
}

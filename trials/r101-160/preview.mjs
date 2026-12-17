// Optional, supply a local checkout of mcbe-dev/json-ui-tester.
import {writeFileSync,mkdirSync,readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {unzipSync} from 'fflate';
const folder=new URL('../../build-preview/runtime/',import.meta.url);
const cli=resolve(process.argv[2],'cli.mjs');
const vanilla=process.argv[3]?['--vanilla',resolve(process.argv[3])]:[];
const work=mkdtempSync(join(tmpdir(),'rtpreview-'));
const cases={pad:'R139B',hud:'R101B2350','cost-112B-100':'R112B0003',map:'M1:control','cost-113A-100':'R113A0003','cost-113B-100':'R113B0003'};
try{
  for(const [name,value] of Object.entries(cases)){
    const rp=join(work,name);
    for(const [file,buf] of Object.entries(unzipSync(readFileSync(new URL(name+'.mcaddon',folder))))){
      if(!/^rp\/[a-zA-Z0-9_./-]+$/.test(file)||file.includes('..'))continue;
      const dest=join(rp,file.slice(3));
      mkdirSync(dirname(dest),{recursive:true});writeFileSync(dest,buf);
    }
    const args=[cli,...vanilla,'--pack',rp,'--root',vanilla.length?'hud.hud_screen':'rt.host','--host','hud','--hud-title',value,'--platform','pocket','--w','480','--h','270','--json'];
    const p=spawnSync(process.execPath,args,{encoding:'utf8',maxBuffer:16e6});
    const data=JSON.parse(p.stdout);
    writeFileSync(new URL(name+'.preview.json',folder),p.stdout);
    console.log(name,p.status,data.controls,JSON.stringify(data.labels).slice(0,135),data.summary);
    const text=data.labels.map(x=>x.text);
    const wanted={pad:['A'],hud:['percent 23'],'cost-112B-100':['v22'],'cost-113A-100':['r30','r39'],'cost-113B-100':['r30','r39']};
    if(p.status!==0||wanted[name]?.some(x=>!text.includes(x)))process.exitCode=1;
  }
}finally{rmSync(work,{recursive:true,force:true})}

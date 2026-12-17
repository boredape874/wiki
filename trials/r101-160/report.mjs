import {readFileSync} from 'node:fs';
const [sheet,log]=process.argv.slice(2);
const data=readFileSync(sheet||'runs.csv','utf8').replace(/^\uFEFF/,'').trimEnd();
const split=line=>{
  const fields=[];let value='',quoted=false;
  for(let i=0;i<line.length;i++){
    const c=line[i];
    if(c==='"'){
      if(quoted&&line[i+1]==='"'){value+='"';i++}
      else quoted=!quoted;
    }else if(c===','&&!quoted){fields.push(value);value=''}
    else value+=c;
  }
  if(quoted)throw Error('Unclosed quote; keep each record on one line');
  return [...fields,value];
};
const [head,...rows]=data.split(/\r?\n/).map(split);
const names='id kit command rep build device input gui players condition status metric value unit evidence notes'.split(' ');
if(head.join('|')!==names.join('|'))throw Error('Unexpected columns');
const totals={},groups=new Map(),seen=new Set();
for(const [i,fields] of rows.entries()){
  const r=Object.fromEntries(names.map((k,j)=>[k,fields[j]?.trim()]));
  const bad=msg=>{throw Error('row '+(i+2)+' '+msg)};
  if(fields.length!==head.length||!/^R1(0[1-9]|[1-5][0-9]|60)$/.test(r.id)||!r.command.startsWith('/scriptevent rt:go '+r.id.slice(1)+' '))bad('case or width');
  if(!['pending','pass','fail','hold','unsupported'].includes(r.status))bad('status');
  totals[r.status]=(totals[r.status]||0)+1;
  if(r.status==='pending')continue;
  for(const k of [...names.slice(0,10),'metric','evidence'])if(!r[k])bad('missing '+k);
  if(!/^[1-9]\d*$/.test(r.rep))bad('rep');
  const key=['id','kit','command','build','device','input','gui','players','condition','metric','unit'].map(k=>r[k]).join('|');
  const rowKey=key+'|'+r.rep;
  if(seen.has(rowKey))bad('duplicate repetition');
  seen.add(rowKey);
  if(!groups.has(key))groups.set(key,{pass:0,fail:0,hold:0,unsupported:0,values:[]});
  const g=groups.get(key);g[r.status]++;
  if(r.value!==''){
    if(!Number.isFinite(Number(r.value))||!r.unit)bad('numeric value / unit');
    if(r.status==='pass')g.values.push(+r.value);
  }
}
console.log(JSON.stringify({totals}));
for(const [key,{values,...counts}]of groups){
  values.sort((a,b)=>a-b);
  const n=values.length,valid=counts.pass+counts.fail;
  console.log(JSON.stringify({key,...counts,valid,failRate:valid?counts.fail/valid:null,n,
    median:n?(values[(n-1)>>1]+values[n>>1])/2:null,p95:n>=20?values[Math.ceil(.95*n)-1]:null}));
}
if(log){
  let parsed=0,invalid=0;const runs=new Map();
  for(const line of readFileSync(log,'utf8').split(/\r?\n/)){
    const i=line.indexOf('RT {"kit"');
    if(i<0)continue;
    try{
      const e=JSON.parse(line.slice(i+3,line.lastIndexOf('}')+1));
      const key=[e.kit,e.key,e.run,e.id].join('/');
      const r=runs.get(key)||{key,events:{}};
      r.events[e.event]=(r.events[e.event]||0)+1;
      if(e.event==='end')r.end=e.data;
      if(e.event==='summary')r.summary=e.data;
      runs.set(key,r);parsed++;
    }catch{invalid++}
  }
  console.log(JSON.stringify({parsed,invalid}));
  for(const r of runs.values())console.log(JSON.stringify(r));
}

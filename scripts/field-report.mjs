// Pure functions are embedded in the offline worksheet. No network or storage.
export function parseCSV(text) {
  const rows=[];
  let field='',row=[],quoted=false;
  text=text.replace(/^\uFEFF/,'');
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(c==='"'){
      if(quoted&&text[i+1]==='"'){field+='"';i++;}
      else quoted=!quoted;
    } else if(!quoted && c===','){row.push(field);field='';}
    else if(!quoted && (c==='\n'||c==='\r')){
      if(c==='\r'&&text[i+1]==='\n')i++;
      row.push(field);if(row.some(v=>v.trim()))rows.push(row);
      row=[];field='';
    }else field+=c;
  }
  if(quoted)throw Error('닫히지 않은 따옴표');
  if(field||row.length)rows.push([...row,field]);
  if(!rows.length||rows.some(r=>r.length!==rows[0].length))throw Error('열 수를 확인하세요');
  return rows;
}
export function summarize(rows,metric) {
  const [head,...data]=rows;
  if(head[0]!=='조건'||!head.includes('실제 관찰'))throw Error('키트의 results.csv를 선택하세요');
  const groups=new Map();
  for(const row of data){
    const get=k=>(row[head.indexOf(k)]||'').trim();
    const key=['조건','게임 빌드','빌드','기기','프로필','배율','입력','언어','FPS 제한','녹화 fps','시점','인원','최초 또는 예열'].map(get).filter(Boolean).join(' / ');
    if(!groups.has(key))groups.set(key,{key,total:0,fail:0,skip:0,empty:0,pending:0,values:[]});
    const g=groups.get(key);
    const status=get('판정').toUpperCase();
    if(['미지원','보류','SKIP'].includes(status)){g.skip++;continue;}
    if(['실패','FAIL'].includes(status)){g.total++;g.fail++;continue;}
    if(!['통과','PASS'].includes(status)){
      if(get('실제 관찰')||status||get(metric))g.pending++;
      else g.empty++;
      continue;
    }
    g.total++;
    const v=get(metric);
    if(v!=='' && Number.isFinite(Number(v)))g.values.push(Number(v));
  }
  return [...groups.values()].map(g=>{
    const a=g.values.sort((a,b)=>a-b),n=a.length;
    return {...g,n,median:n?(a[Math.floor((n-1)/2)]+a[Math.floor(n/2)])/2:null,p95:n?a[Math.ceil(.95*n)-1]:null};
  });
}
export function report() {
return `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Bedrock UI · 실측 비교</title>
<style>
*{box-sizing:border-box}body{background:#101926;color:#e8f1f9;max-width:1200px;margin:auto;padding:4vw;font:15px/1.6 system-ui}small{color:#76e0ce;letter-spacing:.14em}h1{margin:4px 0;font-size:clamp(24px,4vw,38px)}p{color:#bac9d9}
section{padding:18px;background:#1b2a3d;border-radius:14px;margin:12px 0;display:flex;flex-wrap:wrap;gap:16px;align-items:center}
input,select,button{max-width:100%;color:inherit;background:#243b54;padding:9px;border-radius:6px;border:1px solid #436076}
button{cursor:pointer}div{overflow:auto}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}td,th{padding:9px;text-align:right;white-space:nowrap;border-bottom:1px solid #2b4055}th{color:#95d5ca}td:first-child,th:first-child{text-align:left;white-space:normal;min-width:200px}strong{color:#ffd07c}tr.warn{color:#ffcc93}
</style><small>BEDROCK UI / FIELD KIT</small><h1>실측 결과 비교</h1>
<p>같은 팩에서 나온 기준 CSV와 후보 CSV를 불러옵니다. 모든 처리는 이 창에서 진행합니다. 조건·빌드·기기·입력·예열 상태가 같은 행만 비교합니다. 수치 칸에는 단위를 제외한 숫자를 입력하세요.</p>
<section><label>기준 <input id="base" type="file" accept=".csv"></label><label>후보 <input id="trial" type="file" accept=".csv"></label>
<select id="metric" aria-label="측정 항목"></select><button id="demo">계산 예시</button></section>
<p>판정은 통과, 실패, 보류 또는 미지원으로 입력합니다. 시간 통계는 통과한 숫자만 사용합니다. 차이는 후보 p95에서 기준 p95를 뺀 값입니다. 30개 미만 또는 실패가 있는 행을 강조합니다. 실패율은 판정 수를 기준으로 계산합니다.</p>
<strong id="note"></strong><div><table><thead><tr id="cols"></tr></thead><tbody id="rows"></tbody></table></div>
<script>
${parseCSV.toString()}
${summarize.toString()}
const $=k=>document.getElementById(k);
let a,b;
function append(tr,values,kind='td'){
 for(const v of values){const n=document.createElement(kind);n.textContent=v??'—';tr.append(n);}
}
append($('cols'),['조건 / 환경','판정 수','실패','실패율','미측정','보류·미지원','미판정','표본','중앙값','p95','후보 p95','차이'],'th');
function render(){
 $('rows').replaceChildren();
 if(!a)return;
 const m=$('metric').value;
 const trial=new Map((b?summarize(b,m):[]).map(g=>[g.key,g]));
 const num=n=>n==null?'—':String(+n.toFixed(3));
 for(const g of summarize(a,m)){
   const v=trial.get(g.key);
   const tr=document.createElement('tr');
   if(g.n<30||g.fail||v&&(v.n<30||v.fail))tr.className='warn';
   append(tr,[g.key,g.total,g.fail,g.total?(100*g.fail/g.total).toFixed(1)+'%':'—',g.empty,g.skip,g.pending,g.n,num(g.median),num(g.p95),v?num(v.p95)+' (n='+v.n+', 실패 '+v.fail+')':'—',v&&v.p95!=null&&g.p95!=null?num(v.p95-g.p95):'—']);
   $('rows').append(tr);trial.delete(g.key);
 }
 if(trial.size)$('note').textContent+='  기준과 일치하지 않은 후보 '+trial.size+'개';
}
function load(rows,trial,note){
 a=rows;b=trial;$('note').textContent=note;$('metric').replaceChildren();
 const names=a[0].filter(k=>/ms|틱|px|frames|calls|reads|누락|조회|오차|SEQ|chars|age|지연|오입력|오탐|수신|합계|평균/.test(k));
 for(const k of names)$('metric').add(new Option(k,k));
 const preferred=names.find(k=>k.includes('ms'));if(preferred)$('metric').value=preferred;
 render();
}
async function readResults(){
 try{
   const base=$('base').files[0],candidate=$('trial').files[0];
   if(!base)throw Error('기준 파일을 먼저 선택하세요');
   const x=parseCSV(await base.text()),y=candidate?parseCSV(await candidate.text()):null;
   if(y && JSON.stringify(x[0])!==JSON.stringify(y[0]))throw Error('두 파일의 열이 다릅니다');
   load(x,y,base.name);
 }catch(e){a=b=null;$('rows').replaceChildren();$('note').textContent=e.message;}
}
$('base').onchange=$('trial').onchange=readResults;
$('metric').onchange=render;
$('demo').onclick=()=>load(parseCSV('조건,실제 관찰,판정,시간 ms\\n합성,표시,통과,12\\n합성,표시,통과,16\\n합성,누락,실패,90'),null,'계산 예시 · 게임 실측값이 아닙니다');
</script></html>`;
}

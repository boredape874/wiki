import { readFileSync } from 'node:fs';
import { point, tracks } from '../bp/scripts/model.js';

export function preview() {
  const texture=name=>'data:image/png;base64,'+readFileSync(new URL('../rp/textures/radar/'+name+'.png',import.meta.url)).toString('base64');
  return `<!doctype html>
<html lang="ko">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Radar Lab · 코스 미리보기</title>
<style>
*{box-sizing:border-box} body{margin:0;background:#0a1220;color:#edf5fc;font:16px/1.55 system-ui,sans-serif}
main{width:min(94%,780px);margin:5vh auto}h1{margin:.2em 0;font-size:clamp(26px,4vw,38px);letter-spacing:-.05em}
small{color:#5cf1e2;letter-spacing:.18em;font-weight:700}p{color:#adc0d3;margin:.6em 0 1.6em}
section{display:grid;grid-template-columns:3fr 2fr;gap:22px;align-items:center}
#map{aspect-ratio:1;position:relative;margin:14px;border:1px solid #314962;background:linear-gradient(#293d5170 1px,transparent 1px),linear-gradient(90deg,#293d5170 1px,transparent 1px),#112236;background-size:12.5% 12.5%;border-radius:10px}
#map img{position:absolute;width:100%}#map .dot{width:6.67%;transform:translate(-50%,-50%)}#map .self{width:8.89%;z-index:2}
#map b{position:absolute;left:50%;top:0;transform:translate(-50%,-50%);background:#112236;padding:0 .5em;color:#dbeaff}
aside{background:#132335;border-radius:16px;padding:20px}button{background:#253f55;color:#edf5fc;border:none;border-radius:8px;font:inherit;padding:9px 14px;cursor:pointer}button[aria-pressed=true]{background:#5cf1e2;color:#092238;font-weight:700}
nav{display:flex;gap:8px}nav button{flex:1}output{display:block;font:14px monospace;margin:.6em 0}
input{width:100%;accent-color:#5cf1e2}#rows{margin:20px 0}#rows div{display:flex;align-items:center;gap:8px;font-variant-numeric:tabular-nums;padding:6px 0;border-bottom:1px solid #283c4f}#rows span{margin-left:auto}
@media(max-width:610px){section{grid-template-columns:1fr}main{margin:2vh auto}}
</style>
<main><small>RADAR LAB / HUD</small><h1>레이싱 코스 미리보기</h1>
<p>실제 팩의 경로와 텍스처를 사용한 모의 주행입니다. 북쪽이 위이며 숫자는 지도 좌상단에서 잰 0–90 좌표입니다.</p>
<section><div id="map"><img id="route" alt="코스"><b>N</b></div>
<aside><nav><button id="a">코스 A</button><button id="b">코스 B</button></nav><div id="rows"></div>
<button id="play">일시정지</button>
<output id="time"></output><input type="range" id="scrub" aria-label="주행 틱" min="0" max="1500" step="4" value="0">
</aside></section><p>4틱 간격으로 위치를 갱신합니다. 슬라이더를 움직이면 해당 시점에서 멈춥니다. 실제 게임의 프레임 시간은 별도 측정이 필요합니다.</p></main>
<script>
const tracks=${JSON.stringify(tracks)};
${point.toString()}
const $=id=>document.getElementById(id);
const tex=${JSON.stringify(['A','B','p0','p1','p2','p3'].map(texture))};
let course='A',tick=0,running=!matchMedia('(prefers-reduced-motion: reduce)').matches;
const dots=tex.slice(2).map((src,i)=>{
  const img=new Image();img.src=src;img.className=i?'dot':'dot self';$('map').append(img);
  const row=document.createElement('div'),value=document.createElement('span'),icon=new Image(16,16);
  icon.src=src;row.append(icon,i?'동료 '+i:'나',value);$('rows').append(row);
  return {img,value};
});
function draw(){
  dots.forEach(({img,value},i)=>{
    const [x,z]=point(course,tick*(1+i*.06)/300+i*.21).map(v=>Math.round(v*90));
    img.style.left=x/90*100+'%';img.style.top=z/90*100+'%';
    value.textContent=x+' / '+z;
  });
  $('time').textContent=tick+' ticks · '+(tick/20).toFixed(1)+' s';
  $('play').textContent=running?'일시정지':'재생';$('scrub').value=tick;
}
function choose(c){course=c;$('route').src=tex[c==='A'?0:1];for(const id of ['a','b'])$(id).setAttribute('aria-pressed',id.toUpperCase()===c);draw();}
$('a').onclick=()=>choose('A');$('b').onclick=()=>choose('B');
$('play').onclick=()=>{running=!running;draw();};
$('scrub').oninput=e=>{running=false;tick=Number(e.target.value);draw();};
choose('A');setInterval(()=>{if(running){tick=(tick+4)%1504;draw();}},200);
</script></html>`;
}

// Optional local build. Read the pinned, unmodified player definitions from a Bedrock Samples clone.
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { zipSync, strToU8, unzipSync } from 'fflate';
const rev='46ba6ea985fb5a92d79a9419198f10dda14c199d';
const repo=process.argv[2];
const smooth=process.argv.includes('--smooth');
const label=smooth?'radar-geo-smooth':'radar-geo';
if (!repo) throw Error('Usage: node addons/radar-lab/tools/build-geo.mjs <bedrock-samples git checkout>');
const sample=path=>JSON.parse(execFileSync('git',['-C',repo,'show',rev+':'+path],{encoding:'utf8'}));
const local=file=>readFileSync(new URL('../'+file,import.meta.url));
const read=file=>JSON.parse(local(file));
const dir=new URL('../../../static/labs/field-kit/',import.meta.url);
mkdirSync(dir,{recursive:true});
const files={};
function put(path,data) {
  files[path]=Buffer.isBuffer(data)?data:strToU8(typeof data==='string'?data:JSON.stringify(data,null,2));
}
const bp=read('bp/manifest.json'), rp=read('rp/manifest.json');
const ids=smooth?[
 '4fbde26c-2c3b-42ec-a948-6105107b5ff0','45c73ded-1aba-4aa5-8a0d-82a72b327c8a',
 '0d3ff588-5740-4d0c-9fd1-3d6ec177c4c3','0788ad72-f0b2-4b3b-b729-81e5ec178a30',
 '941b34fa-bc40-4973-ae62-6c14b82d5199'
]:['c836790e-46e4-436a-9b2a-4b3e66c45a91','2ab7fd90-1e7b-43bb-b6d9-041ab20f533b','db119aa4-bf94-4b8f-a962-c188f68bf112','08bf8393-d064-4717-a52d-125603e7ac17','fd4056af-a125-48f6-ae9b-97d1e55ffadd'];
for (const manifest of [rp,bp]) {
  manifest.header.name=manifest.header.name.replace('radar-lab',label);
  manifest.header.min_engine_version=[1,26,50];
  manifest.header.description='v1.0.0 - Experimental player renderer. Separate world only.';
  for(const entry of [manifest.header,...manifest.modules]) entry.uuid=ids.shift();
}
bp.dependencies[0].uuid=rp.header.uuid;
put('geo_bp/manifest.json',bp);
put('geo_rp/manifest.json',rp);
put('geo_bp/items/radar_lab_test.json',local('bp/items/radar_lab_test.json'));
put('geo_rp/textures/item_texture.json',local('rp/textures/item_texture.json'));
put('geo_bp/scripts/model.js',local('bp/scripts/model.js'));
put('geo_bp/scripts/main.js',local('bp/scripts/main.js').toString()
  .replace('"terrain","held",','')
  .concat("\nworld.afterEvents.playerSpawn.subscribe(({player})=>{ if(!viewers.has(player.id)) hide(player); });\n")
  .replace('if (mode==="status")',`if (/^lift_(60|90|120|150)$/.test(mode)) {
    p.setProperty("radar:lift", Number(mode.slice(5)));
    return;
  }
  if (mode==="status")`));
put('geo_bp/scripts/display.js',`import { packed } from "./model.js";
function set(p,key,value) {
  if (p.getProperty(key)!==value) p.setProperty(key,value);
}
export function draw(p,key,dots) {
  for (let i=0;i<4;i++) set(p,"radar:p"+i,packed(dots[i]));
  set(p,"radar:course",key==="A"?1:2);
}
export function hide(p) {
  set(p,"radar:course",0);
  for (let i=0;i<4;i++) set(p,"radar:p"+i,0);
}
`);
const server=sample('behavior_pack/entities/player.json');
const definition=server['minecraft:entity'].description;
const prop=(max,value=0)=>({type:'int',range:[0,max],default:value,client_sync:true});
definition.properties={...definition.properties,'radar:course':prop(2),'radar:lift':prop(160,120)};
const client=sample('resource_pack/entity/player.entity.json');
const desc=client['minecraft:client_entity'].description;
desc.materials.radar='entity_alphablend';
desc.materials.radar_pin='entity_alphatest';
const active="(q.is_in_ui ? (q.is_local_player ? (q.has_property('radar:course') ? q.property('radar:course') : 0) : 0) : 0)";
const controllers={}, geometry=[], bones={};
for (const [i,key] of ['A','B','p0','p1','p2','p3'].entries()) {
  const pin=i>=2, name='radar_'+key.toLowerCase();
  const property="q.property('radar:"+key+"')";
  if(pin) definition.properties['radar:'+key]=prop(8281);
  desc.textures[name]='textures/radar/'+key;
  put('geo_rp/textures/radar/'+key+'.png',local('rp/textures/radar/'+key+'.png'));
  desc.geometry[name]='geometry.'+name;
  const id='controller.render.'+name;
  desc.render_controllers.push({[id]:pin?'('+active+' ? '+property+' > 0 : 0)':'('+active+' == '+(i+1)+')'});
  controllers[id]={geometry:'Geometry.'+name,textures:['Texture.'+name],materials:[{'*':pin?'Material.radar_pin':'Material.radar'}]};
  const size=pin?(i===2?5:4):64;
  const side=pin?16:256;
  const uv={uv:[0,0],uv_size:[side,side]};
  geometry.push({description:{identifier:'geometry.'+name,texture_width:side,texture_height:side,visible_bounds_width:24,visible_bounds_height:30,visible_bounds_offset:[0,5,0]},
    bones:[{name,pivot:[0,0,0],cubes:[{origin:[-size/2,-size/2,-.125],size:[size,size,.25],uv:{north:uv,south:uv}}]}]});
  let x=pin?"(45 - math.mod("+property+" - 1, 91)) * 64 / 90":"0";
  let y=pin?"(45 - math.floor(("+property+" - 1) / 91)) * 64 / 90":"0";
  if (smooth && pin) {
    const valid="("+active+" ? ("+property+" > 0) : 0)";
    const flag="v."+name+"_valid";
    desc.scripts.initialize.push(flag+" = 0;");
    for (const [axis,target] of [['x',x],['y',y]]) {
      const v="v."+name+"_"+axis;
      desc.scripts.initialize.push(v+" = 0;");
      // Preserve hidden state outside UI render passes. Snap on first observation and large jumps.
      desc.scripts.pre_animation.push(v+" = "+valid+" ? (("+flag+" && math.abs("+v+" - ("+target+")) < 19.2) ? math.lerp("+v+", "+target+", math.min(1, q.delta_time * 12)) : ("+target+")) : "+v+";");
    }
    desc.scripts.pre_animation.push(flag+" = q.is_in_ui ? "+valid+" : "+flag+";");
    x="v."+name+"_x"; y="v."+name+"_y";
  }
  bones[name]={position:[active+' ? '+x+' : 0',active+" ? q.property('radar:lift') + "+y+" : 0",pin?-1.5+(i-2)*.25:0]};
}
desc.animations.radar_pose='animation.radar.pose';
desc.scripts.animate.push({radar_pose:active});
put('geo_bp/entities/player.json',server);
put('geo_rp/entity/player.entity.json',client);
put('geo_rp/models/entity/player.geo.json',{format_version:'1.12.0','minecraft:geometry':geometry});
put('geo_rp/render_controllers/radar.render_controllers.json',{format_version:'1.8.0',render_controllers:controllers});
put('geo_rp/animations/radar.animation.json',{format_version:'1.8.0',animations:{'animation.radar.pose':{loop:true,bones}}});
put('geo_rp/ui/hud_screen.json',{namespace:'hud',root_panel:{modifications:[{array_name:'controls',operation:'insert_back',value:[{radar_view:{type:'custom',renderer:'live_player_renderer',anchor_from:'bottom_right',anchor_to:'top_right',offset:[-39,5],size:[44,44],layer:20,property_bag:{'#look_at_cursor':false}}}]}]}});
const fixed={mtime:new Date(2026,0,1)};
const packet=zipSync(files,fixed);
const cases=[
 ['off','몸과 코스가 HUD에 남지 않음'],['demo_a','회색 A 코스와 네 점'],['demo_b','B 코스 교체와 네 점'],
 ...[60,90,120,150].map(n=>['lift_'+n,'기준 y 변경. 화면 밖, 잘림, 좌우 반전 확인']),
 ['race_a','자신이 중앙에 위치'],['join','같은 차원의 동료가 다른 색으로 표시'],
 ['북쪽 32블록','중심에서 위로 지도 폭의 1/4'],['동쪽 32블록','오른쪽으로 지도 폭의 1/4'],
 ['개인 인벤토리와 스킨','다른 미리보기의 잔상 및 몸이나 스킨 오염 확인'],
 ['차원 이동 및 재접속','옛 표시가 사라지는지 확인']
];
if (smooth) cases.push(['demo_a 정지 화면 비교','4틱 경계 사이에 중간 위치가 있는지 원본과 비교'],['동쪽 32블록 이동 뒤 정지','수렴 지연, 축별 오차 기록'],['동쪽 50블록 급이동','축별 19.2 모델 단위 이상이면 즉시 보정']);
const guide=(smooth?'Smooth 대조군. 다른 월드에 원본을 두고 동일한 화면 크기와 lift로 비교한다. 첫 관찰과 축별 큰 이동은 즉시 배치한다. 몰랑 평가와 보간은 실기 미확인이다.\n':'')+`Radar Geo • 별도 실험판, 게임 실측 전
Mojang bedrock-samples v1.26.50.4의 두 player 정의에 속성과 추가 렌더러를 병합한 로컬 시험본이다. 원본은 https://github.com/Mojang/bedrock-samples 와 해당 EULA를 따른다.
동일 계열 게임의 새 시험 월드에 이 팩만 설치한다. Radar Lab이나 다른 player 팩을 함께 켜지 않는다. 원본 스킨 본을 교체하지 않고 player.geo.json에 전용 평면 6개를 추가한다.
각 명령은 /scriptevent bwiki:radar demo_a 형식이다. demo_a, demo_b, race_a, race_b, join, status, off를 쓴다. 지형과 손 모드는 기본판에 있다.
demo_a를 먼저 켠 뒤 lift_60, lift_90, lift_120, lift_150을 차례로 실행한다. 기본 120. 플레이어 몸은 화면 아래에 두고 지도 본의 높이만 바꾼다.
race_a는 실행자의 위치를 중심으로 가로세로 128블록이다. 두 번째 플레이어가 join 후 동서남북 32블록씩 이동한다. 지도 폭, 중심, 점 좌표를 캡처하고 1/4 이동과 비교한다. 채팅의 status는 서버 목표 좌표만 확인한다.
표시가 없으면 콘텐츠 로그, 속성 등록, UI 렌더러 잘림, 스킨과 시점을 기록한다. 회전, 사망, 재접속, 다른 UI에서 표시가 새는지도 검사한다. 보이지 않는 조건도 그대로 기록한다.
`;
const csv='\uFEFF조건,예상 및 판정 기준,빌드,기기,프로필,배율,시점,회차,실제 관찰,오차 px,프레임 시간 ms,증거,판정\r\n'+cases.map(([k,v])=>k+',"'+v+'",,,,,,,,,,,').join('\r\n');
const archive=zipSync({[label+'_v1.0.0.mcaddon']:packet,'guide-ko.txt':strToU8('\uFEFF'+guide),'results.csv':strToU8(csv)},fixed);
for(const [path,data] of Object.entries(unzipSync(packet))) if(path.endsWith('.json')) JSON.parse(Buffer.from(data));
writeFileSync(new URL('test-'+label+'.zip',dir),archive);
console.log('Geo kit',Object.keys(files).length,'files',cases.length,'cases');

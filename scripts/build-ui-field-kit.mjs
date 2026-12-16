import { addTrials } from './field-cases.mjs';
import { report } from './field-report.mjs';
import { preview } from '../addons/radar-lab/tools/preview.mjs';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { zipSync, strToU8, unzipSync } from 'fflate';
import { simulate } from '../addons/hud-queue/bp/scripts/model.js';
import { run } from '../addons/hud-sampling/bp/scripts/model.js';

const downloads = fileURLToPath(new URL('../static/downloads/', import.meta.url));
const data = JSON.parse(fs.readFileSync(new URL('../src/data/addons.json', import.meta.url)));
const folder = fileURLToPath(new URL('../static/labs/field-kit/', import.meta.url));
fs.mkdirSync(folder,{recursive:true});
const all = {};
const index = [];
const common = `별도 시험 월드에서 압축을 풀고 해당 mcaddon만 열어 가져온다. 행동 팩과 연결된 리소스 팩을 확인한다. 다른 UI 팩은 끈다. 명령을 쓰려면 시험 월드에서 치트를 켠다.
게임 빌드, 기기, 프로필, 배율, 입력, 언어, 프레임 제한, 녹화 fps를 고정한다. 빈 월드 10초와 최초 실행은 별도 기록한다.
기능은 조건별 3회부터 시작한다. 시간 비교는 예열 후 A→B와 B→A를 번갈아 조건별 30회 이상 기록한다. 여러 조건은 시작 순서를 순환한다.
화면은 마지막 선택 입력 또는 아이템 사용부터 첫 표시와 첫 성공 입력까지 녹화한다. 시간(ms)은 프레임 차이 × 1000 / 고정 녹화 fps로 구한다. 가변 영상은 타임스탬프를 쓴다.
스크롤 구간은 같은 시작점에서 같은 속도로 10초간 움직인다. 실제 프레임 시간은 기기에서 제공하는 측정값만 사용한다. 녹화 fps를 게임 fps로 대체하지 않는다.
결과 CSV는 조건 행을 복사해 회차별로 채운다. 미지원 값은 비워 둔다. 성공한 시간의 중앙값과 오름차순 ceil(0.95×표본수)번째 값, 전체 실패 수를 함께 보고한다.
내용 누락, 오선택, 오류가 있으면 성능 평가를 보류한다. 멈춤이나 심한 저하 시 크기를 더 늘리지 않는다. 예상값은 검증 가설이며 기기별 속도를 보장하지 않는다.`;
const save = (id, files) => fs.writeFileSync(folder + id + '.zip', zipSync(files, {mtime:new Date(2026,0,1),level:6}));
const csv = rows => strToU8('\uFEFF'+rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n');
function add(id, title, instructions, cases, metrics) {
  const dir = String(index.length+1).padStart(2,'0')+'-'+id;
  const file = data[id].file;
  const pack = fs.readFileSync(downloads+file);
  const item = 'bwiki:'+id.replaceAll('-','_')+'_test';
  const entries = unzipSync(pack);
  if (['hud-sampling','hud-queue','slot-dock'].includes(id) &&
      Object.keys(entries).some(path=>/\/ui\/(server_form|catlab)\.json$/.test(path))) {
    throw Error(id + ' must leave server forms untouched');
  }
  const hasItem = Object.entries(entries).some(([path, bytes])=>path.includes('/items/') && Buffer.from(bytes).toString().includes(item));
  if (!hasItem) throw Error(item);
  const header = ['조건','예상 결과','회차','최초 또는 예열','게임 빌드','기기','프로필','배율','입력','언어','FPS 제한','녹화 fps',...metrics,'실제 관찰','판정','증거 파일','비고'];
  const guide = [title,file,'/give @s '+item+(id==='actor-portrait'?'\n아이템을 들고 시작한다.':'\n아이템을 사용해 시작한다.'),instructions,'조건별 예상 결과',...cases.map(([key,value])=>key+' → '+value),'공통 측정법',common].join('\n\n');
  const files = {[file]:pack,'guide-ko.txt':strToU8('\uFEFF'+guide),'results.csv':csv([header,...cases.map(r=>r.concat(Array(header.length-2).fill('')))])};
  if (id==='radar-lab') {
    files['radar-preview.html']=strToU8(preview());
    fs.writeFileSync(folder+'radar-preview.html',files['radar-preview.html']);
  }
  save('test-'+id,files);
  for (const [key,value] of Object.entries(files)) all[dir+'/'+key]=value;
  index.push(dir+'   '+title+'   '+cases.length+'조건');
}

const timing = ['첫 표시 ms','첫 입력 성공 ms','선택 완료 ms','프레임 시간 p95 ms'];
const list = [...timing,'목표 ID','응답 ID','빈 칸 수','겹침 수'];
const motion = [...timing,'트랙 너비 px','채움 px','잔상 px','충전 첫 행 및 잘린 높이','피해 첫 행 및 잘린 높이','오입력 수'];
const scroll = '충전 12번과 피해 9번이 보이게 각각 끝까지 내린 뒤 두 번 왕복한다. 중간 위치에서도 반복한다. 휠, 터치, 패드로 각각 검사하고 경계에서 끌어 다른 탭이 눌리는지 확인한다. 일반 사용은 MOVE, 웅크린 채 사용은 STILL이다.';
add('motion-lab','창 전환 · 진행 막대 · 탭 위치 유지',
  scroll+'\n창 기준으로 제목의 상대 이동을 잰다. 막대가 움직이기 시작한 프레임을 0으로 두고 채움과 잔상 길이를 전체 트랙으로 나눈다. 프레임 시각 오차와 양 끝 픽셀 반올림을 함께 기록한다. STILL과 비교한다.',[
  ['MOVE 열기','제목이 위로 9 GUI 단위 이동, 탭과 닫기 입력 위치 고정'],
  ['MOVE 충전 0/200/종료 ms','채움 20 / 72.5 / 80%'],
  ['MOVE 피해 0/150/350/600 ms','빨강 35% 고정, 노랑 45 / 45 / 22.5 / 0%p'],
  ['MOVE 전환 도중 4회 교대','마지막 선택 요약만 남고 이전 잔상 없음'],
  ['STILL','제목과 막대 추가 움직임 없이 최종 80% 또는 35%'],
  ['MOVE 및 STILL 스크롤','각 목록의 행과 잘린 위치 유지, 숨긴 목록은 입력 무시']
],motion);
add('motion-reset','탭 재생성 대조군',scroll+'\n01과 다른 월드에서 같은 위치와 순서로 비교한다. 유지가 목적인 제품에서는 초기화가 불리할 수 있다.', ['MOVE','STILL'].map(m=>[m+' 왕복','두 목록 모두 맨 위로 복귀, 선택 탭과 최종 수치는 01과 동일']),motion);
const sizes = [10,100,500,2000];
const pick = '크기를 고른 뒤 방식을 선택한다. 각 조건에서 첫 항목, 중간, 끝을 각각 다시 열어 선택한다. 채팅 번호를 확인하고 큰 목록 직후 10개로 돌아와 남은 셀을 검사한다.';
add('shared-grid','버튼 상태별 중복 줄이기',pick+'\n같은 버튼에서 포인터 올리기, 누른 채 유지, 바깥에서 놓기를 녹화한다. 아래 수는 테스터의 셀 내부 선언 합계다.',sizes.flatMap(n=>['A','B','C'].map((m,i)=>[n+' '+m,`컨트롤 ${n*[22,9,11][i]}, 바인딩 ${n*[25,9,9][i]}, ${i===2?'호버 선과 누름 효과':'기본 상태 전환'}, ID=인덱스+1`])),list);
add('catalog-lab','두 줄 라벨 · 막대 · 구간 탐색',pick+'\nD는 구간 선택까지 시간에 넣는다. 목표 번호를 알려 주는 경우와 설명만 알려 주는 경우를 분리한다. 2000에서 마지막 범위 양 끝, 범위 및 본문 취소를 검사한다.',sizes.flatMap(n=>[
 [n+' A','두 라벨과 막대, 셀당 바인딩 9개'],[n+' B','한 라벨 두 줄과 같은 막대, 7개'],[n+' C','퍼센트 숫자만 표시, 3개'],[n+' D','범위 선택 후 최대 '+Math.ceil(Math.sqrt(n))+'개 B, 취소 시 무응답, 마지막 ID '+n]
]),list);
function finish(iterator) {
  for(let i=0;i<400;i++) if(iterator.next().value.tick!==i) throw Error('tick mismatch');
  return iterator.next().value;
}
const hud = '부하와 정책 순서로 선택한다. 0–399까지 액션바를 녹화한다. 중단은 아이템 재사용이다. 종료 시 채팅과 콘텐츠 로그의 JSON을 기록한다. elapsedMs는 실제 경과 시간, gameTicks는 게임 틱 차이다. 20 TPS가 유지되면 약 20초다. 수치는 팩과 같은 코드로 계산한 모의 상태다. 실제 네트워크 전달, 100명 접속 비용이나 화면 수신을 의미하지 않는다. 액션바는 진단용으로 매 단계 갱신한다.';
add('hud-queue','HUD 전송 순서와 밀림',hud+'\n5개 상태를 normal은 5틱마다, alert는 추가로 20틱마다 알림 한 자리를 예약하고, hot은 2틱마다 갱신한다. 액션바의 @ 뒤는 표본 틱이다. stale은 이미 더 새 값이 있는 발송 건수다. min/max는 채널별 발송 수의 양 끝이다.',
 ['normal','alert','hot'].flatMap(load=>['fifo','latest','ring'].map(policy=>{
   const r=finish(simulate(policy,load==='hot'?2:5,load==='alert'?20:0));
   return [load+' '+policy,`sent=${r.sent} peak=${r.peak} backlog=${r.backlog} stale=${r.stale} worstAge=${r.worstAge} min/max=${r.minPerChannel}/${r.maxPerChannel}`];
 })),['elapsedMs','gameTicks','sent','peak','backlog','stale','worstAge','minPerChannel','maxPerChannel']);
add('hud-sampling','HUD 조회 분산과 알림 유실',hud+'\n100개 가상 슬롯에 5개 값씩 둔다. sparse는 4틱마다 하나, burst는 102틱에 전부 두 번, hot은 처음 300틱 매번 전부, miss는 101틱의 알림 하나를 누락한다. total은 조회 합계, peak는 틱 최대, maxAge는 최장 미갱신 틱, staleTicks는 오래된 필드 수의 틱별 합이다.',
 ['sparse','burst','hot','miss'].flatMap(load=>['poll','rotate','instant','phased'].map(policy=>{
   const r=finish(run(policy,load));
   return [load+' '+policy,`total=${r.total} peak=${r.peak} maxAge=${r.maxAge} staleTicks=${r.staleTicks}`];
 })),['elapsedMs','gameTicks','total','peak','maxAge','staleTicks']);
add('json-ui-performance','기준 그리드', '버튼 수를 고르고 첫 화면에서 빈 이름과 아이콘을 센다. 첫 행부터 끝까지 내려 끝 버튼을 누른 뒤 다시 열어 첫 버튼을 누른다. 03과 비교할 때 각 팩의 레이아웃 차이도 적는다.',[100,500,1000,2000].map(n=>[n+'개','처음부터 내용 표시, 첫 번호 1과 끝 번호 '+n]),list);
add('collection-view-order','컬렉션과 view 순서','A(always)와 V(조건 없음)를 같은 개수로 번갈아 연다. 입력 전 첫 화면을 촬영한 후 스크롤과 재열기로 누락 여부를 비교한다. 5000개 이상은 겹치는 부하 시험이라 제외한다.',[100,2000].flatMap(n=>['A','V'].map(m=>[m+' '+n,'양쪽 모두 첫 화면부터 이름과 설명 표시, 속도 우위 미확정'])),list);
add('hud-expression-cost','HUD 공통 식과 칸별 식','아이템을 들고 사용할 때마다 아래 순서로 바뀐다. 같은 칸 수끼리 비교한다. 각 모드를 10초간 관찰하되 심하게 느려지면 즉시 다른 슬롯을 선택한다. 칸별 512는 기존 기록에서 1–2 fps까지 하락해 기본 시험에서 생략해도 된다. 바닐라 제목이 함께 보일 수 있다.',[
 ...['공통','칸별'].flatMap(m=>[64,256,512].map(n=>[m+' '+n,m==='공통'?'아이콘과 수량 갱신, 비교 기준':'표시 내용 유지, 많은 칸에서 프레임 저하 가능'])),['끄기 또는 내려놓기','시험 표시 해제와 프레임 회복 확인']
],[...timing,'평균 fps','누락 칸','회복 ms']);
add('slot-dock','개인 인벤토리와 상자에 가상 버튼 붙이기',
`생존 시험 월드에 일반 상자와 두 칸짜리 큰 상자를 따로 준비한다. 빈 커서로 시험한다. 다른 팩, 자동 분류, 호퍼, 다른 플레이어, 주변 드롭 아이템을 배제한다. J 시험은 지상에서 한다. 실제 물건을 집거나 버릴 필요가 없다.
관찰은 일반 사용 또는 /scriptevent bwiki:dock watch 로 시작한다. 600틱 안에 대상 창을 열고 한 종류의 버튼만 3회 누른 뒤 닫는다. P는 한 번 켜지면 유지되므로 다시 열어 반복한다. 종료는 창 밖에서 /scriptevent bwiki:dock stop 이다. 매 회 새로 시작한다.
먼저 창 밖에서 실제 점프 입력을 기록한다. J를 검사할 때 물리 점프 키를 누르지 않는다. 같은 기기에서 무입력, A/B, P의 로그와 대조한다. J와 일치하는 Jump가 반복되고 대조군이 조용할 때만 후속 검증한다. 패드 확인 키와 점프가 같으면 분리해 기록한다.
연결 시험은 웅크린 채 사용하거나 /scriptevent bwiki:dock bridge 로 시작한다. 100틱 안에 창을 열고 150틱까지 유지한다. X 또는 기존 닫기로 나간 뒤 별도 폼이 뜨면 Info 또는 Help를 직접 고른다. 다른 UI가 열려 있어도 UserBusy가 나올 수 있다. 최대 30회, 10틱 간격이다. 폼이 먼저 뜨거나 busy=0이면 닫기 연동 증거로 쓰지 않는다. 응답이 없으면 600틱 뒤 관찰을 끝낸다.
채팅과 콘텐츠 로그의 [Dock 시작틱 +경과틱]을 녹화와 맞춘다. playerDiff와 chestDiff는 처음과 끝에 종류나 개수가 다른 칸 수다. 처음 상호작용한 상자만 추적한다. n/a와 unknown은 확인 불가다. 중간 이동, 내구도, 이름, 커서 상태는 별도 녹화한다. 커서 이동이나 월드 드롭이 보이면 중단한다.
Desktop 왼쪽과 Pocket 위쪽을 확인한다. 작은 화면에서 조합법 스크롤, 제목, 닫기, 첫 행에 손이 닿는지 별도 기록한다. P는 로컬 이벤트, J는 미확인 입력 가설, X는 닫기 시험이다. 폼 응답은 A/B의 서버 전달 증거가 아니다.`,
[
 ['watch 창 밖 점프','Jump 입력 대조군. 없으면 J 판정 보류'],
 ['bridge 창 열지 않기','100틱 부근 폼 시도, Info 선택 시 form=0, busy=0 예상'],
 ['bridge 일반 폼 취소','cancelled, 선택 번호 없음'],
 ['작업대와 통, 엔더 상자','공유 패널 상속에 따른 노출 여부 기록. 원치 않는 표시도 보고'],
 ...['개인 인벤토리','작은 상자','큰 상자'].flatMap(screen=>[
  ['watch 무입력','도구 모음 하나, A와 INFO 기본값, 입력 배경값 기록'],
  ['watch B → A','HELP → INFO, 기존 칸 변화 없음'],
  ['watch P','초록 표시가 켜지는지 관찰, 서버 선택 번호 없음'],
  ['watch J','Jump 미발생이 기본 가설. 입력마다 눌림과 해제, 창 유지 여부 확인'],
  ['watch X','닫기 시도. 추가 폼 없음'],
  ['bridge X → Info','UserBusy 뒤 폼이 열리면 form=0'],
  ['bridge 기존 닫기 → Help','같은 조건에서 form=1. 닫기 원인 구별 불가'],
  ['경계, 패드 이동, 스크롤','인접 칸 오입력 없음. 작은 화면의 조합법 영역 겹침 주의']
 ].map(([key,value])=>[screen+' '+key,value]))
],['시작틱','경과틱','창 유지','커서 변화','Jump 눌림/해제','busy','form','playerDiff','chestDiff','오입력 수','겹친 영역']);
add('radar-lab','지형 HUD와 레이싱 코스',
`새 시험 월드에서 Radar Lab BP와 RP만 켠다. 다른 title 기반 HUD는 끈다. 전체 명령 형식은 /scriptevent bwiki:radar demo_a 이다. 마지막 인자를 아래 모드로 바꾼다. 일반 사용 순서는 demo_a → demo_b → terrain → held → off 이다. 손 없이 시험하려면 명령을 사용한다.
demo_a와 demo_b의 점은 합성 경로다. 자연 지형에서는 terrain으로 전환한다. 북쪽 위, 동쪽 오른쪽이다. 4블록 간격으로 지표 9×9개를 읽고 4틱마다 9칸을 갱신한다. 같은 자리에서 40틱 이상 대기한다. 잔디·물·모래 경계, 나뭇잎, 지붕과 동굴을 각각 촬영한다. 회색빛 어두운 칸은 아직 값을 얻지 못한 곳이다.
전용 서버 콘솔은 scriptevent bwiki:course A 0 0 으로 오버월드의 코스와 중심 X Z를 잠근다. B도 같은 형식이며 scriptevent bwiki:course unlock 으로 잠금을 푼다. 같은 차원 참가자는 웅크리고 시험 아이템을 사용해 join할 수 있다.
잠금이 없는 시험 월드에서는 기준 플레이어가 중심에 서서 race_a 또는 race_b로 지정한다. 같은 차원의 동료는 각자 join을 실행한다. 명령 권한이 필요한 시험용 구성이며 다른 차원과 불참자는 제외한다. 마지막 지정 위치가 코스 중심이 된다. 코스 그림은 예제이며 월드에 도로를 생성하지 않는다.
표식은 본인 청록, 나머지 주황·분홍·보라다. 관전자마다 자리를 배정한다. 별도 참가자를 중앙, 동서남북 32블록, 64와 65블록으로 옮기고 화면을 캡처한다. 모서리 기준 실제 변위(px)를 지도 그림 폭(px)으로 나누고 128을 곱해 블록 단위로 복원한다. 배경 테두리는 제외한다. 고정 카메라로 영상 프레임과 status를 맞춘다.
status는 서버 생성 프레임 수·조회 시도·미확인 수·마지막 문자열이다. 실제 전송 또는 렌더링 성공을 의미하지 않는다. off 후 다른 제목 복귀까지 확인한다. 초당 프레임과 입력 지연은 표시 전후 각각 측정한다. 플레이어 정의를 쓰는 Radar Geo는 다른 시험 월드에서 별도 ZIP으로 실행한다.`,
[
 ['demo_a','회색 A 코스와 경로를 따라 움직이는 합성 점 네 개'],
 ['demo_b','회색 B 코스로 변경, A 잔상 없음'],
 ['terrain 정지','최대 9회 갱신 후 81칸 시도, 스캔 시작점부터 마지막까지 32틱'],
 ['terrain 4블록 동쪽','같은 지형이 왼쪽 한 칸으로 이동, 새 열 갱신'],
 ['terrain 수면과 모래','물은 파랑, 모래는 황토색. 최상단 블록과 대조'],
 ['terrain 지붕 아래','실내 바닥 대신 지붕이나 수관이 보일 수 있음'],
 ['terrain 음수 좌표','원점을 지나도 동서 및 남북 방향 유지'],
 ['terrain 동료','terrain 참여자만 같은 차원에서 범위 안 표시'],
 ['held 빈손','표시 지움, 새 조회 없음'],
 ['held 나침반','주 손 나침반 선택 시 지형 재개'],
 ['held 채운 지도','바닐라 손 지도와 HUD를 함께 비교. 축척과 색 차이 기록'],
 ['off 채운 지도','바닐라 지도만 비교 기준으로 남음'],
 ['콘솔 A 0 0 잠금','웅크린 채 시험 아이템을 사용해 참가, 플레이어 race_b 요청은 거절'],
 ['콘솔 B 32 0 변경','참가자 지도 교체, X=64 Z=0의 점은 68과 45. 종료 시 unlock'],
 ['race_a 중앙','지정자의 점이 중앙 45와 45'],
 ['join 동쪽 32','오른쪽 약 1/4, x=68'],
 ['join 북쪽 32','위쪽 약 1/4, z=23'],
 ['join 서쪽 64','왼쪽 경계 x=0'],
 ['join 동쪽 65','지도 범위 이탈로 점 숨김'],
 ['join 4명','모두 다른 위치이면 자기 포함 최대 4점'],
 ['join 5명 이상','표시 한도 4점. 이탈 뒤 빈자리 재사용'],
 ['race_b 같은 위치에서','같은 차원 참가자의 코스 B 교체'],
 ['차원 이동 및 이탈','참여 종료, 남은 사람 화면에서 점 제거'],
 ['status','R7: + 코스 + 좌표 16자리, 지형일 때 81자 추가'],
 ['일반 제목 동시 사용','다른 제목과 채널 경쟁 여부, 누락과 복원 시간 기록'],
 ['off','HUD 종료와 원래 제목 확인']
],['인원','서버 틱','폭 px','중심 x','중심 y','표식 x','표식 y','예상 블록','실제 블록','지연 ms','프레임 p95 ms','누락 칸','payload']);
addTrials(add);
all['interaction.html']=fs.readFileSync(new URL('../static/labs/interaction.html',import.meta.url));
all['field-suite.md']=fs.readFileSync(new URL('../native-notes/field-suite.md',import.meta.url));
all['report.html']=strToU8(report());
fs.writeFileSync(folder+'report.html',all['report.html']);
all['START-ko.txt']=strToU8('\uFEFFBedrock UI 실측 키트\n\n'+index.join('\n')+'\n\n각 폴더의 guide-ko.txt부터 읽는다. results.csv는 예상값과 빈 관찰 칸을 포함한다. 01과 02는 별도 월드에서 비교한다. 05와 06은 모의 입력이다. 12–17은 추가 실험이다. 17번은 아이템을 들고 시험한다. Geo 두 판은 별도 압축으로 설치한다. results.csv의 판정은 통과, 실패, 보류, 미지원으로 기입한다. report.html에서 파일을 읽어 회차별 결과를 비교한다.\n\n'+common);
save('ui-field-kit',all);
console.log(index.join('\n'));

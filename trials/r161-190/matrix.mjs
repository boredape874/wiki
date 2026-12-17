// Only the active resource pack can select grading; the BP does not switch it.
const rgb=x=>[x,x,x];
export const profiles={
  neutral:{}, gray:{saturation:rgb(0)}, gain:{gain:[1,1.6,1]}, offset:{offset:[0,.12,0]},
  contrast2:{contrast:rgb(2)}, contrast4:{contrast:rgb(4)},
  shadow:{shadows:{enabled:true,shadowsMax:.5,gain:[.4,.75,1.6]}},
  highlight:{highlights:{enabled:true,highlightsMin:2,gain:[1.6,.65,.35]}},
  split:{shadows:{enabled:true,shadowsMax:.5,gain:[.4,.75,1.6]},highlights:{enabled:true,highlightsMin:2,gain:[1.6,.65,.35]}},
  hable:{operator:'hable'},reinhard:{operator:'reinhard'},aces:{operator:'aces'},
  dark:{gamma:rgb(1.6)},light:{gamma:rgb(2.8)},border:{},hdr:{}
};
export function grade(id,profile){
  const {operator='generic',shadows,highlights,...values}=profiles[profile];
  return {format_version:'1.21.90','minecraft:color_grading_settings':{
    description:{identifier:id},color_grading:{
      midtones:{contrast:rgb(1),gain:rgb(1),gamma:rgb(2.2),offset:rgb(0),saturation:rgb(1),...values},
      temperature:{enabled:true,temperature:6500,type:'color_temperature'},
      ...(shadows?{shadows}:{}),...(highlights?{highlights}:{})
    },tone_mapping:{operator}}};
}
// Each row is [requested profile, scene, observer action]. Controls remain usable
// when production post-processing is not available.
const N='neutral',G='gray';
const chart=(...names)=>names.map(p=>[p,'chart','같은 색표와 회색 램프 촬영']);
const variants=[
  chart(N,G),chart(N,'gain','offset'),chart(N,'contrast2','contrast4'),
  chart(N,'shadow','highlight','split'),chart(N,'hable','reinhard','aces'),chart(N,'dark','light'),
  [[N,'walk','평원과 사막 사이를 직접 왕복'],['border','walk','같은 경로 왕복']],
  [['border','near','플레이어와 카메라를 같은 쪽에 두기'],['border','far','반대쪽 카메라 지점 사용. 양쪽에서 반복']],
  [[N,'lamp','블룸 끄기'],[N,'lamp','블룸 켜기']],
  [[N,'lamp','일반 PNG. 블룸 끔과 켬'],['hdr','hdr','HDR 전용 팩. 블룸 끔과 켬']],
  [[N,'chart','전면 판 없음'],[N,'glass','FOV를 바꾸고 판 경계 확인']],
  [[N,'flat','평탄 노멀 앞에서 색 띠 관찰'],[N,'slope','경사 노멀 앞에서 색 띠 관찰']],
  [[N,'smooth','거칠기 0'],[N,'rough','거칠기 255'],[N,'flat','거칠기 128']],
  [[N,'depth','안개 기본'],[N,'fog','거리 안개 4~18블록']],
  [[N,'glass','한 겹'],[N,'double','두 겹'],[N,'quad','네 겹']],
  [[N,'glass','균일 판'],[N,'grain','정지 노이즈'],[N,'drift','이동 노이즈']],
  [[N,'walk','효과 없는 기본 HUD'],[N,'walk','호박·망원경·빙결·피격·메뉴 중 하나씩 직접 조작']],
  [[N,'walk','포탈 밖에서 촬영'],[N,'walk','체험용 포탈에 직접 진입. 전환 직전 판독']],
  [[N,'walk','고정 시점 대조'],[N,'nausea','동의한 실험자만 직접 명령으로 8초 실행']],
  [[N,'walk','수면 바로 위'],[N,'walk','같은 표적을 수면 바로 아래서 촬영']],
  [[N,'motion','월드 이동 띠와 HUD의 정적 색표 비교'],[N,'source','외부 후보 RP가 제공하는 화면 참조를 대조. 없으면 hold']],
  [[N,'water','반사 수면과 이동 표식이 함께 보이게 조준'],[N,'water','같은 위치에서 표식이 시야 밖으로 나가도록 회전']],
  [[N,'chart','출력 해상도 유지. 내부 렌더 배율 기본'],[N,'chart','지원 배율 또는 업스케일러 한 개만 변경']],
  [[N,'motion','움직이는 색 띠'],[N,'cells','고정 다각형 무늬 대조'],[N,'source','실제 장면을 변환하는 별도 후보 필요. 없으면 hold']],
  [[N,'chart','HUD와 월드 동시 촬영'],[G,'chart','HUD와 월드 동시 촬영']],
  [[N,'form','폼 전·중·후 촬영'],[G,'form','폼 전·중·후 촬영']],
  [[N,'form','서버 폼 비교'],[N,'motion','설정 화면을 직접 열어 동일 영역 촬영']],
  [[N,'cycle','폼 세 번 열기'],[G,'cycle','정적 흑백에서 폼 세 번 열기. 자동 전환은 별도 판정']],
  [[N,'walk','두 기기 모두 대조'],[N,'local','한 명만 청색 HUD. 역할 교환. 개인 VV 전환은 별도 판정']],
  [[N,'bench','동일 장면 60초 이상 기록'],[G,'bench','흑백으로 60초 이상 기록 후 중립 복귀']]
];
export const cases=variants.flatMap((rows,i)=>rows.map(([profile,scene,action],j)=>{
  const n=i+161,m='ABCD'[j],key=n+m;
  return {n,m,key,profile,scene,action,cmd:'/scriptevent vv:run '+key+(scene==='nausea'?' confirm':'')};
}));

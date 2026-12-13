# 넷이즈 가이드 대조: 게임 실측 과제 (2026-12-13)

넷이즈 중국판 개발 가이드(원문 저장소 MCNeteaseDevs/netease-bedrock-wiki 커밋 894160b의 `mcguide/`)와 위키를 대조해 나온 항목 중 게임 클라이언트에서 봐야 하는 것만 모았다. 대조 보고서는 project-files `compare/netease-vs-wiki.md`.

## 공통
- 환경: 화면·렌더·입력 항목은 클라이언트 **1.26.70.3**, 서버 쪽 항목은 BDS 1.26.65.1. 결과에 버전을 적는다. 1.26.65 클라이언트가 꼭 필요한 항목은 없다. 구버전 format 동작은 재지 않는다.
- 결과: mcbe-dev/wiki 저장소 브랜치 `research/netease-guide-compare`의 `native-notes/netease-guide/results-measure.md`에 커밋·푸시(작성자 debe3721@gmail.com, 공동작성자 표기 없음). 시험 팩은 같은 폴더 `measure-packs/`. 푸시 전 `git pull --rebase`. 다른 저장소에는 올리지 않는다.
- 항목마다: ID, 판정(넷이즈 맞음 / 위키 맞음 / 둘 다 아님 / 측정 불가), 환경, 절차 한두 줄, 관찰값(로그 원문, 숫자), 스크린샷 경로.
- 클라우드 BDS 1.26.70.3에서 이미 끝낸 것(다시 하지 않음): food 필드, 레시피 unlock·durability·중복 id·석재 절단기 count·단조 addition, 네임스페이스 없는 아이템, lookat·behavior.peek·part_visibility 거부, hell_cave_carver 거부, feature 규칙 Molang, rideable 기본 인원·좌석 재배치, 낙하 블록 물리 상수, `/give` 컴포넌트 NBT, 팩 제거 후 블록 유지, `netease:*` 거부. 결과는 `bds-1-26-70/RESULTS.md`.
- 리버싱 과제(`tasks-reverse.md`)의 결과가 먼저 나오면 그것으로 "키가 없음"이 확정된 항목은 건너뛴다.

| ID | 확인할 주장 | 넷이즈 문서 | 위키 대상 | 참/거짓 관찰 기준 |
|---|---|---|---|---|
| M-N01 | 머티리얼 `stencilRef`/`stencilReadMask`/`stencilWriteMask` 117로 만든 외곽선이 UI·다른 엔티티와 섞이지 않고 정상 동작한다 (위키는 32 이하 권고) | `16-美术/7-材质与着色器/2-内置材质清单.md` | `rendering/materials-and-shaders.mdx` | 117과 20으로 같은 외곽선 엔티티를 만들어 인벤토리 미리보기·채팅 창을 열었을 때 깨짐이 다르면 위키 권고가 맞음 |
| M-N02 | 외곽선 깊이 조합 `depthFunc: Always`, `slopeScaledDepthBias 0.1`(+OGL 0.5)이 z-fighting을 줄인다 | 같은 문서 | 같은 페이지 depthBias 절("효과 안 보임") | 같은 위치 겹친 면에서 값 있음/없음 스크린샷 비교. 차이가 보이면 넷이즈 맞음 |
| M-N03 | `stencilRefOverride: 0`이면 `stencilRef` 대신 버퍼 현재값을 쓴다 | `3-材质配置说明.md` | 같은 페이지 | 0/1로 같은 스텐실 테스트를 걸어 통과 여부 차이 |
| M-N04 | 렌더러 키가 동작한다: `panorama_renderer` `#texture`로 배경 교체, `animated_gif_renderer` `#gif_path`, `qr_code_renderer` `#qr_code_content`, `progress_bar_renderer` `is_storage_bar: true` 색 변화, `paper_doll_renderer` `#animation_to_play` 1회 재생 | `18-界面与交互/80-PropertyBag.md` | `json-ui/renderers/*.mdx` | 각 키를 `property_bag`에 넣은 컨트롤과 뺀 컨트롤 비교 화면 |
| M-N05 | `screen`의 `is_modal` 기본이 true다(아래 화면 입력이 막힘) | `18-界面与交互/30-UI说明文档.md` | HOST-54 | `is_modal` 생략한 화면을 HUD 위에 띄우고 아래 화면 버튼이 눌리는지 |
| M-N06 | `close_on_player_hurt: true` 화면은 피해를 받으면 닫힌다. `load_screen_immediately`는 첫 프레임부터 그린다 | 같은 문서 | HOST-54 | 화면을 연 채 `/damage`, 닫히면 맞음 |
| M-N07 | `selection_wheel`은 `gamepad_cursor_deflection_mode: true`가 있어야 패드로 칸 선택 가능 | 같은 문서 | `json-ui/input-buttons-toggles.mdx` | 패드(또는 패드 에뮬)로 키 있음/없음 비교 |
| M-N08 | `flip_book` 애니메이션 시작 프레임 키가 `initial_frame`이다 (위키 ANI-09는 `initial_uv`) | `18-界面与交互/19-控件属性动画.md` | `json-ui/images-and-animation.mdx` | 같은 스프라이트 시트에 각 키만 다르게 두고 첫 프레임 위치 |
| M-N09 | 글리프 폰트의 투명 픽셀 RGBA가 전부 0이 아니면 글자가 이상하게 나온다 | `50-常见问题答疑/60-...打包错误信息汇整.md` 34번 | `rendering/textures-and-atlases.mdx` glyph 절 | `glyph_E1.png`에 RGB≠0, A=0 픽셀을 둔 판과 0인 판 비교 |
| M-N10 | 블록 텍스처 이름 `이름:번호`는 `terrain_texture.json` 항목의 `textures` 배열 번호를 고른다(리버싱 R-N07: 정규식 `^(\w+):([0-9]+)$`, 범위 밖이면 0번). 32비트를 넘는 번호는 `stoi` 예외로 게임이 꺼진다는 넷이즈 주장 | 같은 문서 40번 | `rendering/textures-and-atlases.mdx` | `textures`가 2개인 항목을 블록 `material_instances`에서 `이름:1`로 불러 두 번째 그림이 나오면 맞음. `이름:5`(범위 밖)는 첫 그림인지. `이름:99999999999`로 월드 진입 시 크래시 여부와 로그 |
| M-N11 | `textures/preload_textures_list.json`에 넣은 UI 텍스처는 첫 표시 때 깜빡이지 않는다 | `20-玩法开发/18-性能优化/内存优化.md` | 없음 | 건너뜀: R-N01에서 클라이언트에 문자열 없음(국제판에 없음). 큰 텍스처 화면 첫 열기 녹화 비교 |
| M-N12 | 리소스팩 `textures/flipbook_textures_items.json`으로 아이템 아이콘을 애니메이션한다 | `1-自定义物品/6-自定义物品贴图使用序列帧动画.md` | `rendering/attachables-and-items.mdx` | 건너뜀: R-N01에서 클라이언트에 문자열 없음(국제판에 없음). 인벤토리 아이콘 움직임 |
| M-N13 | `blocks.json`의 `use_colormap`으로 커스텀 블록을 생물군계 색으로 물들인다 | `2-自定义方块/2-功能.md` | `rendering/block-rendering.mdx` | 건너뜀: R-N01에서 클라이언트에 문자열 없음(국제판에 없음). 평원·사막에서 색 차이 |
| M-N14 | alpha_test(`terrain_alpha`) 블록은 일정 거리 밖에서 그려지지 않고 blend는 그려진다 | `2-自定义方块/1-JSON组件.md` render_layer 절 | `rendering/block-rendering.mdx` render_method 절 | `render_method: alpha_test`와 `blend` 블록을 나란히 두고 거리를 늘리며 사라지는 거리 기록 |
| M-N15 | attachable에 render controller를 두 개 넣어 1인칭에서 팔 모델을 같이 그릴 수 있다 | `1-自定义物品/9-自定义3D物品/3-...攻击效果（上）.md` | `rendering/attachables-and-items.mdx` | 1인칭에서 두 번째 컨트롤러의 지오메트리가 보이면 맞음 |
| M-N16 | 갑옷 attachable `geometry.humanoid.armor.helmet`과 `parent_setup`의 `variable.helmet_layer_visible = 0`이 스킨 겉 레이어를 숨긴다 | `1-自定义物品/3-自定义盔甲.md` | `content/items.mdx` 갑옷 절 | 값 0/1에서 모자 레이어 표시 비교 |
| M-N17 | 클라이언트 생물군계 `water_surface_transparency`, `water_fog_distance`(R-N01: 클라이언트 1.26.65·1.26.70.3에 문자열 있음)가 수면 투명도·수중 시야를 바꾼다 | `4-自定义维度/2-群系地貌.md` §4-2 | `content/biomes-and-dimensions.mdx` | 값 극단 두 개 스크린샷 |
| M-N18 | 엔티티에 render controller가 여럿이면 순서가 보장되지 않고, `materials`에서 `{"*": a}` 뒤 `{"head": b}`가 부위별로 덮어쓴다 | `3-自定义生物/01-自定义基础生物.md` §7.1 | `rendering/render-controllers.mdx` | 머리만 다른 머티리얼로 보이면 덮어쓰기 맞음 |
| M-N19 | 팩을 뺀 월드의 커스텀 블록이 클라이언트에 어떻게 보이는가 (BDS는 typeId가 그대로 남고 팩을 다시 넣으면 복구됨, 넷이즈는 "알 수 없는 블록, 갱신된 서브청크는 영구 소실") | `2-自定义方块/0-自定义方块概述.md` | `content/blocks.mdx` | 싱글 월드에서 팩 빼고 열기, 옆 블록 부수기, 팩 복귀 후 남는지 |
| M-N21 | 라벨에 중국어(예: `中文测试`)가 있으면 `font_type`이 unicode로 강제된다 (리버싱 R-N08: 위키 TXT-03은 글꼴에 글자가 있는지로 갈린다고 봄, 중국어 실측 없음) | `18-界面与交互/30-UI说明文档.md` label 주 | `json-ui/text-and-localization.mdx` TXT-03 | `font_type: smooth`, `MinecraftTen`, 기본 라벨에 같은 중국어 문장을 넣어 글꼴 모양 비교. smooth가 자기 글꼴을 유지하면 위키 맞음 |
| M-N20 | JSON UI `Update`류 갱신이 초당 30회다 | `18-界面与交互/30-UI说明文档.md` | 없음 | 매 프레임 바뀌는 바인딩(예: 시간)을 화면에 그려 60fps 이상에서 갱신 횟수 측정. 어렵으면 측정 불가로 |

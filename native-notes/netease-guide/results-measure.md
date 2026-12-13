# 넷이즈 가이드 대조: 게임 실측 결과 (2026-12-13 ~ 14)

과제는 `tasks-measure.md`, 팩 소스는 `measure-packs/`, 사진은 `measure-packs/shots/`, 로그는 `measure-packs/logs/`에 있다.

환경: 모든 항목을 Windows 클라이언트 **1.26.70.3**, 싱글 월드, 평지 `plains`에서 쟀다. 따로 적지 않은 시야 거리는 80청크다. 1.26.65와 다른 플랫폼은 재지 않았다. `ne-N`은 사례 이름이다.

## 요약

| ID | 판정 | 한 줄 결과 |
|---|---|---|
| M-N01 | 넷이즈 맞음 (시험한 범위) | 스텐실 117 외곽선과 20 외곽선이 월드, 인벤토리, 채팅에서 똑같이 나온다 |
| M-N02 | 위키 맞음 | `slopeScaledDepthBias` 0.1, 10, -10이 없을 때와 픽셀까지 같다 |
| M-N03 | 넷이즈 주장 틀림 (위키에는 설명 없음) | `stencilRefOverride` 0과 1의 화면이 같다 |
| M-N04 | 넷이즈 맞음 (전달 방식 제한 있음) | 키가 모두 동작한다. 파노라마는 바인딩으로 줘야 그려졌다 |
| M-N05 | 위키 맞음 | `is_modal`을 빼면 false와 같다 |
| M-N06 | 넷이즈 맞음 (피해 종류에 따라) / `load_screen_immediately`는 측정 불가 | 공격류 피해에만 닫힌다. 서버 폼도 닫힌다 |
| M-N07 | 측정 불가 | 패드와 패드 에뮬레이터가 없다 |
| M-N08 | 위키 맞음 (이름), 효과는 안 보임 | `initial_frame`은 모르는 속성, `initial_uv`는 받지만 첫 칸이 바뀌지 않는다 |
| M-N09 | 넷이즈 주장 재현 안 됨 | 투명 픽셀 색이 있는 글리프와 없는 글리프가 같다 |
| M-N10 | 넷이즈 맞음 (`blocks.json`) | 번호가 배열 칸을 고르고, 2147483648부터 게임이 꺼진다 |
| M-N11~13 | 건너뜀 | 국제판에 문자열이 없다 |
| M-N14 | 넷이즈 맞음 | `alpha_test`만 멀리서 사라진다. 시야 12청크에서 약 96~110, 32청크 이상에서 약 160블록 |
| M-N15 | 넷이즈 맞음 | 두 컨트롤러의 지오메트리가 1인칭에 함께 나온다 |
| M-N16 | 넷이즈 맞음 | `parent_setup`에서 0을 주면 플레이어의 `helmet` 본이 숨는다 |
| M-N17 | 일부만 맞음 | `water_surface_transparency`는 듣고, `water_fog_distance`는 듣지 않는다 |
| M-N18 | 덮어쓰기는 넷이즈 맞음, 순서는 판단 불가 | 뒤에 적은 부위가 이긴다. 시험한 3개는 목록 순서로 그려졌다 |
| M-N19 | 넷이즈와 다름 | 팩을 빼면 흙 모양으로 보이고, 옆 블록을 바꿔도 팩을 되돌리면 모두 복구된다 |
| M-N20 | 측정 불가 | 주장 대상이 중국판 Python 콜백이다 |
| M-N21 | 위키 맞음 | `smooth`는 중국어에서도 자기 글꼴을 쓴다 |

## M-N01 외곽선 스텐실 값

- 절차(`ne-5`): 몸통이 `stencilRef`, `stencilReadMask`, `stencilWriteMask`를 모두 117(또는 20)로 쓰고, 부풀린 외곽선이 `NotEqual`, `depthFunc: Always`로 그리는 엔티티 둘을 세웠다. 117 앞에는 흙 블록, 사이에는 갑옷 거치대를 뒀다.
- 관찰: 두 외곽선의 모양이 같다. 117의 외곽선은 흙 블록을 뚫고 보인다. 서바이벌 인벤토리(플레이어 미리보기 포함)와 채팅 창을 연 상태에서도 화면 부품, 미리보기, 거치대가 깨지지 않았다.
- 한계: 문, Ore UI 화면, 조준점과 겹치는 경우는 보지 않았다. 위키의 "32를 넘기지 않는다"를 뒤집는 근거로는 부족하고, "117에서도 인벤토리와 채팅은 멀쩡했다"까지만 말할 수 있다.
- 사진: `m-n01-outline.png` (월드, 인벤토리, 채팅)

## M-N02 깊이 편향

- 절차(`ne-10`): 빨간 상자와 앞면이 같은 평면에 있는 작은 파란 상자를 렌더 컨트롤러 둘로 겹쳤다. 같은 자리, 같은 카메라에서 파란 상자의 머티리얼만 바꿨다.
- 관찰: `depthFunc: LessEqual`만 준 것을 기준으로 650x340 영역에서 다른 픽셀 수(채널 차이 24 초과).

| 파란 상자 머티리얼 | 다른 픽셀 |
|---|---|
| `slopeScaledDepthBias: 0.1` | 0 |
| `slopeScaledDepthBias: 0.1`, `slopeScaledDepthBiasOGL: 0.5` | 0 |
| `slopeScaledDepthBias: 10.0` | 0 |
| `slopeScaledDepthBias: -10.0` | 0 |
| 기본 (`entity_alphatest`) | 858 |
| `depthFunc: Always` | 27521 |

- 결론: 면 싸움을 없앤 것은 `depthFunc: Always`뿐이다. `Always`는 뒷면까지 앞에 그린다.
- 사진: `m-n02-depth-bias.png` (위 왼쪽부터 기본, LessEqual, 0.1, 0.1+OGL, 10, -10, Always)

## M-N03 `stencilRefOverride`

- 절차(`ne-5`): 빨간 몸통이 스텐실에 5를 쓴다. 조금 큰 파란 겉상자는 `stencilFunc: Equal`로 검사한다. 파랑이 보이면 통과다.

| 겉상자 | 결과 |
|---|---|
| `stencilRef` 5, 키 없음 / 0 | 통과 / 통과 |
| `stencilRef` 7, 키 없음 / 0 / 1 | 실패 / 실패 / 실패 |
| `stencilRef` 없음, 키 없음 / 0 / 1 | 셋 다 몸통 위에서 실패, 몸통 밖 테두리(버퍼 0)에서만 통과 |

- 결론: 0일 때 버퍼의 현재값을 기준으로 썼다면 `Equal`은 어디서나 통과해야 한다. 그렇지 않았으므로 넷이즈의 설명은 국제판에 맞지 않는다. `stencilRef`가 없으면 값과 상관없이 0과 비교했다. 이 구성에서는 0과 1의 차이를 만들지 못했다.
- 사진: `m-n03-stencil.png`

## M-N04 렌더러 키

`property_bag`에 값을 적은 컨트롤을 HUD에 올려 봤다.

| 키 | 결과 |
|---|---|
| `qr_code_renderer` `#qr_code_content` | 값이 있으면 QR이 그려진다. 키가 없거나 빈 문자열이면 아무것도 없다 (`ne-1`) |
| `progress_bar_renderer` `is_storage_bar: true` | 절반일 때는 일반 막대와 같은 `primary_color`, 가득 차면 `full_storage_color`로 바뀐다. 일반 막대는 가득 차도 그대로다 (`ne-1`) |
| `paper_doll_renderer` `#animation_to_play` | 값이 `animation.react_confirm_1`이 되면 한 번 재생하고 기본 자세로 돌아온다. `react_confirm_1`(접두사 없음), `animation.success`, `animation.player.attack.rotations`, `animation.player.move.legs`는 변화가 없었다 (`ne-1`) |
| `animated_gif_renderer` `#gif_path` | 디스크 절대 경로만 그려졌다(`/`와 `\` 둘 다). `textures/...` 꼴은 확장자가 있어도 없어도 비었다. `#pause_gif: true`는 첫 장에서 멈췄다 (`ne-2`) |
| `panorama_renderer` `#texture` | `property_bag`에 직접 적은 값은 13가지 모두 비었다. 다른 이름의 속성에 값을 두고 `view` 바인딩으로 `#texture`와 `#texture_file_system`에 넘기면 그려졌다 (`ne-1`, `ne-2`, `ne-3`, `ne-8`) |

파노라마에서 그려진 조합은 `textures/ne2/pano` + `InUserPackage`와, 확장자를 포함한 절대 경로 + `RawPath`다. 둘 다 `rotation: gesture_x`, `bilinear: true`였다. 같은 값을 `property_bag`의 `#texture`에 바로 적으면 비었다.

```json
"property_bag": { "#t": "textures/ne2/pano", "#f": "InUserPackage" },
"bindings": [
  { "binding_type": "view", "source_property_name": "#t", "target_property_name": "#texture" },
  { "binding_type": "view", "source_property_name": "#f", "target_property_name": "#texture_file_system" }
]
```

- 사진: `m-n04-renderers.png`, `m-n04-gif-m-n08-uv.png`, `m-n04-panorama.png` (왼쪽 칸의 3, 4번째가 바인딩)

## M-N05 `is_modal` 기본값

- 절차(`ne-2`~`ne-4`, `ne-18`, `ne-19`): 상자 계열 화면에 `is_modal`을 빼거나 true, false로 주고, 화면을 연 채 숫자 키를 누른 뒤 서버에서 `selectedSlotIndex`를 읽었다. 열기 전 칸은 8이다.
- `ne-4`, `ne-18`, `ne-19`에서 화면마다 4번씩 쟀고, 같은 칸의 결과는 모두 같다.

| 사례 | 상자 | 통 | 셜커 상자 | 엔더 상자 |
|---|---|---|---|---|
| `ne-4` | 생략: 8 | true: 1 | false: 8 | 생략: 8 (3번) |
| `ne-18` | true: 1 | 생략, 상속 true: 1 | true: 1 | 생략: 8 |
| `ne-19` | false: 8 | false: 8 | 생략, 상속 false: 8 | true: 1 |

- 통과 셜커 상자는 바닐라에서 `@chest.small_chest_screen`을 상속하므로, 자기 값이 없으면 상자에 준 값을 물려받는다.
- 결론: 생략은 false와 같다. 넷이즈가 적은 "아래 화면을 막는다"와 반대로, true일 때 핫바 키가 게임에 닿았다. 어느 값에서도 `s` 키를 800ms 눌러 플레이어가 움직이지는 않았다(`ne-2`, `ne-3`). `absorbs_input: false`만 준 엔더 상자는 생략과 같았다.
- 빠진 값: `ne-4`에서 엔더 상자의 첫 회는 화면이 열리지 않아(HUD 상태) 세지 않는다.
- 로그: `logs/m-n05.txt`

## M-N06 피해를 받으면 닫히기

- 절차(`ne-4`, `ne-8`): 화면을 연 채 피해를 주고 1.2초 뒤 맨 위 화면 이름을 읽었다. 종류마다 2번 쟀고 두 번의 결과가 같다.
- 관찰 (`/damage @s 2 <원인>`, 바닐라 상자 화면):

| 닫힘 | 열린 채 |
|---|---|
| `entity_attack`, `projectile`, `entity_explosion`, `magic` | `none`(원인을 안 적었을 때와 같음), `fall`, `fire`, `lava`, `contact`, `starve`, `void`, `thorns` |

- 허스크에게 맞았을 때도 기본 상자와 true로 둔 통은 닫혔고, `$close_on_player_hurt: false`로 둔 셜커 상자와 엔더 상자는 열려 있었다. false인 화면은 `entity_attack`에도 열려 있었다.
- 스크립트 `applyDamage(2)`(원인 없음)는 체력을 깎았지만 닫지 않았다.
- `third_party_server_screen`에 `close_on_player_hurt: true`를 주면 액션 폼도 `entity_attack`, `projectile`에 닫히고, `none`과 `fall`에는 닫히지 않는다. **위키의 "서버 폼은 피해를 받고 닫히지 않았다"(HOST-36)는 피해 종류를 나눠 고쳐야 한다.**
- 원인을 정해 준 피해가 실제로 들어갔는지는 종류별로 체력을 남기지 않았다. 특히 `void`, `starve`, `thorns`는 화면이 열린 채였다는 것까지만 확인했다.
- `load_screen_immediately`: 측정 불가. 첫 프레임을 프레임 단위로 잡을 수단이 없었다.
- 로그: `logs/m-n06.txt`

## M-N07 `gamepad_cursor_deflection_mode`

측정 불가. 시험 기계에 패드와 패드 에뮬레이터가 없다. 바닐라에서는 `emote_wheel_screen.json`의 감정 표현 화면이 이 값을 true로 쓴다.

## M-N08 `flip_book` 시작 프레임

- `initial_frame`(`ne-1`): `Unknown properties found in def[f_frame]`, `- Unknown property [initial_frame]` 로그가 난다.
- `initial_uv`(`ne-1`, `ne-2`): 8칸 시트(16x16)에 `[48, 0]`, `[0, 16]`, `[48, 16]`+`frame_step: 16`을 줘도 `[0, 0]`이나 생략과 같이 첫 칸에서 시작해 같은 때에 넘어갔다. 로그는 없다. 윗줄과 색이 다른 아랫줄도 나오지 않았으므로 세로 값도 듣지 않았다.
- `orientation: vertical`은 아래 칸으로 넘어갔다. `frame_count: 1`은 칸이 아니라 시트 전체가 그려졌다.
- 결론: 키 이름은 위키가 맞지만, "처음 uv"라는 설명대로 첫 칸이 바뀌는 구성은 찾지 못했다. 이미지에 `uv`와 `uv_size`를 함께 준 경우만 쟀다.
- 사진, 로그: `m-n04-gif-m-n08-uv.png`, `logs/m-n08.txt`

## M-N09 글리프의 투명 픽셀

- 절차(`ne-5`): 같은 흰 원을 그린 시트를 `glyph_E1.png`(투명 픽셀 RGB 255, 0, 255)와 `glyph_E2.png`(0, 0, 0)로 두고 배율 0.5, 1, 1.3(그림자), 2.5로 나란히 그렸다.
- 관찰: 네 배율 모두 테두리와 색이 같고 자홍색이 새지 않았다. 알파 0만 시험했고, 알파가 1~254인 픽셀은 보지 않았다.
- 사진: `m-n09-glyph.png` (D 뒤가 색 있는 쪽, C 뒤가 0인 쪽)

## M-N10 텍스처 이름 `이름:번호`

`terrain_texture.json`의 `ne5_arr`는 `textures`가 빨강, 파랑, 노랑 3개다.

| 쓰는 곳 | 값 | 결과 |
|---|---|---|
| `blocks.json` `textures` (`ne-14`, `ne-17`) | `ne5_arr` / `:1` / `:2` | 빨강 / 파랑 / 노랑 |
| 〃 | `:5`, `:2147483647` (범위 밖) | 빨강(0번) |
| 〃 (`ne-15`) | `:2147483648` | 월드에 들어갈 때 게임이 꺼진다 (2번 중 2번) |
| 〃 (`ne-16`) | `:99999999999` | 꺼진다 (2번 중 2번) |
| 블록 `material_instances` (`ne-10`, `ne-12`, `ne-13`) | `:1`, `:2`, `:5`, `:2147483648`, `:99999999999` | 모두 자홍색 격자. `Missing referenced asset ne5_arr:1` 로그. 꺼지지 않는다 |
| 아이템 `minecraft:icon` (`ne-5`, `ne-7`) | 배열 항목에 `:1` | 빈 아이콘과 `Missing referenced asset` |
| 〃 | `item_texture.json`에 키 자체를 `ne5_y:1`, `ne5_big:2147483648`로 정의 | 그 키의 그림이 그대로 나온다. 번호로 읽지 않고 꺼지지도 않는다 |

- 꺼질 때 덤프의 예외 코드는 `0xe06d7363`(잡히지 않은 C++ 예외)이다. 리버싱 R-N07의 `stoi` 예외와 맞는다. 숫자만 2147483647로 바꾸면 정상으로 열린다.
- 결론: `이름:번호` 문법은 `blocks.json` 경로에서만 듣는다.
- 사진, 로그: `m-n10-blocks-json.png`, `m-n10-material-instances.png`, `m-n10-item-keys.png`(위가 큰 번호 키를 정의한 팩), `logs/m-n10.txt`

## M-N11, M-N12, M-N13

`preload_textures_list`, `flipbook_textures_items`, `use_colormap` 문자열이 1.26.70.3 exe에 없어 재지 않았다.

## M-N14 멀리 있는 블록

- 절차(`ne-14`): `alpha_test`(빨강), `alpha_test_to_opaque`(노랑), `blend`(파랑), `opaque`(초록) 4x4 벽을 z 방향으로 16블록 간격 12줄 세우고, 시야 거리를 바꿔 두 자리에서 봤다. 거리는 플레이어에서 벽까지의 수평 거리다.

| 시야 거리 | `alpha_test`가 보인 가장 먼 줄 | 안 보인 가장 가까운 줄 |
|---|---|---|
| 12청크 | 95.5 | 109.5 |
| 32, 48, 80청크 | 157.5 | 159.5 |

- 나머지 세 방식은 시야 안의 모든 줄에서 보였다. 12청크에서는 안개에 묻히는 먼 줄까지 보였다.
- 줄마다 높이도 달라(최대 +76블록) 직선 거리로는 12청크에서 96~111, 32청크 이상에서 160~167 사이가 경계다. 시야 거리의 절반과 160블록 중 작은 쪽이라는 것은 이 네 값에서 나온 추정이다.
- 사진: `m-n14-distance.png` (윗줄 80, 48청크, 아랫줄 32, 12청크, 각각 가까운 자리와 30블록 뒤)

## M-N15 어태처블의 렌더 컨트롤러 두 개

- 절차(`ne-10`): 같은 아이템 모델(초록)에 컨트롤러 하나만 쓴 것과, 다른 지오메트리(자홍)를 그리는 컨트롤러를 더한 것을 1인칭에서 들었다.
- 관찰: 두 개짜리에서만 화면 위쪽에 자홍 상자가 함께 나왔다. 실제 팔 모델과 스킨이 아니라 상자로 확인했다.
- 사진: `m-n15-two-controllers.png`

## M-N16 투구와 `helmet_layer_visible`

- 절차(`ne-5`): `geometry.humanoid.armor.helmet`을 쓰는 투구 셋의 `parent_setup`을 없음, 1.0, 0.0으로 다르게 했다. 시험 계정의 스킨은 겉 레이어가 눈에 띄지 않아, 플레이어에 머리 위 상자 둘을 더하고 오른쪽 상자(본 이름 `helmet`)에 바닐라 `controller.render.player.third_person`과 같은 `part_visibility` 식을 줬다.
- 관찰: 투구 없음, `parent_setup` 없음, 1.0에서는 상자가 둘이고 0.0에서만 `helmet` 상자가 사라졌다. 투구 모델은 셋 다 정상으로 나왔다.
- 한계: 변수가 플레이어 쪽에 전달되는 것을 본 것이다. 겉 레이어가 있는 스킨으로 보지는 않았다.
- 사진: `m-n16-helmet-layer.png` (투구 없음, `parent_setup` 없음, 1.0, 0.0)

## M-N17 물

- 절차(`ne-14`, `ne-17`): `biomes_client.json`의 `default`와 `plains`에 `water_surface_color`와 `water_fog_color`를 빨강으로 두고, `water_surface_transparency`와 `water_fog_distance`를 0.1, 5와 1.0, 60으로 바꿨다.
- 관찰: 수면은 두 팩 모두 빨강이고, 0.1은 바닥이 훤히 보이고 1.0은 거의 불투명하다. 값이 클수록 불투명하다. 물속은 두 팩이 같은 파란 안개이고, 10블록과 15블록 앞 기둥이 같은 정도로 보인다.
- 결론: `water_surface_color`와 `water_surface_transparency`는 `biomes_client.json`에서 듣는다. `water_fog_color`와 `water_fog_distance`는 듣지 않는다. `client_biome` 컴포넌트 쪽은 재지 않았다.
- 사진: `m-n17-water.png` (왼쪽 0.1과 5, 오른쪽 1.0과 60)

## M-N18 렌더 컨트롤러 순서와 `materials` 덮어쓰기

- `materials`(`ne-5`): `[{"*": a}, {"head": b}]`에서 b를 보이지 않는 머티리얼로 두면 머리가 사라진다. 순서를 뒤집은 `[{"head": b}, {"*": a}]`에서는 머리가 그대로 있다. 뒤에 적은 것이 이긴다.
- 순서: 같은 상자를 색만 달리해 컨트롤러 2개, 3개로 겹치면 항상 목록의 첫 컨트롤러 색이 보였다(빨강-파랑은 빨강, 파랑-빨강은 파랑, 빨강-파랑-초록은 빨강). 기본 `depthFunc`가 `Less`라 먼저 그린 것이 남는 것과 맞는다. 컨트롤러 이름은 목록과 거꾸로 된 알파벳 순이라 이름순은 아니다.
- 한계: 머티리얼이 같은 불투명 컨트롤러만 봤다. "보장되지 않는다"는 주장은 이 관찰로 부정할 수 없다.
- 사진: `m-n18-controllers.png`

## M-N19 팩을 뺀 월드의 커스텀 블록

- 절차(`ne-9a`, `ne-9b`, `ne-9c`): 서로 다른 청크 두 곳에 커스텀 블록 3개씩을 두고 저장했다. 행동 팩과 리소스 팩을 빼고 다시 열어 한 곳에서 옆에 금 블록을 놓고, 반대쪽 옆 블록은 놓았다가 부쉈다. 그다음 팩을 되돌렸다.
- 관찰: 팩이 없으면 여섯 개가 모두 흙과 비슷한 갈색 블록으로 보인다. `/testforblock 302 100 306 air`는 그 자리의 블록을 `%tile.ne5:opq.name`이라고 답해 이름이 남아 있다. 팩을 되돌리면 갱신한 서브청크와 그대로 둔 청크의 여섯 개가 모두 원래 `typeId`와 모양으로 돌아왔다.
- 결론: "갱신된 서브청크는 영구 소실"은 재현되지 않았다. BDS 결과와 같다.
- 사진, 로그: `m-n19-pack-removed.png` (팩 있음, 팩 없음, 옆 블록 갱신 뒤, 팩 복귀), `logs/m-n19.txt`

## M-N20 초당 30회 갱신

측정 불가. 원문의 `Update`는 중국판 Python 화면 콜백이고 국제판에는 없다. 바인딩으로 대신 세려고 `#n = (#n + 1)`을 만들었지만 `JSON UI binding loop detected: View bindings on property '#n' form a cycle` 로그를 내고 20에서 멈춰 빈도를 잴 수 없었다(`ne-1`).

## M-N21 중국어 라벨의 글꼴

- 절차(`ne-10`): `Ag1 中文测试 한글 <이름>`과 `Ag1 testing <이름>`을 `font_type`별로 나란히 그렸다.

| `font_type` | 영문만 | 중국어와 한글이 섞임 |
|---|---|---|
| 없음, `default` | 기본 글꼴 | 줄 전체가 unicode 글꼴 |
| `smooth` | smooth | 줄 전체가 smooth |
| `unicode` | unicode | unicode |
| `rune`, `MinecraftTen` | 자기 글꼴 | 줄 전체가 unicode 글꼴 |

- 결론: `smooth`가 자기 글꼴을 유지하므로 무조건 unicode로 바뀐다는 설명은 틀리고, 글꼴에 글자가 있는지로 갈린다는 TXT-03과 맞는다.
- 사진: `m-n21-fonts.png`

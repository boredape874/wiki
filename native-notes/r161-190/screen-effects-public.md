# Bedrock 1.26.70 / 1.26.71 화면 왜곡과 화면 필터: 공개 자료 정리

조사일: 2026-12-17. 대상: Minecraft Bedrock 1.26.70, 1.26.71 (마케팅 표기 26.70).
자료 범위: Microsoft Learn Creator 문서, Mojang/bedrock-samples (main = v1.26.70.3), npm 타이핑 (@minecraft/server 2.12.0 = 1.26.70 안정판, 2.13.0-beta.1.26.71-stable, @minecraft/server-graphics 1.0.0 및 1.1.0-beta.1.26.71-stable), minecraft.wiki, 공식 변경 내역 검색 결과.
minecraft.net 와 feedback.minecraft.net 본문은 이번 조사 중 응답이 없거나 403 이어서 직접 읽지 못했다. 해당 출처는 검색 결과 요약으로만 확인했고, 표에 "(검색 요약)" 이라고 표시했다.

용어: "필터" 는 화면 색, 밝기, 안개처럼 픽셀 색을 바꾸는 것. "왜곡" 은 시야각, 흔들림, 일렁임처럼 화면 기하나 카메라 위치를 바꾸는 것. "오버레이" 는 화면 위에 이미지를 덮는 필터의 한 종류로 따로 표시했다.

## 요약 표

| 효과 | 종류(필터/왜곡) | 켜는 방법 | 안정/베타 | VV 필요 | 대상 범위 | 출처 |
| --- | --- | --- | --- | --- | --- | --- |
| 멀미(nausea) 일렁임 | 왜곡 | `/effect <대상> nausea <초> [증폭] [hideParticles]`, `Entity.addEffect("nausea", 틱)` | 안정 | 아니오 | 효과를 받은 플레이어 | [L1], [W1] |
| 네더 포털 전환 일렁임 | 왜곡 | 포털 블록 안에 서 있기 (명령/API 없음) | 안정 (게임플레이) | 아니오 | 포털 안의 플레이어 | [W5], [N1] (검색 요약) |
| 어둠(darkness) | 필터 (검은 안개 + 밝기 맥동) | `/effect <대상> darkness ...`, `addEffect` | 안정 (1.19.0부터) | 아니오. VV에서는 방향광이 꺼짐 | 플레이어 | [L1], [W2] |
| 실명(blindness) | 필터 (검은 안개) | `/effect <대상> blindness ...` | 안정 | 아니오 | 플레이어 | [L1], [W3] |
| 야간 투시(night_vision) | 필터 (밝기) | `/effect <대상> night_vision ...` | 안정 | 아니오. VV에서는 야간 주변광/하늘빛 감마가 올라감 | 플레이어 | [L1], [W4] |
| 전달체의 힘(conduit_power) | 필터 (수중 시야) | `/effect <대상> conduit_power ...` | 안정 | 아니오 | 플레이어 | [L1], [W6] |
| 카메라 페이드 | 필터 (전체 화면 단색) | `/camera <대상> fade [time 인 유지 아웃] [color R G B]`, `player.camera.fade({...})` | 안정 | 아니오 | 플레이어별 | [L2], [L3], [L4], [N2] |
| 시야각 변경 | 왜곡 | `/camera <대상> fov_set <값> [시간] [이징]`, `fov_clear`, `player.camera.setFov({fov, easeOptions})` | 안정 | 아니오 | 플레이어별 | [L2], [L4], [N2] |
| 카메라 흔들림 | 왜곡 | `/camerashake add <대상> [0~4] [초] [positional/rotational]`, `player.camera.addShake({...})`, `stopShaking()` | 안정 | 아니오 | 플레이어별 | [L5], [L4], [N2] |
| 카메라 프리셋, 위치, 오프셋, 이징, 스플라인 | 왜곡 (시점) | `/camera <대상> set <프리셋> [ease] [pos] [rot/facing] [view_offset] [entity_offset]`, `setCamera`, `playAnimation`, `attachToEntity` | 안정. `setCameraWithEase` 만 베타 | 아니오 | 플레이어별 | [L2], [L3], [L4], [L7] |
| 프리셋 `player_effects` | 효과 표시 스위치 | 카메라 프리셋 JSON 에 `"player_effects": true` | 안정 | 아니오 | 그 프리셋을 쓰는 플레이어 | [L3] |
| 안개 스택 (명령) | 필터 (안개 색, 거리) | `/fog <대상> push <fogId> <이름>`, `/fog <대상> pop/remove <이름>` | 안정 | 아니오. 체적 필드는 VV/RTX 에서만 의미 | 플레이어별, 월드 저장 시 유지 | [L6], [L8] |
| 안개 스택 (스크립트) | 필터 | `player.fogSettings.push/pop/remove/setStack/getStack/getTags` (최대 16) | 안정 (@minecraft/server 2.11.0 에도 존재) | 아니오 | 플레이어별 | [L9], [N2] |
| 안개 정의의 체적 안개 | 필터 | 리소스팩 `fogs/*.json` 의 `volumetric.density`, `media_coefficients`, `henyey_greenstein_g` | 안정 | 예 (HG 는 VV 팩 전용, format 1.21.90+) | 그 안개가 적용된 플레이어 | [L8], [L10] |
| 볼륨 안개 | 필터 | 행동팩 볼륨의 `minecraft:fog` 컴포넌트 (`fog_identifier`, `priority`) | 실험 여부 미확인 | 아니오 | 볼륨 안에 들어간 플레이어 | [B1] |
| 클라이언트 바이옴 안개/하늘/물 색 | 필터 | `minecraft:fog_appearance`, `minecraft:sky_color`, `minecraft:water_appearance` | 안정 | 아니오 | 바이옴 (팩 전체) | [L11] |
| VV 색 보정, 톤매핑 | 필터 | 리소스팩 `color_grading/*.json` + 바이옴 `minecraft:color_grading_identifier` | 안정 | 예 | 바이옴 (팩 전체) | [L12], [L13], [L11] |
| VV 대기, 조명, 물 | 필터 | `atmospherics/`, `lighting/`, `water/` JSON + 바이옴 식별자 컴포넌트 | 안정 | 예 | 바이옴 (팩 전체) | [L13], [L14], [L11] |
| 스크립트 그래픽 덮어쓰기 | 필터 | `@minecraft/server-graphics`: `getBiomeColorGrading/Atmospherics/Lighting/Water(biome)`, `getPlayerColorGrading/Atmospherics/Lighting/Water(biome, player)` | 1.0.0 안정 (npm 2026-09-15 공개). 1.1.0-beta 도 내용 동일 | 예 | 바이옴 전역, 또는 플레이어+바이옴 | [L15], [N3] |
| 오버레이 텍스처 교체 | 필터 (오버레이) | 리소스팩에서 `textures/misc/pumpkinblur.png`, `textures/misc/nausea.png`, `textures/ui/spyglass_scope.png` 덮어쓰기 | 안정 (팩 기능) | 아니오 | 팩을 받은 모든 클라이언트 | [G1] |
| HUD 비네트, JSON UI 오버레이 | 필터 (오버레이) | `ui/hud_screen.json` 의 `vignette_renderer` 등 수정, 이미지 컨트롤 추가 | 안정 (팩 기능) | 아니오 | 팩을 받은 모든 클라이언트 | [G2] |
| HUD 숨김 | 화면 구성 (필터 아님) | `/hud <대상> hide/reset [요소]`, `onScreenDisplay.setHudVisibility`, `hideAllExcept` | 안정 | 아니오 | 플레이어별 | [L16], [N2] |
| 망원경(spyglass) | 왜곡 (시야각) + 오버레이 | 아이템 사용 | 안정 | 아니오 | 사용하는 플레이어 | [L17], [G1] |
| 가루눈 안개 | 필터 | 가루눈 블록 근처/안에 있기. 정의 파일 `fogs/powder_snow_fog_setting.json` | 안정 | 아니오 | 그 플레이어 | [G1], [W7] |

## 1. 상태 효과 (/effect, addEffect)

명령 문법 ([L1]):

```
/effect <player: target> <effect: Effect> [seconds: int] [amplifier: int] [hideParticles: Boolean]
/effect <player: target> <effect: Effect> infinite [amplifier: int] [hideParticles: Boolean]
/effect <player: target> clear [effect: Effect]
```

스크립트: `Entity.addEffect(effectType: EffectType | string, duration: number, options?: EntityEffectOptions)` 는 @minecraft/server 2.12.0 안정판에 있다 ([N2]). 지속 시간 단위는 틱이다.

- nausea: 화면이 네더 포털처럼 일렁인다 ([W1]). 왜곡. 설정의 "Screen distortion" 슬라이더가 강도를 줄인다. 위키는 프리뷰 26.50.20 부터 왜곡을 끄면 녹색 오버레이가 대신 나온다고 적었다 ([W1]). bedrock-samples 에서 `textures/misc/nausea.png` 는 1.26.50.4 커밋에서 처음 추가되었다 ([G1]). 시기가 겹치므로 이 파일이 그 녹색 오버레이일 가능성이 높지만, 공식 문서로 확인하지는 못했다.
- darkness: 검은 안개가 다가오고 약 14블록 시야에서 완전한 어둠 사이를 몇 초 주기로 맥동한다. VV 에서는 방향광이 꺼져 동굴처럼 보인다 ([W2]). 필터. "Darkness effect strength" 설정으로 맥동 밝기만 줄일 수 있고 안개는 남는다 ([W2], [W5]).
- blindness: 두꺼운 검은 안개. 기본 공기 안개를 제외한 안개 색은 유지된다 ([W3]). 필터.
- night_vision: 밝기 상승. VV 에서는 밤에 주변광과 하늘빛 감마를 올린다 ([W4]). 필터.
- conduit_power: 수중 시야 개선. Bedrock 에서 물 밖 12초 동안 테두리 없이 야간 투시가 켜진다 ([W6]). 필터.

자유 카메라(`minecraft:free` 와 그 파생 프리셋)에서는 위 효과들이 기본적으로 렌더링에 반영되지 않는다. 프리셋 JSON 에 `"player_effects": true` 를 넣어야 야간 투시, 실명 같은 플레이어 상태가 화면에 적용된다 ([L3]).

## 2. 카메라 명령과 Camera API

### /camera ([L2], [L3])

```
/camera <players> set <preset> [ease <easeTime> <easeType>] [pos x y z] [rot xRot yRot | facing ...] [view_offset x y] [entity_offset x y z]
/camera <players> set <preset> [default]
/camera <players> clear
/camera <players> fade [time <fadeInSeconds> <holdSeconds> <fadeOutSeconds>] [color <red> <green> <blue>]
/camera <players> fov_set <fov_value> [fovEaseTime] [fovEaseType]
/camera <players> fov_clear [fovEaseTime] [fovEaseType]
/camera <players> attach_to_entity <entity> | detach_from_entity
/camera <players> target_entity <entity> [target_center_offset x y z] | remove_target
/camera <players> play_spline <name>
```

- fade: 침대에서 잘 때와 같은 전체 화면 단색. 기본값은 인 1초, 유지 0.5초, 아웃 1초, 검정. 각 시간은 10초 이하, 색은 0~255 정수. 불투명도는 항상 100%. 합계가 0.5초 미만이면 유지 시간이 늘어난다(초당 2회 이하). 진행 중인 페이드가 있으면 새 페이드도 기존 색을 그대로 쓴다. VR 몰입형 1인칭에서는 동작하지 않는다 ([L3]). 필터.
- fov_set/fov_clear, setFov: 시야각 변경. 왜곡. 값 범위는 공개 문서에 없다 ([L2]).
- set + ease: 이징 32종. 기본 1인칭/3인칭 시점으로의 이징은 허용되지 않는다 ([L3]). 스크립트 `setCameraWithEase` 는 베타이며 실험 카메라 토글 없이 first_person 으로 이징하면 예외가 난다 ([N2]).
- 프리셋 목록 (vanilla data): `minecraft:control_scheme_camera`, `first_person`, `fixed_boom`, `follow_orbit`, `free`, `third_person`, `third_person_front` ([G3]).
- 플레이어 머리가 블록 안에 있을 때 화면을 덮는 효과는 free 및 커스텀 프리셋에서 꺼져 있다 ([L3]).
- 카메라 상태는 세션 간에 저장되지 않는다 ([L3]).

### 카메라 프리셋 JSON ([L3])

behavior pack 의 `cameras/presets/*.json`, 루트 키 `minecraft:camera_preset`. 공개 문서에 나온 필드: `identifier`, `inherit_from`, `pos_x/y/z`, `rot_x/y`, `player_effects`, `listener` ("player"), `extend_player_rendering`, `rotation_speed`, `snap_to_target`, `horizontal_rotation_limit`, `vertical_rotation_limit`, `continue_targeting`, `tracking_radius`. `view_offset`, `entity_offset` 는 명령/스크립트 옵션으로 문서화되어 있고 JSON 프리셋에서 쓰인 예는 버그 리포트에만 있다 ([B2]). `radius`, `aim_assist` 의 JSON 필드 전체 목록은 이번 조사에서 공식 참조를 찾지 못했다. 프리셋 JSON 에 화면 필터나 왜곡을 직접 거는 필드는 없다. 관련 있는 것은 `player_effects` 하나뿐이다.

### Camera 클래스 (@minecraft/server 2.12.0 안정, [L4], [N2])

`addShake`, `attachToEntity`, `clear`, `fade`, `playAnimation`, `setCamera`, `setDefaultCamera`, `setFov`, `stopShaking`, `isValid`. 베타 전용: `setCameraWithEase`.
`CameraFadeOptions { fadeColor?: RGB; fadeTime?: { fadeInTime, holdTime, fadeOutTime } }`.
`CameraFovOptions { fov?: number; easeOptions?: EaseOptions }`.
`CameraShakeOptions { duration, intensity (최대 4.0), type }`. 같은 타입의 흔들림은 합산되고 4.0 에서 잘린다. positional 과 rotational 은 별도 큐로 동시에 돈다.
`playAnimation`, `attachToEntity` 는 1.26.10 (@minecraft/server 2.6.0) 에서 안정화되었다 ([L7]).

## 3. /camerashake ([L5])

```
/camerashake add <player> [intensity: 0~4, 기본 0.5] [seconds: 기본 1.0, 최소 0.01] [positional|rotational]
/camerashake stop [player]
```

positional 은 X/Z 위치가, rotational 은 회전이 빠르게 바뀌는 것처럼 흔든다. 사용자 설정 "Camera Shake" 가 켜져 있어야 보인다. 왜곡.

## 4. 안개

### /fog ([L6], [L8])

```
/fog <victim> push <fogId> <userProvidedId>
/fog <victim> pop <userProvidedId>
/fog <victim> remove <userProvidedId>
```

플레이어마다 안개 스택이 있고 우선순위는 위에서부터 명령 레이어, 바이옴, 데이터 기본값, 엔진 기본값이다. 명령 레이어는 월드 저장 후에도 복원된다 ([L8]). 필터.

### Player.fogSettings (스크립트, [L9], [N2])

`getStack()`, `getTags()`, `pop(tag?)`, `push(fogId, tag?)`, `remove(tag?)`, `setStack(fogIds, tag?)`. 최대 16개, 초과 시 `FogSettingsError`. 2.12.0 안정판과 2.11.0 안정판 모두에 있다 ([N2]).

### 안개 정의 필드 ([L8], [L10])

리소스팩 `fogs/*.json`, 루트 `minecraft:fog_settings`.
- `distance`: `air`, `weather`, `water`, `lava`, `lava_resistance` 각각 `fog_start`, `fog_end`, `fog_color`, `render_distance_type` (fixed/render). `water` 만 `transition_fog` 지원.
- `volumetric.density`: 위와 같은 매질별 `max_density`, `uniform`, `zero_density_height`, `max_density_height`.
- `volumetric.media_coefficients`: `air`, `water`, `cloud` 별 `scattering`, `absorption`. VV 에서는 absorption 을 RGB 대신 휘도 한 채널로 계산한다 ([L10]).
- `volumetric.henyey_greenstein_g`: `air`, `water`. format_version 1.21.90 이상, VV 팩에서만 유효 ([L8]).
문서상 체적 안개는 "Ray Tracing" 과 VV 에서만 쓰인다. 일반 렌더러에서는 `distance` 만 화면에 영향을 준다.

bedrock-samples 에는 `fogs/powder_snow_fog_setting.json`, `fogs/sulfur_cave_fog_setting.json` 등 상황별 안개 파일이 있다 ([G1]).

### 볼륨 안개 ([B1])

행동팩 볼륨에 `minecraft:fog` (`fog_identifier`, `priority`) 를 붙이면 볼륨 안에 들어간 플레이어에게 그 안개가 적용된다. 숫자가 작을수록 우선, 같으면 합쳐진다. 현재 버전에서 실험 토글이 필요한지는 공식 문서로 확인하지 못했다.

## 5. Vibrant Visuals 전용 필터

### 리소스팩 JSON ([L12], [L13], [L14])

VV 팩은 manifest `capabilities` 에 `"pbr"`, `min_engine_version` 1.21.120 이상이 필요하다 ([L12]).
- `color_grading/*.json` (`minecraft:color_grading_settings`): `midtones`, `highlights`, `shadows` 각각 `contrast`, `gain`, `gamma`, `offset`, `saturation` (RGB 3채널), `highlightsMin`, `shadowsMax`, `temperature` (1000~15000 K, `white_balance`/`color_temperature`), `tone_mapping.operator` (`reinhard`, `reinhard_luma`, `reinhard_luminance`, `hable`, `aces`, `generic`). 톤매핑 연산자는 바이옴 간 혼합이 안 된다 ([L13]).
- `atmospherics/`, `lighting/` (태양, 달, End flash, 주변광, 하늘 세기, 방출 채도), `water/`.
- 바이옴별 적용은 클라이언트 바이옴의 `minecraft:color_grading_identifier`, `minecraft:atmosphere_identifier`, `minecraft:lighting_identifier`, `minecraft:water_identifier` ([L11]). 플레이어 카메라 위치 기준으로 공간 보간된다(물은 지오메트리 위치 기준) ([L13]).
문서상 블룸, 렌즈 플레어, 모션 블러, 피사계 심도, 비네트를 크리에이터가 제어하는 JSON 필드는 없다. "Bloom intensity" 는 사용자 비디오 설정에만 있다 ([W5]).

### @minecraft/server-graphics ([L15], [N3])

npm 기준 1.0.0 은 2026-09-15 공개, 1.1.0-beta.1.26.71-stable 은 1.0.0 과 선언 내용이 같고 `@beta` 표시만 다르다. Learn 문서는 1.27.0 프리뷰 기준으로 1.0.0 을 안정판으로 적는다.
- 함수: `getBiomeAtmospherics/ColorGrading/Lighting/Water(biome)` 는 바이옴 전역, `getPlayerAtmospherics/ColorGrading/Lighting/Water(biome, player)` 는 특정 플레이어용이고 바이옴 값보다 우선한다.
- `BiomeColorGrading`: highlights/midtones/shadows 의 Contrast, Gain, Gamma, Offset, Saturation 와 HighlightsMin, ShadowsMax, Temperature 의 set/reset.
- `BiomeAtmospherics`: HorizonBlend 계열, Mie/Rayleigh 세기, SkyHorizonColor, SkyZenithColor, SunGlareShape (시간 키프레임 Record 지원).
- `BiomeLighting`: Ambient, Flash, Moon, Sun 색/조도, EmissiveDesaturation, OrbitalOffsetDegrees, SkyIntensity.
- `BiomeWater`: CDOM, Chlorophyll, SuspendedSediment, Waves 계열.
- 안개, 하늘 텍스처, 톤매핑 연산자, 블룸을 바꾸는 함수는 없다. 안개는 `Player.fogSettings` 로 한다.
모든 설명이 "for Vibrant Visuals" 이므로 VV 가 꺼진 클라이언트에서는 효과가 없는 것으로 읽힌다.

## 6. 리소스팩 오버레이와 JSON UI

bedrock-samples v1.26.70.3 기준 ([G1], [G2]):
- `textures/misc/pumpkinblur.png`: 조각한 호박 착용 시 오버레이로 보이는 파일명. 3인칭에서는 보이지 않는다 ([W8]). 착용 상태 없이 켜는 방법은 찾지 못했다.
- `textures/misc/nausea.png`: 1.26.50.4 에서 추가 (위 1절 참고).
- `textures/ui/spyglass_scope.png`: 망원경 조준경. 1.26.10 에서 "VV 에서 망원경 전체 화면 효과가 장면을 밝게 하던 문제" 가 고쳐졌다 ([L7]).
- `textures/environment/`: `end_flash.png`, `end_sky.png`, `sun.png`, `sun_vv.png`, `moon_phases.png`, `clouds.png`, `weather.png`, `destroy_stage_*.png`.
- 비네트 전용 텍스처 파일과 가루눈 외곽선 텍스처는 bedrock-samples 에 없다.
- `ui/hud_screen.json` 에 `"vignette_renderer": { "type": "custom", "renderer": "vignette_renderer", "layer": 0 }` 와 `mob_effects_renderer`, `camera_renderer`, `bubbles_renderer` 등 커스텀 렌더러가 있다. 팩이 이 파일을 수정하면 비네트를 빼거나 전체 화면 이미지 컨트롤을 추가할 수 있다. 이미지 오버레이를 서버 신호(제목 텍스트 등)에 묶는 방식은 커뮤니티 기법이며 공식 문서는 찾지 못했다.
리소스팩 방식은 팩을 받은 모든 클라이언트에 같은 결과를 주며, 플레이어별 제어는 명령/스크립트 신호와 묶어야 한다.

어태처블 렌더 컨트롤러로 1인칭 화면을 덮는 방법, 엔티티의 "minecraft:camera" 형 컴포넌트, 화면 효과 관련 홀리데이 기능은 공식 자료에서 찾지 못했다. 1.26.10 노트에는 플레이어 방어구 어태처블이 `controller.render.armor.player` 를 쓴다는 항목만 있다 ([L7]).

## 7. HUD

```
/hud <target> <hide|reset> [hunger|all|paperdoll|armor|tooltips|touch_controls|crosshair|hotbar|health|progress_bar|air_bubbles|horse_health|status_effects|item_text]
```

스크립트 `ScreenDisplay.setHudVisibility(visible, hudElements?)`, `hideAllExcept(hudElements?)` ([L16], [N2]). 화면 구성 변경이며 필터나 왜곡은 아니다.

## 8. 사용자 설정 (크리에이터가 바꿀 수 없음, [W5])

- Accessibility > Gameplay: "Screen distortion" (기본 100%, 멀미와 네더 포털 왜곡), "Darkness effect strength" (100%), "Camera Shake" (On), "Hide Sky Flashes" (Off, End 하늘과 번개 섬광), "Block dithering", "Player and mob dithering", "Glint strength", "Glint speed".
- Video > View customization: "Hide Hand", "Hide Paper Doll", "Hide HUD", "HUD Opacity", "Field of view can be altered by gameplay" (질주, 포션의 FOV 변화).
- Video > Accessibility: "Screen Animations", "View Bobbing", "Damage Tilt" (피격 시 흔들림과 FOV 변화), "Camera Shake".
- Video > General: "FOV" (기본 60, 30~110).
- VV 전용 비디오 설정: "Display brightness", "Volumetric Fog Quality", "Bloom intensity", "Shadow Quality", "Reflections", "Upscaling mode" 등.
- "Screen distortion" 은 26.40 에서 추가되었다. 26.40 노트는 이 설정이 멀미와 네더 포털 통과 시 왜곡 정도를 조절한다고 적었다 ([N1], 검색 요약). 위키는 프리뷰 26.40.22 로 적는다 ([W1]).
- `/camerashake` 와 `addShake` 는 "Camera Shake" 가 꺼진 사용자에게 보이지 않는다 ([L5]).
- 실험 토글 "Experimental Creator Camera Features" 가 있으나 1.26.70 에서 정확히 무엇을 여는지는 공개 문서에서 찾지 못했다 ([L18], [W5]).

## 9. 질문별 답

멀미 일렁임을 효과 없이 켤 수 있는가: 공개 자료에서 방법을 찾지 못했다. 카메라 프리셋, /camera, server-graphics, 안개, 리소스팩 어디에도 일렁임 셰이더를 직접 켜는 필드나 API 는 없다. 가능한 것은 `/effect <대상> nausea infinite 0 true` 처럼 파티클을 숨긴 멀미 효과를 주는 것이고, 이것도 사용자의 "Screen distortion" 설정으로 0 이 될 수 있다. 비슷한 느낌은 `fov_set` 이징과 `camerashake rotational` 조합으로 흉내 낼 수 있으나 같은 효과는 아니다.

포털 일렁임을 포털 밖에서 켤 수 있는가: 공개 자료에서 방법을 찾지 못했다. 문서상 포털 왜곡의 유일한 트리거는 포털 블록 안에 서는 것이다. 포털 블록을 명령으로 배치하는 방법이 동작하는지는 확인하지 않았다.

## 출처

- [L1] https://learn.microsoft.com/en-us/minecraft/creator/commands/commands/effect
- [L2] https://learn.microsoft.com/en-us/minecraft/creator/commands/commands/camera
- [L3] https://learn.microsoft.com/en-us/minecraft/creator/documents/cameracommandintroduction
- [L4] https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/camera
- [L5] https://learn.microsoft.com/en-us/minecraft/creator/commands/commands/camerashake
- [L6] https://learn.microsoft.com/en-us/minecraft/creator/commands/commands/fog
- [L7] https://learn.microsoft.com/en-us/minecraft/creator/documents/update1.26.10
- [L8] https://learn.microsoft.com/en-us/minecraft/creator/documents/foginresourcepacks
- [L9] https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/fogsettings
- [L10] https://learn.microsoft.com/en-us/minecraft/creator/documents/vibrantvisuals/volumetricfoglightshaftscustomization
- [L11] https://learn.microsoft.com/en-us/minecraft/creator/reference/content/clientbiomesreference/examples/components/client_biome_components
- [L12] https://learn.microsoft.com/en-us/minecraft/creator/documents/vibrantvisuals/vvresourcepacks
- [L13] https://learn.microsoft.com/en-us/minecraft/creator/documents/vibrantvisuals/colorgradingtonemappingcustomization 및 https://learn.microsoft.com/en-us/minecraft/creator/documents/vibrantvisuals/biomecustomization
- [L14] https://learn.microsoft.com/en-us/minecraft/creator/documents/vibrantvisuals/lightingcustomization
- [L15] https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server-graphics/minecraft-server-graphics 및 /changelog
- [L16] https://learn.microsoft.com/en-us/minecraft/creator/commands/commands/hud
- [L17] [L7] 의 Vibrant Visuals 항목
- [L18] https://learn.microsoft.com/en-us/minecraft/creator/documents/experimentalfeaturestoggle
- [N1] https://www.minecraft.net/en-us/article/minecraft-bedrock-edition-26-40 (직접 열지 못함, 검색 요약), https://automaton-media.com/articles/newsjp/20260805-458521/
- [N2] npm @minecraft/server 2.12.0 (2026-12-08, 1.26.70 안정판과 같은 날 공개), 2.11.0, 2.13.0-beta.1.26.71-stable 의 index.d.ts
- [N3] npm @minecraft/server-graphics 1.0.0, 1.1.0-beta.1.26.71-stable 의 index.d.ts
- [G1] https://github.com/Mojang/bedrock-samples (main, v1.26.70.3) resource_pack/textures, resource_pack/fogs, 커밋 이력
- [G2] https://github.com/Mojang/bedrock-samples/blob/main/resource_pack/ui/hud_screen.json
- [G3] https://github.com/Mojang/bedrock-samples/blob/main/metadata/vanilladata_modules/mojang-camera-presets.json
- [B1] https://bedrock.dev/docs/beta/Volumes (커뮤니티 미러, 공식 Learn 페이지는 404)
- [B2] https://bugs.mojang.com/browse/MCPE-181904
- [W1] https://minecraft.wiki/w/Nausea
- [W2] https://minecraft.wiki/w/Darkness
- [W3] https://minecraft.wiki/w/Blindness
- [W4] https://minecraft.wiki/w/Night_Vision
- [W5] https://minecraft.wiki/w/Settings
- [W6] https://minecraft.wiki/w/Conduit_Power
- [W7] https://minecraft.wiki/w/Powder_Snow
- [W8] https://minecraft.wiki/w/Carved_Pumpkin

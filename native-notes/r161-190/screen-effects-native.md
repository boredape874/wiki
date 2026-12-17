# 화면 왜곡과 화면 필터 효과 목록 (Windows 1.26.70.3, 대응 함수는 1.26.71.1 확인)

게임을 실행하지 않았다. 모든 내용은 실행 파일, 머티리얼, 바닐라 팩을 읽고 낸 예측이다.

근거 수준: A = 함수와 상수까지 확인, B = 문자열, 머티리얼, 팩 파일만 확인, C = 근거를 찾지 못함.
VV 없이: 예 = 렌더러와 무관한 경로(카메라 행렬, 안개 값, UI, 레거시와 공용 머티리얼), VV만 = ColorPostProcessing 전용, 미확인 = 판단 근거 없음.

## 요약 표

| 효과 | 구현 | 게임 내 발동 | 제작자 발동 경로 | VV 없이 | 근거 |
| --- | --- | --- | --- | --- | --- |
| 멀미(nausea) | CameraEffect 메시(textures/misc/nausea) 더하기 카메라 행렬 왜곡(회전, 한 축 축소, 역회전) | 효과 id 9 | /effect nausea, Script addEffect. 팩에서 textures/misc/nausea.png 교체 가능 | 예 | A |
| 네더 포탈 | 같은 카메라 행렬 왜곡 더하기 portal 블록 텍스처 오버레이(FullscreenEffect) | 포탈 블록 안에 서 있는 동안의 포탈 타이머 | 포탈 블록 배치뿐(직접 명령 없음). 오버레이 모양은 portal 블록 텍스처 교체로 바뀜 | 예 | A |
| 어둠(darkness) | 거리 안개 끝을 15블록 쪽으로, 시작을 끝의 0.75로, 안개색 곱, 맥동 | 효과 id 30(워든, 스컬크 비명체) | /effect darkness, Script addEffect | 예(안개 값) | A |
| 실명(blindness) | 거리 안개 끝 5블록, 시작은 끝의 0.25, 마지막 20틱 동안 복원 | 효과 id 15 | /effect blindness | 예(안개 값) | A |
| 야간 투시 | 조명 매개변수 객체에 밝기 계수 기록. 남은 시간 200틱 이하에서 깜빡임 | 효과 id 16 또는 전달체 힘 id 26 | /effect night_vision, /effect conduit_power | 예로 추정(쓰이는 유니폼 미확인) | A(계산), B(적용처) |
| 전달체 힘, 수중 호흡 | 전달체 힘은 야간 투시와 같은 밝기 계수. 수중 호흡(id 13)의 화면 효과는 찾지 못함 | 효과 id 26, 13 | /effect | 예 | A(26), C(13) |
| 수중 | 안개 매체 water, VV에서는 WaterExtinction, DeferredWater, PopulateVolume의 CameraIsUnderwater 계열 값. 화면 재샘플 없음 | 카메라가 물속 | /fog push(fog_settings의 water 거리), 클라이언트 바이옴 안개 | 예(안개), VV 전용 부분은 소광과 볼륨 | A(재료), B(안개) |
| 용암 | 안개 매체 lava, lava_resistance | 카메라가 용암 속, 화염 저항 여부 | /fog push(lava 거리) | 예 | B |
| 가루눈 | powder_snow 블록 텍스처 오버레이(FullscreenEffect) 더하기 안개 매체 powder_snow | 카메라가 가루눈 블록 안 | 블록 배치. /fog의 powder_snow 거리. 블록 텍스처 교체 | 예 | A(오버레이), B(안개) |
| 불붙음 화면 | fire 블록 텍스처 오버레이(FullscreenEffect, 회전 적용) | 분기 조건 미확인(불붙은 상태로 추정) | 미확인 | 예 | A(텍스처), C(조건) |
| 블록 속 시야 | 카메라가 있는 블록의 텍스처 오버레이(terrain_inside_block) | 카메라가 불투명 블록 안 | 상태만 | 예 | A |
| 조각한 호박 | FullscreenEffect 메시(textures/misc/pumpkinblur) | 머리 슬롯 아이템이 특정 아이템과 같을 때 | /replaceitem, /item으로 착용. 팩에서 pumpkinblur.png 교체. 다른 아이템으로는 켜지지 않음 | 예 | A |
| 망원경 | FullscreenEffect 메시(textures/ui/spyglass_scope), 배율 0.5에서 보간 | 망원경 사용 중 | 아이템 사용만. 팩에서 spyglass_scope.png 교체 | 예 | A(오버레이), C(FOV 값) |
| 활, 삼지창, 달리기, 속도, 느림의 FOV | 게임플레이 FOV 변경. 코드는 추적 못 함 | 옵션 문구상 달리기, 물약 사용 | 직접 대체 경로는 /camera fov_set, fov_clear | 예 | B |
| 피격 기울임 | 피격 시 카메라 흔들림(옵션 damageBobbing) | 피해를 받을 때 | /damage로 피해를 주는 간접 경로 | 예 | B |
| 피격 붉은색 | 엔티티 머티리얼의 OverlayColor(엔티티 착색). 화면 전체 붉은 오버레이 머티리얼은 없음 | 피격 | 간접 | 예 | B |
| 카메라 흔들림 | CameraShakeSystem, TickCameraShakeApplyToCamera(위치 또는 회전) | /camerashake 전용(옵션 문구) | /camerashake add, stop. 옵션 Camera Shake가 끄면 무시 | 예 | B |
| /camera fade | CameraFadeEffectSystem이 페이드 인, 유지, 아웃 알파 계산. 그리는 패스 미확인 | 명령 | /camera fade(색 0~255, 0~10초), Script의 CameraFadeOptions | 예로 추정 | A(알파), C(그리기) |
| 카메라 프리셋 | 위치, 회전, FOV, 이징, 뷰 오프셋. 기본 프리셋 first_person, third_person, third_person_front, free, fixed_boom, follow_orbit, death | 시점 전환, 사망 | /camera set, ease, 행동 팩 카메라 프리셋 | 예 | B |
| 수면 비네트, 수면 페이드 | CameraSleepVignetteSystem, 구성요소 minecraft:camera_player_sleep_vignette, PlayerSleepFadeEffectSystem | 침대에서 잘 때 | 카메라 프리셋 구성요소로 추정 | 미확인 | B |
| HUD 비네트 | hud_screen.json의 vignette_renderer(텍스처 없는 절차 메시) | 플레이어 상태 값(필드 미확인) | JSON UI에서 컨트롤 제거 또는 property_bag의 opacity_override | 예 | A(메시), C(조건) |
| 위더, 독 하트 | HUD 하트 텍스처만. 화면 효과 없음 | 효과 | /effect | 예 | B |
| 저체력 비네트 | 찾지 못함 | 없음 | 없음 | 해당 없음 | C |
| 불사의 토템 | minecraft:totem_particle 입자와 아이템 애니메이션 | 토템으로 부활 | 간접 | 예 | B |
| 엘더 가디언 출현 | 엔티티 minecraft:elder_guardian_ghost | 엘더 가디언의 채굴 피로 부여 | 간접 | 예 | B |
| 엔드 하늘 번쩍임, 번개 | textures/environment/end_flash, 옵션 Hide Sky Flashes | 엔드, 번개 | 간접 | 예 | B |
| 엔드 포탈, 엔드 하늘 | EndPortal, EndSky 머티리얼(월드 표면) | 블록, 차원 | 블록 배치 | 예 | B |
| 드래곤 숨결 | 화면 효과 찾지 못함 | 없음 | 없음 | 해당 없음 | C |
| 에디터 강조 | EditorHighlight 머티리얼, 장면 색(s_SceneTextureColor0) 샘플링 | 에디터 모드 | 에디터 전용 | 미확인 | B |
| 조준 보조 강조 | CameraAimAssistHighlight 외곽선 머티리얼 | 조준 보조 프리셋 | /aimassist, 행동 팩 aim_assist 프리셋 | 미확인 | B |
| VV 색 보정, 톤매핑, 노출 | ColorPostProcessing 유니폼 | 리소스 팩 color_grading | 활성 리소스 팩 | VV만 | B |
| 블룸, 지역 노출 | Bloom, LocalExposure 머티리얼의 블러 | VV 설정 | VV 설정, 팩 | VV만으로 추정 | B |

## 공통 구조

- 텍스처 오버레이 계열(호박, 망원경, 포탈, 불, 가루눈, 블록 속)은 한 클래스가 그린다. 생성자 `0x145c931c0` (71: `0x145cb8670`)가 `atlas.terrain`, `textures/misc/pumpkinblur`, `textures/ui/spyglass_scope`와 머티리얼 `fullscreen_cube_overlay_opaque/blend`를 로드한다. 이 이름은 변환 함수 `0x1448e30c0` (71: `0x144908570`)에서 RenderDragon `FullscreenEffect`로 이어진다. FullscreenEffect는 `s_MatTexture0` 하나만 샘플링하므로 화면을 다시 읽지 않는다.
- 블록 오버레이 분기 `0x145c96cd0` (71: `0x145cbc180`)의 블록 전역은 등록 표에서 minecraft:portal(`0x153a29618`), minecraft:fire(`0x153a228d8`), minecraft:powder_snow(`0x153a33730`)다.
- 멀미 오버레이는 `0x145d554f0` (71: `0x145d7a9a0`)이 효과 id 9를 확인하고 CameraEffect 메시(`0x145d55950`, 71: `0x145d7ae00`)를 만든다. CameraEffect도 `s_MatTexture0`만 샘플링한다. nausea.png는 vanilla_1.26.50 팩의 `textures/misc/nausea.png`에 있다.
- 카메라 계열 시스템 등록 순서(`0x148bec3d0`): CameraBobSystem, CameraBlendSystem, SetCameraFov, CameraPortalDistortionSystem, TickCameraShakeApplyToCamera, CameraSleepVignetteSystem, CameraFadeEffectSystem, PlayerSleepFadeEffectSystem.
- 159개 material.bin에서 vignette, distort, warp, wobble, chromatic, sepia, posterize, kernel 문자열은 없다. grayscale은 UI 머티리얼(UIBase, UIBlit, UIFill, UISprite, UIText)에만, blur는 Bloom과 LocalExposure에만 있다. 장면 색을 샘플링하는 화면 효과 머티리얼은 EditorHighlight뿐이다(에디터 전용).

## 효과별 상세

### 멀미와 네더 포탈 왜곡

- 입력 함수 `0x1412c5670` (71: `0x1412ea600`, 372바이트): 플레이어의 왜곡 타이머 두 값을 보간하고, 회전 속도 상수를 멀미가 있으면 7, 없으면 20으로 고르고, 옵션 값 하나를 함께 넘긴다.
- 갱신 `0x14f6627e0` (71: `0x14f688890`): 계수 (5/(t*t+5) - 0.04*t)의 제곱. 행렬 콜백 `0x14f660f00` (71: `0x14f686fb0`): 각도(라디안 변환 상수 0.0174533)만큼 회전하고, 한 축을 1/(k*t+1)로 줄이고, 역회전한다.
- 옵션 `options.screenDistortion` 문구가 멀미와 네더 포탈 왜곡을 함께 조절한다고 적는다. 위 옵션 값 입력이 그 경로로 보이나 옵션 키와 입력의 연결은 확인하지 않았다.
- 제작자: 멀미는 /effect로 직접 켤 수 있다. 포탈 왜곡만 따로 켜는 명령은 찾지 못했다. 텍스처 오버레이는 nausea.png와 portal 블록 텍스처 교체로 모양만 바꿀 수 있다.

### 실명과 어둠

- `0x145d263c0` (71: `0x145d4b870`, 2852바이트): 실명이 있으면 남은 시간으로 계수를 만들어 안개 끝을 5블록 쪽으로, 시작을 끝의 0.25로 둔다. 실명이 없고 어둠이 있으면 효과의 맥동 값으로 안개 끝을 15블록 쪽으로, 시작을 끝의 0.75로 둔다. 두 경우 모두 안개색 RGB를 계수로 곱하고 1에서 계수를 뺀 값을 따로 저장한다. 판정 함수 `0x145d37470` (71: `0x145d5c920`)도 id 15와 30을 본다.
- 옵션 `options.darknessEffectModifier`(저장 키 darkness_effect_modifier)는 어둠 세기를 조절한다고 적혀 있으나 위 계산과의 연결은 확인하지 않았다.
- 안개 거리 값이므로 레거시 렌더러에서도 동작하고, VV에서도 같은 안개 매개변수로 전달될 것으로 추정한다.

### 야간 투시와 전달체 힘

- `0x141383730` (71: `0x1413a86c0`), `0x145e0c140` (71: `0x145e315f0`): id 16 또는 26이 있으면 남은 시간 200틱 초과에서 1, 이하에서 사인 깜빡임 계수를 조명 매개변수 객체에 쓴다. 이 값이 어느 유니폼으로 가는지는 추적하지 않았다.
- 수중 호흡(id 13)은 `0x143373ec0`에서 id 26과 함께 조회되나 화면 효과로 이어지는 근거는 없다.

### 수중, 용암, 가루눈 안개

- 안개 설정 매체: air, weather, water, lava, lava_resistance, powder_snow(`editor.fog.distanceCollection.*` 문자열). /fog push, pop, remove와 클라이언트 바이옴 안개 식별자로 바꿀 수 있다. 실명과 어둠은 안개 매체가 아니라 위 코드로 처리된다.
- VV 수중: CameraIsUnderwater(DeferredWater, WaterExtinction), CameraUnderwaterAndWaterSurfaceBiasAndFalloff(PopulateVolume). 장면 색 샘플러가 없어 굴절 재샘플이 아니다.

### 호박, 망원경

- `0x145c94eb0` (71: `0x145cba360`): 머리 슬롯 아이템 포인터가 특정 전역 아이템과 같을 때만 호박 오버레이를 그린다. 망원경은 배율 0.5에서 시작해 보간한다. 망원경 사용 시 FOV 값은 추적하지 않았다. 망원경 조작 감도 옵션(spyglass dampen)은 시점 회전 감도다.

### 카메라 흔들림, 피격 기울임, 시점 흔들림

- 옵션 문자열: `options.screenShake`(문구: /camerashake 명령 효과 허용), `options.damageBobbing`(Damage Tilt, 저장 키 gfx_damagebobbing), `options.viewBobbing`(gfx_viewbobbing).
- 시스템 tick: 흔들림 `0x14f1e01f0` (71: `0x14f2062a0`), 시점 흔들림 `0x1413031f0`. 둘 다 ECS 분배 함수만 읽었고 실제 변환은 추적하지 않았다.
- /camerashake add는 위치(positional) 또는 회전(rotational) 유형을 받는다(CameraShakeType, CameraShakeAction 문자열).

### /camera fade, FOV, 프리셋

- 페이드 tick `0x14f1c3fc0` (71: `0x14f1ea070`)이 경과 시간으로 페이드 인, 유지, 아웃 알파를 계산해 저장한다. 이 알파를 화면에 그리는 패스는 찾지 못했다.
- FOV tick `0x14f1c2a40` (71: `0x14f1e8af0`). 명령 문자열 fov_set, fov_clear, CameraInstruction::FovInstruction, FadeInstruction. Script 타입 이름 CameraFovOptions, CameraFadeOptions, CameraFadeTimeOptions, CameraShakeOptions가 있다(메서드는 확인하지 않음).
- 옵션 `options.fov.toggle`: 달리기, 물약 사용 같은 게임플레이 FOV 변경 허용(저장 키 gfx_field_of_view_toggle).

### HUD 비네트

- hud_screen.json에 `vignette_rend@vignette_renderer`(layer 0)가 있다. 렌더러 함수 `0x14a521be0` (71: `0x14a547d60`, 843바이트만 일치, 유일 후보)는 문자열 `Hud Vignette`, `opacity_override`를 쓰고 텍스처 없이 정점을 만들어 그린다. 불투명도는 플레이어 쪽 값 하나를 상수로 나눠 정하나 그 값의 의미는 확인하지 않았다.
- 제작자: JSON UI에서 컨트롤을 지우거나 property_bag의 opacity_override로 세기를 바꿀 수 있다(크레딧 화면이 0.0으로 쓰는 예가 있다).

## VV 밖의 화면 전체 필터와 접근성 옵션

- 거리 안개(레거시 머티리얼의 FogColor, FogControl): 실명, 어둠, 수중, 용암, 가루눈 안개가 모두 여기에 걸리며 VV 없이 동작한다.
- 카메라 페이드 색: /camera fade. VV와 무관한 카메라 상태로 예측한다(그리기 경로 미확인).
- GammaScreenColorPostProcessing: ColorGrading_Misc만 가진 감마 화면 패스. 밝기(options.gamma)와 HDR 밝기(options.hdr_brightness) 옵션이 있으나 이 패스와의 연결은 확인하지 않았다.
- 접근성, 비디오 옵션(영문 문구 기준): Screen distortion(멀미, 포탈), Darkness effect strength, FOV Can Be Altered By Gameplay, Camera Shake(/camerashake만), Damage Tilt, View Bobbing, Hide Sky Flashes, HUD Opacity, Glint strength와 speed, 플레이어와 몹 디더링, 블록 디더링. 고대비 옵션 문자열은 찾지 못했다.
- 렌더러와 무관한 효과: 카메라 행렬 왜곡(멀미, 포탈), 흔들림, FOV, 텍스처 오버레이, JSON UI 비네트와 암막.

## 대응 주소 (1.26.70.3 / 1.26.71.1 / 일치 바이트)

- 포탈 입력 0x1412c5670 / 0x1412ea600 / 372
- 포탈 갱신 0x14f6627e0 / 0x14f688890 / 271
- 포탈 행렬 콜백 0x14f660f00 / 0x14f686fb0 / 595
- 실명, 어둠 안개 0x145d263c0 / 0x145d4b870 / 2852
- 실명, 어둠 판정 0x145d37470 / 0x145d5c920 / 421
- 야간 투시 계수 0x141383730 / 0x1413a86c0 / 878
- 야간 투시 계수 2 0x145e0c140 / 0x145e315f0 / 1111
- 오버레이 생성자 0x145c931c0 / 0x145cb8670 / 2441
- 호박, 망원경 0x145c94eb0 / 0x145cba360 / 4096
- 블록 오버레이 0x145c96cd0 / 0x145cbc180 / 2503
- 멀미 오버레이 0x145d554f0 / 0x145d7a9a0 / 664
- 카메라 효과 메시 0x145d55950 / 0x145d7ae00 / 4096
- 머티리얼 변환 0x1448e30c0 / 0x144908570 / 4096
- 페이드 tick 0x14f1c3fc0 / 0x14f1ea070 / 366
- FOV tick 0x14f1c2a40 / 0x14f1e8af0 / 770
- 흔들림 tick 0x14f1e01f0 / 0x14f2062a0 / 188
- 수면 비네트 tick 0x14130dcc0 / 0x141332c50 / 3275
- HUD 비네트 0x14a521be0 / 0x14a547d60 / 843 (부분 일치)
- 엔드 하늘 번쩍임 0x145cd13b0 / 0x145cf6860 / 4096

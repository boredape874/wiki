# R177-R180, R185-R187 네이티브 확인: 합성 순서와 내장 화면 효과

모든 판정은 코드와 머티리얼에서 나온 예측이고 게임에서 확인한 동작이 아니다.

# 즉시 전달

- R186 서버 폼: 바닐라 server_form에는 화면 전체 암막 이미지가 없다. `third_party_server_screen@common.base_screen`은 `$screen_content`만 지정하고 `base_screen`의 `$screen_bg_content` 기본값은 빈 패널이며, `long_form`의 부모 `common_dialogs.main_panel_no_buttons`는 대화상자 틀만 그린다. 카드의 "기본 암막 효과를 빼고" 전제를 "바닐라 JSON UI 암막 없음"으로 바꾸고, 폼 뒤가 어두워지면 원인 미상(네이티브)으로 따로 기록한다. 팩은 수정할 필요 없다.
- R177 내장 효과: 호박, 망원경, 가루눈, 포탈, 불 오버레이는 HUD JSON UI 이미지가 아니라 네이티브 FullscreenEffect 메시이고, 멀미는 CameraEffect 메시다. 두 머티리얼 모두 자기 텍스처(s_MatTexture0)만 샘플링하므로 화면을 다시 읽는 경로가 아니다. R181, R184의 화면 참조 후보에서 이 효과들을 제외하고, 결과표에 "텍스처 오버레이(화면 재샘플 아님)"로 분류한다. 메뉴(일시정지) 암막은 JSON UI 이미지(`common.screen_background`)다.
- R178, R179 포탈, 멀미: 포탈 왜곡은 CameraPortalDistortionSystem이 카메라 행렬(회전, 한 축 축소, 역회전)을 바꾸는 카메라 변환이다. 예상 결과를 "월드만 주기적 변위, HUD 변위 0"으로 고정한다. 멀미 효과의 소용돌이는 nausea 텍스처를 시간에 따라 움직이는 CameraEffect 메시라서, 화면 모서리 궤적이 비선형으로 보여도 화면 재샘플 왜곡으로 판정하지 않는다.
- R187 Ore UI: 바닐라 Ore UI 번들 CSS에 `backdrop-filter`나 `filter: blur(...)`가 없다(`blur()` 호출은 모두 포커스 해제). 설정 화면 뒤가 흐리게 보이지 않을 것으로 예상하고, 흐림이 보이면 실시간 배경 필터가 아닌 다른 원인으로 따로 기록한다.

## 공통 근거: 프레임 구성 (R177~R187 공용)

- 프레임 구성 함수 1.26.70.3 `0x144bcc750` (1.26.71.1 `0x144bf1c00`, 앞 4096바이트 일치)의 문자열 순서: 월드 패스(GeometryPrepass, ForwardPBR, SSR 등) 다음에 `[ClearColor][ForceRasterization]` 블록이 있고 그 안에 `RasterizedOpaque`, `RasterizedAlphaTest`, `RasterizedTransparent`, `FullScreenOverlayObjects`, `FullScreenOverlayTransparent`가 있다. 이어서 `FSR1`, `BlitFSRToBackBuffer`, `[ClearColorDepth][ColorCorrectedUI]`, `BlitColorCorrectedUIToScreen`, `ColorPostProcessing`, `GammaScreenColorPostProcessing`, `[ClearDepth][EntitiesInUI]`가 나온다. 문자열 위치는 코드 배치 순서이고 실행 순서를 보장하지 않는다.
- ColorPostProcessing.material.bin 샘플러: `s_ColorTexture0`, `s_RasterizedColor0`, `s_AverageLuminance0`, `s_PreExposureLuminance0`, `s_CustomExposureCompensation0`. 유니폼: `RasterizedColorEnabled`, `ColorGrading_*` 전부, `TonemapParams0`, `ExposureCompensation` 등. UI용 입력 샘플러는 없다.
- 159개 material.bin 전수 검색: `ColorGrading_Saturation_Midtones`, `TonemapParams0`, `ExposureCompensation`, `RasterizedColor`는 ColorPostProcessing에만 있다. `ColorGrading_Misc`는 ColorPostProcessing과 GammaScreenColorPostProcessing에만 있다. UIBase/UIText/UISprite/UIFill/UIBlit/UIGlint와 Gameface* 머티리얼에는 색 보정 유니폼이 없다.
- FrameBuilder 설명 타입(문자열): `RenderUIMeshDescription`, `RenderUITextDescription`, `RenderUIHudIconDescription`, `RenderUIGamefaceDescription`, `FullscreenEffectDescription`, `CameraEffectDescription`, `RenderPlayerVisionDescription`.
- 처리 함수 `0x144aa3990` (71: `0x144ac8e40`, 1734바이트)는 `PostProcessPhase`, `GammaColorPostProcessPhase`, `ColorPostProcess`를, `0x144ab60c0` (71: `0x144adb570`, 4095바이트)는 `GammaScreenColorPostProcessing`과 `Core/Screen/Blit`를 쓴다.

## R185 HUD 합성

- 판정: 원인 분리 근거
- 실측 영향: 흑백(R161) 프로필에서 월드 색표 채도만 줄고 HUD 색표(`ui/vv.json`의 이미지) 채도는 유지될 것으로 예측한다. HUD 쪽에 작은 밝기, 감마 차이가 보이면 프로필이 아닌 UI 색 보정 대상(ColorCorrectedUI) 또는 화면 감마 경로로 분리해 기록한다.
- OS, 빌드: Windows 1.26.70.3 분석, 1.26.71.1 대응 함수 일치. 읽은 머티리얼: ColorPostProcessing, GammaScreenColorPostProcessing, UIBase, UIBlit, UIText, UISprite, UIFill, GamefaceStandard.
- 근거: 공통 근거 절. 색 보정 유니폼이 ColorPostProcessing에만 있고 그 입력은 월드 색(`ColorTexture`)과 강제 래스터 색(`RasterizedColor`)뿐이다. UI는 별도 대상 `ColorCorrectedUI`에 그린 뒤 `BlitColorCorrectedUIToScreen`으로 화면에 합친다.
- 확인한 처리 단계: 월드는 후처리 체인에서 노출, 톤매핑, 색 보정을 거친다. UI 메시, 텍스트, HUD 아이콘, Gameface는 FrameBuilder의 UI 설명으로 들어가고, 이들 머티리얼에는 색 보정 값을 받을 자리가 없다.
- 다른 가설: ColorCorrectedUI가 ColorPostProcessing 이전에 월드 버퍼로 합쳐질 가능성은 문자열 순서만으로 배제하지 못했다. 이 경우 HUD도 흑백이 된다.
- 반증할 실측: R185 B에서 HUD 색표의 최대 채널 차이가 월드 색표와 같은 비율로 줄면 위 예측은 틀린 것이다.
- 미확인 범위: 프레임 그래프의 실제 실행 순서, ColorCorrectedUI 블릿 셰이더(UIBlit/ScreenBlit 중 무엇인지), HDR 출력에서의 동작.

## R186 서버 폼

- 판정: 예상 변경
- 실측 영향: ActionFormData 폼은 바닐라 JSON UI에 전체 화면 암막이 없으므로, 폼 바깥 영역은 월드 그대로(흑백 프로필이면 흑백) 보이고 폼 패널, 버튼, 글자는 R185와 같은 이유로 채도를 유지할 것으로 예측한다. 폼 뒤 흐림은 생기지 않는다고 예측한다.
- OS, 빌드: Windows 1.26.70.3 / 1.26.71.1 공통 바닐라 팩(ui.brarchive) 기준.
- 근거: ui.brarchive `server_form` 네임스페이스(`third_party_server_screen@common.base_screen`, `long_form@common_dialogs.main_panel_no_buttons`, `custom_form`), `common.base_screen`의 `"$screen_bg_content|default":"common.base_screen_empty_panel"`. 다른 화면의 암막은 `common.screen_background`(텍스처 `textures/ui/screen_background`, `$screen_background_alpha` 기본 0.75)를 명시적으로 지정할 때만 생긴다. `ui.material`의 `ui_texture_and_color_blur`는 이름과 달리 샘플러 필터를 Bilinear로 바꾸는 변형일 뿐이다(rip 위치 `0x141c3d7d0`).
- 확인한 처리 단계: 폼 화면은 대화상자 틀 이미지와 컨트롤만 그린다. 월드 색을 읽는 UI 머티리얼은 없다(UI*, Gameface* 머티리얼에 장면 색 샘플러 없음).
- 다른 가설: 네이티브 화면 관리자가 모달 화면 뒤에 별도 암막을 그릴 가능성은 확인하지 않았다.
- 반증할 실측: 폼을 연 순간 폼 바깥 월드 밝기가 일정 비율로 떨어지면 네이티브 암막이 있는 것이다. 그 비율을 기록한다.
- 미확인 범위: `render_game_behind` 등 화면 플래그의 네이티브 처리, 팩이 server_form을 덮어쓴 경우.

## R187 Ore UI 배경

- 판정: 근거 없음(실측만)
- 실측 영향: 설정 화면 뒤가 실시간 월드인지 캡처 프레임인지는 코드로 정하지 못했다. 바닐라 CSS에 블러가 없으므로 패널 안쪽이 흐려 보이지 않을 것으로 예측하고, 후면 표식 이동이 보이면 실시간 렌더, 멈추면 캡처 또는 일시정지로 기록한다(일시정지 여부를 함께 남긴다).
- OS, 빌드: Windows 1.26.70.3. 읽은 파일: `data/gui/dist/hbui/*.css, *.js`, `resource_packs/vanilla/materials/gameface.material`, GamefaceStandard/StandardRare/Renoir/TexturesWithColorMix material.bin.
- 근거: gameface.material에 `ST_Blur_1`~`ST_Blur_10`(`shaders/hb_blur.fragment`)이 있어 엔진은 블러 필터를 지원한다. Gameface* material.bin 샘플러는 `s_txBuffer0`~`s_txBuffer30`(Gameface 자체 버퍼)뿐이고 색 보정 유니폼이 없다. 바닐라 번들에 `backdrop-filter`와 `blur(Npx)`가 없다. 실행 파일에 `Gameface Wrapped User Render Target`(`0x1413bb4d0`, `0x1413d3e50`, `0x147335fe0`)와 `GameFaceRender` 패스(`0x144adc200`)가 있다.
- 확인한 처리 단계: Ore UI는 RenderUIGamefaceDescription으로 UI 쪽에 그려지며 월드 색 보정을 받지 않는다고 예측한다(R185와 같은 근거).
- 다른 가설: 사용자 렌더 타겟 경로로 월드 프레임이 Gameface 이미지로 들어갈 수 있으나 추적하지 않았다.
- 반증할 실측: 설정 화면 패널 안쪽에서 후면 경계 폭이 넓어지면 블러 경로가 있는 것이다.
- 미확인 범위: 인게임 설정 화면 전환 시 월드 렌더 유지 여부, Wrapped User Render Target의 원본.

## R177 내장 효과 분류

- 판정: 원인 분리 근거
- 실측 영향: 호박, 망원경, 가루눈은 텍스처 오버레이로, 메뉴는 JSON UI 암막 이미지로 분류한다. 어느 것도 화면을 재샘플하지 않으므로 마스크 경계 밖 월드 픽셀의 좌표 변형은 0이어야 한다. 피격은 코드 근거가 없어 미분류로 둔다.
- OS, 빌드: Windows 1.26.70.3 / 1.26.71.1 일치(아래 주소). 읽은 머티리얼: FullscreenEffect, CameraEffect, ui3D.material, ui.material.
- 근거:
  - 오버레이 객체 생성자 `0x145c931c0` (71: `0x145cb8670`, 2441바이트): `atlas.terrain`, `textures/misc/pumpkinblur`, `textures/ui/spyglass_scope`, 머티리얼 `fullscreen_cube_overlay_opaque`, `fullscreen_cube_overlay_blend`를 로드하고 망원경 배율 초기값 0.5를 둔다.
  - 호박, 망원경 그리기 `0x145c94eb0` (71: `0x145cba360`, 4096바이트): 머리 슬롯 아이템이 특정 아이템일 때 호박 텍스처를, 망원경 사용 중이면 배율을 보간하며 망원경 텍스처를 `Fullscreen Effect Mesh`로 만든다. 삽입 함수 `0x145c944c0` (71: `0x145cb9970`, 1783바이트).
  - 블록 오버레이 `0x145c96cd0` (71: `0x145cbc180`, 3333바이트 중 2503 일치, 유일 후보)와 메시 생성 `0x145c97aa0` (71: `0x145cbcf50`): 블록 전역 `0x153a29618`(minecraft:portal), `0x153a228d8`(minecraft:fire), `0x153a33730`(minecraft:powder_snow)의 지형 아틀라스 텍스처로 화면 메시를 만든다. 블록 이름은 등록 표(`0x1447f1809`, `0x1447ecf53`, `0x1447f185b`)의 이름-생성자-전역 순서로 확인했다. 카메라가 블록 안에 있을 때의 분기(`terrain_inside_block`, `0x145c99740`)도 같은 클래스에 있다.
  - 머티리얼 변환 `0x1448e30c0` (71: `0x144908570`): `fullscreen_cube_overlay` 및 `shaders/texture_ccolor.fragment`를 RenderDragon `FullscreenEffect`(변형 `On_VertexTintMaskBased`, `On_DiscardValueBased`, ALPHA_TEST)로 연결한다. 같은 함수가 `SingleBlockForwardPBR`도 참조하며 어느 조건에서 쓰는지는 확인하지 않았다.
  - FullscreenEffect.material.bin: 샘플러 `s_MatTexture0`만, 유니폼 `CurrentColor`, `HudOpacity`, `UVAnimation`, `ZShiftValue`, `u_proj/u_view/u_model`, 패스 `FullScreenOverlayTransparent`, `Opaque`, `Transparent`, `AlphaTest`. 프레임 구성에서 `FullScreenOverlayTransparent`는 `[ForceRasterization]` 블록 안에 있다.
  - 메뉴: `pause.pause_screen`이 `$screen_bg_content: common.screen_background`, `$screen_background_alpha: 0.1`, 왼쪽 버튼 패널 `left_buttons_panel@common.screen_background` alpha 0.5. 블러 없음.
  - 가루눈은 위 오버레이와 별도로 안개 거리 항목(`editor.fog.distanceCollection.powderedSnow`)이 있다.
- 확인한 처리 단계: 오버레이는 카메라 앞 메시에 고정 텍스처를 입혀 강제 래스터 블록에서 그리고, 이 결과(`RasterizedColor`)가 ColorPostProcessing 입력으로 들어간다. 따라서 호박, 망원경 마스크 색이 VV 프로필의 영향을 받을 가능성이 있다(셰이더 안에서 RasterizedColor에 보정을 적용하는지는 미확인).
- 다른 가설: 피격 효과는 오버레이 텍스처나 머티리얼을 찾지 못했다. 카메라 기울임(`HurtTime` 문자열만 확인)일 가능성이 있으나 근거 없음.
- 반증할 실측: 호박 착용 중 마스크 밖 격자선이 휘거나 흐려지면 화면 재샘플 경로가 있는 것이다. 흑백 프로필에서 호박 마스크 색이 변하는지 기록하면 RasterizedColor 보정 여부가 갈린다.
- 미확인 범위: 피격, 망원경의 FOV 변경 값, 화면 효과 크기 설정의 연결.

## R178 포탈

- 판정: 원인 분리 근거
- 실측 영향: 포탈 안에서 월드는 주기적으로 회전, 늘어나는 변위를 보이고 HUD 기준점은 움직이지 않을 것으로 예측한다. 보라색 포탈 무늬는 portal 블록 텍스처 오버레이(FullscreenEffect)다. 둘 다 팩 셰이더로 제어하는 경로가 아니다.
- OS, 빌드: Windows 1.26.70.3 / 1.26.71.1 일치.
- 근거: `CameraPortalDistortionSystem` 등록(`0x148bec3d0`, 시스템 vtable `0x1507bb910`). 갱신 함수 `0x14f6627e0` (71: `0x14f688890`, 271바이트)가 포탈 시간 t에서 계수 (5/(t*t+5) - 0.04*t)의 제곱을 계산한다(상수 5.0, -0.04 확인). 콜백 `0x14f660f00` (71: `0x14f686fb0`, 595바이트)이 카메라 4x4 행렬에 시간 비례 회전, 한 축 1/(k*t+1) 축소, 역회전을 적용한다. 오버레이는 R177의 portal 분기(`0x145c96cd0`)이며 이 분기는 효과 id 9(멀미)를 확인한다.
- 확인한 처리 단계: 왜곡은 카메라 행렬 변환이라 월드 지오메트리 전체가 같은 변환을 받는다. 화면 버퍼를 다시 읽지 않는다.
- 다른 가설: 차원 이동 직전 화면은 다른 시스템(`DimensionTransitionPortalSystem`, `portal_transition`)이 처리할 수 있으나 확인하지 않았다.
- 반증할 실측: HUD 기준점이 월드와 같은 궤적으로 움직이면 UI까지 변환되는 것이다.
- 미확인 범위: 행렬이 투영인지 뷰인지, 화면 효과 설정값의 곱.

## R179 멀미

- 판정: 원인 분리 근거
- 실측 영향: 멀미 화면은 `textures/misc/nausea`를 입힌 CameraEffect 메시가 시간에 따라 움직이며 효과 잔여 시간에 따라 서서히 사라진다. 이 메시의 이동은 화면 재샘플 왜곡이 아니다. 월드 자체의 카메라 왜곡이 함께 있는지는 확인하지 못했다.
- OS, 빌드: Windows 1.26.70.3 / 1.26.71.1 일치. 읽은 머티리얼: CameraEffect.
- 근거: 생성자 `0x145d542d0` (71: `0x145d79780`, 642바이트)가 `textures/misc/nausea` 로드. `0x145d554f0` (71: `0x145d7a9a0`, 664바이트)가 효과 id 9를 조회하고 남은 시간으로 세기를 줄인 뒤 메시 생성 `0x145d55950` (71: `0x145d7ae00`, 4096바이트, 문자열 `On Camera Effect Mesh`)을 호출하고 `FrameBuilder - Insert`(`0x145d57180`)로 넣는다. CameraEffect.material.bin: 샘플러 `s_MatTexture0`만, 유니폼 `FogColor`, `FogControl`, `OverlayColor`, `TileLightColor`, `HudOpacity`, 패스 `Transparent`, `AlphaTest`.
- 확인한 처리 단계: 카메라 앞 메시에 멀미 텍스처를 그린다. 장면 색을 읽지 않는다.
- 다른 가설: 포탈 왜곡 시스템 입력에 멀미 시간이 합쳐질 수 있으나 입력 값의 출처를 추적하지 않았다.
- 반증할 실측: 화면 중심 표식이 회전, 축소 궤적을 그리면 카메라 행렬 왜곡도 있는 것이다. 모서리만 무늬가 움직이고 격자선이 그대로면 오버레이만 있는 것이다.
- 미확인 범위: CameraEffect의 다른 호출자 `0x145d54780`, `0x145d55790`의 용도.

## R180 수중

- 판정: 원인 분리 근거
- 실측 영향: 수중 효과는 월드 셰이딩의 안개, 소광, 볼륨 산란이며 화면 재샘플 굴절 경로가 없으므로 교차점 변위는 0(카메라 위치 차이만)일 것으로 예측한다.
- OS, 빌드: Windows 1.26.70.3 머티리얼 기준.
- 근거: `CameraIsUnderwater`는 DeferredWater, WaterExtinction에만 있고 `CameraUnderwaterAndWaterSurfaceBiasAndFalloff`는 PopulateVolume에만 있다. DeferredWater 샘플러는 `s_Normal0`, `s_SceneDepth0`, `s_ScatteringBuffer0`, `s_ShadowCascades0` 등이고 장면 색 샘플러가 없다. WaterExtinction 샘플러는 `s_SceneDepth0`, `s_WaterDepth0`. 수중 전용 오버레이 텍스처 문자열은 찾지 못했다.
- 확인한 처리 단계: 카메라가 물속이면 물 소광과 볼륨 안개 계산이 바뀐다.
- 다른 가설: 수면 아래에서 SSR(`ScreenSpaceReflections`)이나 커스틱이 대비를 바꿀 수 있다(확인 안 함).
- 반증할 실측: 정지 카메라에서 물 밖 표적의 교차점이 수면 경계에서 어긋나면 굴절 경로가 있는 것이다.
- 미확인 범위: VV 꺼짐(레거시) 경로, 수면 바로 아래의 카메라 기준 판정.

# 대응 주소 요약 (1.26.70.3 / 1.26.71.1 / 일치 길이)

- 오버레이 생성자 0x145c931c0 / 0x145cb8670 / 2441
- 호박, 망원경 메시 0x145c94eb0 / 0x145cba360 / 4096(한도)
- 오버레이 삽입 0x145c944c0 / 0x145cb9970 / 1783
- 블록 오버레이 0x145c96cd0 / 0x145cbc180 / 2503 of 3333
- 블록 메시 0x145c97aa0 / 0x145cbcf50 / 4096(한도)
- 멀미 생성자 0x145d542d0 / 0x145d79780 / 642
- 멀미 그리기 0x145d554f0 / 0x145d7a9a0 / 664
- 카메라 효과 메시 0x145d55950 / 0x145d7ae00 / 4096(한도)
- 포탈 갱신 0x14f6627e0 / 0x14f688890 / 271
- 포탈 행렬 콜백 0x14f660f00 / 0x14f686fb0 / 595
- 머티리얼 변환 0x1448e30c0 / 0x144908570 / 4096(한도)
- 프레임 구성 0x144bcc750 / 0x144bf1c00 / 4096(한도)
- 후처리 단계 0x144aa3990 / 0x144ac8e40 / 1734
- 감마 화면 후처리 0x144ab60c0 / 0x144adb570 / 4095

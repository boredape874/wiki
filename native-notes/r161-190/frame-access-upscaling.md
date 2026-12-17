# R181-R184 네이티브 확인: 월드 프레임 접근과 내부 해상도

모든 판정은 코드와 머티리얼에서 나온 예측이고 게임에서 확인한 동작이 아니다.

# 즉시 전달

- R181B, R184C (실시간 장면 샘플링 후보): 일반 클라이언트에서 팩만으로 현재 프레임 색을 읽고 샘플 좌표를 정하는 경로가 대상 빌드의 머티리얼 선언과 로더에서 보이지 않는다. 판정은 `미지원 근거`(정적 근거, 중상)로 올리고, 181B·184C의 두 번째 HUD 이미지는 지금처럼 고정 그라데이션(pack.mjs의 `sample`, `img('source',100)`)으로 둔다. "별도 후보 RP로 sample을 실시간 입력으로 대체"하는 단계는 만들 수 있는 팩이 없으므로 START.md의 해당 문장은 "일반 클라이언트 미지원, material.bin 교체(BRD 등) 클라이언트만 별도 실험"으로 바꾸는 것을 권한다.
- R182 화면 공간 반사: 출고 설정 `renderer/platform_config/pc/reflection_configuration.pc.json`에서 `low`는 `ssr_enabled: false`다. 반사 품질을 Medium 이상으로 고정하고 기록해야 한다. 물체가 화면 밖으로 나가면 반사가 검게 비지 않고 하늘 큐브맵(IBL) 반사로 바뀌고 가장자리에서는 서서히 사라지며(`fading_distance` 0.75), 이전 프레임 반사 버퍼를 섞으므로 짧은 잔상이 예상 결과다.
- R183 해상도 축소: HUD는 업스케일 뒤 별도 UI 대상에 그려져 화면에 합쳐지므로 Resolution 슬라이더와 Upscaling mode를 바꿔도 HUD 선명도는 변하지 않는 것이 예상 결과다. HUD가 흐려지면 렌더 배율이 아니라 GUI 배율이나 기기 출력 해상도 쪽 원인으로 분리한다.

## R181 월드 프레임 참조

- 판정: 미지원 근거 (일반 클라이언트, 팩만 사용하는 경우). 엔진 내부 기능으로는 장면 색을 읽는 패스가 있다.
- 실측 영향: 181B의 실시간 후보는 만들 수 없으므로 hold가 아니라 미지원으로 기록하고, 정적 그림 대조만 진행한다. material.bin을 설치 폴더에서 교체한 클라이언트는 이 판정의 범위 밖이다.
- OS·빌드: Windows 1.26.70.3 정적 분석, 1.26.71.1 대응 함수 일치. 머티리얼은 `C:/XboxGames/Minecraft for Windows/Content/data/renderer/materials/` 159개 전부의 리소스 선언(샘플러·유니폼·패스 이름)을 읽었다.
- 근거:
  - 장면 색을 샘플러로 선언한 머티리얼은 엔진 후처리뿐이다. `RasterColor`: ScreenSpaceReflections, Bloom, ColorPostProcessing, GammaScreenColorPostProcessing, HiZDownSample, PostFX와 PostFX.Debug.*, RTXPostFX.*. `SceneColor`: LocalExposure, BilateralGrid. `GameColor`: LuminanceHistogram. `InputFinalColor`: Upscaling. `InputTex`: FSR1. `SceneTextureColor`: EditorHighlight(Editor 모드 전용).
  - 제작자가 고를 수 있는 머티리얼 계열의 샘플러는 텍스처 슬롯뿐이다. Actor*, Entity, Particle*, ItemInHand*: `MatTexture`, `MatTexture1/2`, `MERSTexture`, `NormalTexture`, `ParticleTexture`, `GlintTexture` 등과 조명용 버퍼(그림자, 산란, IBL). UI 계열(UIBase, UIBlit, UISprite, UIFill, UIGlint, UIText): `MatTexture`, `GlintTexture`, `GlyphTexture`. CameraEffect, FullscreenEffect: `MatTexture`만 있고 FullscreenEffect의 `CurrentColor`는 샘플러가 아닌 유니폼이다. Gameface*: `txBuffer`~`txBuffer4`.
  - JSON UI `texture_file_system` 값 12개(InUserPackage, InAppPackage, RawPath, RawPersistent, InSettingDir, InExternalDir, InServerPackage, InDataDir, InUserDir, InWorldDir, StoreCache, MaterialsDir)는 모두 파일 위치 종류다(docs/json-ui/images-and-animation.mdx, 클라이언트 문자열). 렌더 그래프 자원 이름(`SSRColorBufferBlit`, `ColorCorrectedUI`, `FbIn`, `FbOut`, `HiZBuffer`, `Upscaling Buffer 1/2`)은 프레임 그래프 안의 이름이고 UI 텍스처 경로 체계와 이어지는 문자열은 찾지 못했다.
  - material.bin 로딩: `renderer/materials/` 문자열은 그래픽 컨텍스트 초기화 함수 한 곳(1.26.70.3 0x1411a4b30, 1.26.71.1 0x1411c9ac0, 마스크 일치 4096바이트, 매처 상한)에서만 쓰인다. 이 함수는 기준 경로에 "/"와 `renderer/materials/`를 붙여 경로 문자열을 만든다. `materials.index.json`과 `.material.bin`은 0x144835600(71: 0x14485aab0, 4096바이트)과 0x14cbd3610(71: 0x14cbf97a0, 3588바이트 전체 일치)에서만 쓰인다. 같은 빌드 71에서도 문자열 참조 위치가 확인됐다.
  - 문서: docs/rendering/materials-and-shaders.mdx "커스텀 셰이더 (material.bin)" 절(공식 material.bin 로딩 없음, BRD 또는 설치 폴더 복사 필요, 커뮤니티 정보).
- 확인한 처리 단계: 장면 색은 프레임 그래프 안에서 SSR 입력용 복사(`SSRColorBufferBlit`), 블룸, 노출, 색 보정, 업스케일 패스에만 엔진이 직접 묶는다. 팩이 바꿀 수 있는 .material JSON은 기존 셰이더의 상태와 define만 바꾸고 새 샘플러를 만들지 못하며, 그 셰이더들이 선언한 샘플러에는 장면 색 슬롯이 없다. JSON UI 이미지는 파일 시스템 종류와 경로로 텍스처를 찾는다. 따라서 팩만으로는 현재 프레임을 읽을 입력도, 샘플 좌표를 정할 셰이더도 없다.
- 다른 가설: 엔진이 실행 중에 UI나 FullscreenEffect의 `MatTexture` 슬롯에 렌더 대상을 직접 묶는 경우가 있다면 경로가 생긴다. 이 바인딩 코드는 역컴파일하지 않았다. Ore UI(Gameface)의 CSS 필터가 배경을 샘플할 가능성도 있으나 클라이언트 문자열에 `backdrop`이 없고, Ore UI 파일을 팩으로 바꾸는 경로도 확인하지 않았다.
- 반증할 실측: 181B에서 두 번째 HUD 이미지가 정적 그라데이션이 아니라 이동 띠를 따라 변하면 이 판정은 틀렸다.
- 미확인 범위: UI 렌더러의 텍스처 바인딩 함수, TextureGroup에 이름으로 등록되는 메모리 텍스처 목록(스크린샷, 지도 등)이 실시간 장면을 담는지, `MaterialsDir`이 가리키는 폴더, 모바일 빌드.

## R182 화면 공간 반사

- 판정: 예상 변경 (반사 품질 조건과 화면 밖 동작 구체화). 화면 의존 반사는 엔진 내부 기능이며 제작자 프레임 접근과 무관하다.
- 실측 영향: 반사 품질을 Medium 이상으로 고정한다. 물체를 화면 가장자리로 옮기면 반사상이 가장자리 쪽에서 서서히 사라지고, 완전히 나가면 하늘 큐브맵 반사가 남는 것이 예상이다. 이동 직후 짧은 잔상이 보이면 시간 누적 때문이다.
- OS·빌드: Windows 1.26.70.3 / 1.26.71.1 일치. ScreenSpaceReflections, DeferredIndirectSpecular, DeferredWater, WaterExtinction, WaterPrepass material.bin과 `platform_config/pc/reflection_configuration.pc.json`.
- 근거:
  - ScreenSpaceReflections 샘플러: `GbufferDepth`, `GbufferNormal`, `GbufferRoughness`, `HiZBuffer`, `InputTexture`, `RasterColor`, `PreviousReflectionBuffer`. 유니폼: `SSRRayMarchingParams`, `SSRFadingParamsAndThickness`, `SSRRoughnessCutoffParams`, `SSRTemporalAccumulationParams`, `HiZMipCount`, `ViewportScale`. 패스 `SSRFillGaps`, 변형 `ExtendedGapFill`. 셰이더 함수 이름 `SSRRayMarch`, `SSRRayMarchHZB`, `SSRGetReflectedColor`(`u_prevViewProj` 사용).
  - DeferredWater 샘플러에는 장면 색이 없다(G 버퍼, `SceneDepth`, 그림자, `ScatteringBuffer`, `SpecularIBLRecords` 등). SSR 결과는 DeferredIndirectSpecular의 `SSRTexture`로 들어가고 같은 머티리얼이 `SpecularIBLRecords`도 읽는다.
  - SSR 설정 함수: 1.26.70.3 0x14cc270f0, 1.26.71.1 0x14cc4d280(4096바이트 일치). 프레임 그래프 함수 1.26.70.3 0x144bcc750(71: 0x144bf1c00, 앞 4096바이트 일치) 안에서 `SSRColorBufferBlit`(70 0x144c02685, 71 0x144c27b35)과 `SSRTexture`(70 0x144c1b63b)를 참조한다.
  - 출고 설정: low `ssr_enabled` false, medium·high·ultra true. `roughness_cutoff` 0.4, `roughness_fade_start` 0.3, `fading_distance` 0.75, `ssr_scale` low·medium 0.5, high 1.0.
- 확인한 처리 단계: 불투명 장면을 그린 뒤 색 버퍼를 SSR 입력으로 복사하고, 깊이·노멀·거칠기 G 버퍼와 Hi-Z로 화면 공간에서 광선을 진행해 맞은 화면 픽셀의 색을 가져온다. 이전 반사 버퍼와 섞어 시간 누적을 하고 빈 곳을 메운다. 결과는 간접 정반사 단계에서 IBL과 합쳐진다. 화면에 없는 물체는 반사에 들어갈 수 없다.
- 다른 가설: 위키(vv-settings.mdx)는 "VV SSR은 물에서만 동작"이라 적었지만, 머티리얼은 일반 G 버퍼 거칠기 기준(차단 0.4)으로 동작하므로 매끈한 블록 표면에도 SSR이 붙을 수 있다. 어느 쪽인지는 코드에서 확정하지 않았다. `u_prevViewProj` 사용으로 보아 반사 색이 이전 프레임 좌표로 재투영될 수 있어 1프레임 지연 가능성이 있다.
- 반증할 실측: Low 프리셋에서도 화면 의존 반사가 보이거나, 화면 밖으로 나간 물체의 반사가 계속 남으면 위 설명이 틀렸다.
- 미확인 범위: 셰이더 내부에서 `RasterColor`와 `InputTexture` 중 어느 쪽이 현재 프레임 색인지, 시간 누적 가중치 값, 물 표면이 `GbufferRoughness`를 어떻게 쓰는지, 콘솔·모바일 설정.

## R184 다각형 결정화

- 판정: 미지원 근거 (184C 실시간 장면 재샘플링, 일반 클라이언트). 184A 원본과 184B 고정 다각형 판은 실측 대상 그대로다.
- 실측 영향: 184C는 R181과 같은 이유로 실시간 후보를 만들 수 없다. 184B에서 셀 안을 지나가는 띠가 그대로 비치면 반투명 오버레이일 뿐이고, 셀 전체가 한 색으로 바뀌는 결과는 팩만으로는 예상되지 않는다.
- OS·빌드: Windows 1.26.70.3 / 1.26.71.1, 머티리얼 159개 리소스 선언.
- 근거: R181과 같다. 셀 단위로 화면 색을 다시 읽으려면 장면 색 샘플러와 좌표를 정하는 셰이더가 필요하다. 그런 샘플러가 있는 머티리얼(ColorPostProcessing, Bloom, SSR, Upscaling, FSR1 등)은 제작자가 고를 수 없는 엔진 패스이고, 내장 효과 중 화면을 셀로 양자화하는 패스 이름이나 유니폼은 찾지 못했다(ColorPostProcessing 유니폼은 색 보정, 톤매핑, 노출 값뿐이다).
- 확인한 처리 단계: VV 색 보정은 픽셀별 색 변환(`ColorGrading_*`, `TonemapParams0`, `GenericTonemapper*`)이며 이웃 픽셀 좌표를 바꾸는 매개변수가 없다. FullscreenEffect의 `UVAnimation` 변형은 자기 `MatTexture`의 UV만 움직인다.
- 다른 가설: SSR 반사면 위에서는 장면이 반사로 다시 보이므로 물 위 184B 판은 반사 때문에 셀 안 색이 움직일 수 있다. 이것을 장면 재샘플링으로 오인하지 않도록 물 없는 배경에서 한 번 더 찍는다.
- 반증할 실측: 184C의 두 번째 이미지가 띠를 따라 셀 단위로 색을 바꾸면 판정이 틀렸다.
- 미확인 범위: R181과 같다.

## R183 해상도 축소

- 판정: 원인 분리 근거 (HUD는 업스케일 뒤, 렌더 배율은 장면만).
- 실측 영향: Resolution(업스케일 비율)과 Upscaling mode(TAAU, Bilinear)를 따로 바꿔 기록한다. 장면의 얇은 선과 블록 경계만 변하고 HUD는 변하지 않는 것이 예상이다. 고정 셀 모자이크가 아니라 전체 화면의 균일한 재표본(Bilinear는 흐림, TAAU는 정지 시 선명하고 움직일 때 잔상이나 떨림)이 예상이다.
- OS·빌드: Windows 1.26.70.3 / 1.26.71.1 일치(아래 한 함수는 부분 일치). FSR1, Upscaling, Checkerboarding, ColorPostProcessing, Blit, ScreenBlit material.bin, `platform_config/pc/platform_configuration.pc.json`, vanilla `texts/en_US.lang`.
- 근거:
  - 옵션: `options.upscaling`(Upscaling), `options.upscalingPercentage`(Resolution, 0은 Automatic, 100은 Native), `options.upscalingMode`(TAAU, Bilinear), `options.targetResolution`. PC 프리셋은 티어별로 `target_resolution`(720p~2160p)과 `upscaling_mode`(bilinear, taau)를 정하고 `lighting_mixed_res_enabled`는 모두 false다.
  - Upscaling 머티리얼(TAAU): 샘플러 `InputFinalColor`, `InputTAAHistory`, `InputBufferMotionVectors`, 유니폼 `RenderResolution`, `DisplayResolution`, `SubPixelJitterAndValidHistory`, `TAAUpscalingParameters`. 설정 함수 70 0x14cc2f080, 71 0x14cc55210(4096바이트 일치).
  - FSR1 머티리얼: `InputTex`, `OutputTex`, `FSRConst0~3`, `InputAndOutputResolution`, 패스 `FSR1Compute`, `FSRFilterMode` 값 EASU, RCAS, BILINEAR. "Bilinear Upsample"과 "FSR1 EASU Upsample"을 함께 쓰는 함수: 70 0x14cc5b1f0, 71 0x14cc81380(마스크 일치 1115/2039바이트, 71에서 두 문자열 참조를 직접 확인).
  - 프레임 그래프 함수(70 0x144bcc750, 71 0x144bf1c00)의 문자열 참조 순서: `WaitOnUpscalingOutput`(70 0x144c0b6b2, 71 0x144c30b62), `ForceRasterizedObjects`(71 0x144c32624), `FullScreenOverlayTransparent`, `FSR1`, `BlitFSRToBackBuffer`(70 0x144c11da1, 71 0x144c37251), `[ClearColorDepth][ColorCorrectedUI]`, `BlitColorCorrectedUIToScreen`(70 0x144c134e6, 71 0x144c38996), 그다음 `EntitiesInUI`.
  - ColorPostProcessing(70 0x14cc510a0, 71 0x14cc77230)과 Bloom, Blit, ScreenBlit은 `ViewportScale` 유니폼이 있어 내부 해상도 대상의 일부 영역을 샘플한다. UI 머티리얼에는 `ViewportScale`이 없다.
  - Checkerboarding 머티리얼은 G 버퍼 입출력(`ColorMetalnessInput/Output`, `NormalInput/Output`, `PlaneIDInput/Output`, `DoCheckerboarding`)만 다루고, 관련 문자열은 `CheckerboardUpscale`, `options.lightingMixedResUpscale`이다.
- 확인한 처리 단계: 월드는 내부 해상도로 그려지고 색 보정과 톤매핑도 그 해상도에서 돈다(`ViewportScale`, Upscaling 입력 이름 `InputFinalColor`). 그다음 TAAU(이력과 모션 벡터 사용) 또는 FSR1 머티리얼 경로(Bilinear 또는 EASU)로 출력 해상도로 키우고 백버퍼로 복사한다. UI는 그 뒤 `ColorCorrectedUI` 대상에 따로 그려 화면에 합친다. 픽셀 경계가 바뀌는 곳은 업스케일 단계이며, 체커보드는 조명 혼합 해상도용이라 PC 기본 프리셋에서는 꺼져 있다.
- 다른 가설: 참조 순서는 코드 배치 순서이고 실행 순서를 직접 증명하지 않는다. `FullScreenOverlayTransparent`(호박, 가루눈 오버레이)가 업스케일 전 내부 해상도에서 그려지는지 후에 그려지는지는 확정하지 않았다. EASU 경로는 코드에 있으나 PC 언어 파일과 프리셋에는 TAAU와 Bilinear만 있으므로 PC에서 EASU를 고를 방법은 확인되지 않았다. `ColorCorrectedUI`라는 이름은 UI에도 별도 색 처리가 있을 수 있음을 뜻하지만 내용은 읽지 않았다.
- 반증할 실측: Resolution을 낮췄을 때 HUD 글자 경계도 함께 흐려지면 UI가 업스케일 앞에 있다는 뜻이므로 위 순서가 틀렸다.
- 미확인 범위: 프레임 그래프의 실제 실행 순서(역컴파일하지 않음), Bilinear 선택 시 FSR1 BILINEAR 모드를 쓰는지 별도 블릿을 쓰는지, 모바일의 Automatic 해상도 동작, Fancy·Simple 모드의 해상도 처리.

## 실측 후속 R183

현장 결과(Windows 1.26.71.1, VV): `upscaling_percentage` 50에서 월드만 흐려지고 HUD는 그대로였다. `gfx_upscaling=1`에 렌더 배율 100%에서는 변화가 없었다. 아래는 이 결과에 대한 코드 판독이다.

- 판정: 원인 분리 근거. 100%(배율 1.0)에서는 VV 업스케일러(TAAU, FSR1 Bilinear, FSR1 EASU)가 프레임 그래프에서 통째로 빠진다. `gfx_upscaling`은 VV 설정이 아니라 RTX 모드의 업스케일링 토글이다.
- 실측 영향: VV에서 업스케일 방식 차이를 보려면 Resolution을 100 미만으로 낮춘 뒤 `upscaling_mode`만 바꿔 비교한다. 100%에서 TAAU와 Bilinear를 바꿔 차이가 없는 것은 정상이다. `gfx_upscaling`은 VV 실험 변수에서 뺀다.
- OS·빌드: Windows 1.26.70.3 정적 분석, 1.26.71.1에서 같은 판정 코드를 바이트 패턴으로 확인했다. vanilla `__brarchive/ui/settings_sections.brarchive`, 사용자 `options.txt`.
- 근거:
  - 옵션 키(사용자 options.txt 실제 키): `gfx_upscaling`, `upscaling_mode`, `upscaling_percentage`, `target_resolution`. 등록 함수는 1.26.70.3 0x1437b39a0(71: 0x1437d8e60, 4096바이트 일치)이다. `gfx_upscaling`은 0x1437ccfeb에서 키 문자열을 직접 만들고 표시 이름 `options.upscaling`(Upscaling)을 붙인다. `upscaling_mode`(0x1437e67b6)와 `upscaling_percentage`(0x1437e65fb)도 같은 함수에서 쓴다.
  - 설정 화면(vanilla settings_sections): `upscaling_toggle`(`#graphics_upscaling`, 표시 이름 `options.upscaling`, 툴팁 `#rtx_disabled_option_upsell_tooltip_text`)은 `#graphics_mode_is_ray_traced`일 때만 보인다. `upscaling_mode` 드롭다운(TAAU, Bilinear)과 `upscaling_percentage` 슬라이더(Resolution)는 `#graphics_mode_is_deferred`(VV)일 때만 보인다.
  - RTX 쪽 업스케일 함수 1.26.70.3 0x14cb90060은 `Upscaling Mode: DLSS`, `Upscaling Mode: Fallback`, `Upscaling Mode: Off`와 DLSS 매개변수만 쓴다. VV 프레임 그래프와는 다른 경로다.
  - VV 업스케일 판정: 프레임 그래프 함수(70 0x144bcc750, 판정 위치 0x144bccc56~0x144bccc7f / 71 0x144bf1c00, 판정 위치 0x144bf2106, 판정 명령열 전체 일치, 상수도 같음)는 설정 구조에서 업스케일 방식 정수와 배율 실수를 읽는다. 배율이 1.0보다 작은지를 한 번 판정하고, 방식이 0이면 TAAU 플래그, 방식이 2 또는 3이면 FSR1 플래그를 세운다. 두 플래그 모두 그 뒤 "배율 1.0 미만" 판정과 AND 된다. 따라서 배율이 1.0이면 두 경로 모두 꺼진다.
  - TAAU 플래그는 G 버퍼 프리패스 앞 준비 단계 두 곳(70 0x144bd30b1, 0x144bd3c9f), 깊이 복사 부근의 대상 선택(0x144bec0f9), `WaitOnUpscalingOutput` 앞 TAAU 작업(0x144c0b51e)에서 검사된다. FSR1 플래그는 색 보정 호출(0x14cc510a0) 바로 뒤의 FSR1 블록(0x144c11967)과 그 앞 준비(0x144c117d4)에서 검사된다.
  - FSR1 설정 함수(70 0x14cc5b1f0, 71 0x14cc81380)는 한 바이트 값으로 "Bilinear Upsample"과 "FSR1 EASU Upsample" 중 하나를 패스 이름으로 고르고, 다른 바이트 값이 켜져 있으면 "FSR1 RCAS" 선명화 패스를 하나 더 붙인다. Bilinear 모드도 FSR1 컴퓨트 머티리얼의 BILINEAR 변형으로 그린다는 뜻이다.
- 확인한 처리 단계: VV에서 배율이 1.0이면 월드는 출력 해상도로 바로 그려지고, 색 보정 뒤 업스케일 패스 없이 백버퍼로 간다. TAAU의 이력 버퍼, 모션 벡터 쪽 준비, 업스케일 작업도 같은 플래그에 묶여 있어 1:1 시간 누적은 일어나지 않는다고 판독된다. 배율이 1.0 미만일 때만 방식 값에 따라 TAAU 또는 FSR1(Bilinear, EASU, 선택적 RCAS)이 붙는다.
- 다른 가설: 서브픽셀 지터(`SubPixelOffset` 유니폼, 여러 머티리얼에 있음)는 다른 곳에서 정해질 수 있다. 100%에서도 지터가 켜져 있다면 이력 없이 지터만 남아 미세한 떨림이 보일 수 있으나, 이 값을 정하는 코드는 읽지 않았다. options.txt의 `upscaling_mode` 값(현재 0)과 렌더러 방식 값(0 TAAU, 2·3 FSR1)의 대응도 확인하지 않았다. 렌더러 값 1의 의미도 모른다.
- 확인해 줄 실측: Resolution 50에서 TAAU와 Bilinear를 바꾸면 차이가 나야 한다(TAAU는 정지 시 선명하고 카메라를 돌리면 잔상, Bilinear는 고르게 흐리고 잔상 없음). 같은 둘을 Resolution 100에서 바꾸고 정지 화면을 픽셀 단위로 비교했을 때 같고, 카메라를 빠르게 돌려도 TAAU 잔상이 없으면 우회 판독이 맞다. RTX 지원 GPU에서 RTX 모드로 바꾸면 `gfx_upscaling` 토글이 보이고 VV의 두 컨트롤은 사라져야 한다.
- 미확인 범위: 서브픽셀 지터의 활성 조건, `upscaling_mode` 저장값과 렌더러 방식 값의 대응, 방식 1과 3의 정체(EASU가 3인지), Automatic(0%) 해상도에서 실제 배율을 정하는 코드, 모바일.

### 2차 후속: 방식 값 대응, TAAU 정지 시 동작, Bilinear의 RCAS

현장 결과(Windows 1.26.71.1, VV, 3회): Resolution 100에서 `upscaling_mode` 0과 1의 정지 프레임 차이는 평균 1.03으로, 같은 방식 반복 잡음 1.31보다 작았다(우회 판독과 일치). Resolution 50에서는 방식 0이 정지 상태에서 더 흐렸다(경계 평균 5.3, 방식 1은 8.1).

- 판정: 예상 변경. 앞 절의 "TAAU는 정지 시 선명"은 언어 파일 설명 문구에서 옮긴 것이고 코드 근거가 없었다. 이 예상은 철회한다. 코드상 Bilinear 경로에만 선택적 RCAS 선명화가 있고 TAAU 경로에는 선명화 패스가 없으므로, 방식 0(TAAU)이 정지 상태에서 더 흐린 현장 결과는 코드와 모순되지 않는다.
- options.txt 값과 방식의 대응(코드 확인):
  - 설정 화면 컨트롤러(70 0x146731f20, 0x146742b2f~0x146742bce)가 `#upscaling_mode_radio_taau`에 값 0, `#upscaling_mode_radio_bilinear`에 값 1을 짝짓는다.
  - 프리셋 JSON 파서(70 0x1421d7470)의 열거 항목도 `taau`(0x1421dbb4d)가 0, `bilinear`(0x1421dbe76)가 1이다(각 항목의 접근 함수 0x142266fb0, 0x142267170이 0과 1을 기록).
  - 따라서 options.txt `upscaling_mode:0`은 TAAU, `1`은 Bilinear다. 현장의 "방식 0"은 TAAU가 맞다.
  - 옵션 값은 설정 객체의 가상 함수로 그대로 전달된다(70 0x14381a5a3~0x14381a655, 옵션 id 0x243).
- 렌더러 방식 값(프레임 그래프, 앞 절의 판정 위치): 0은 TAAU 플래그다. 2와 3은 FSR1 플래그이고, 3일 때만 "Bilinear Upsample" 플래그가 선다(70 0x144bcd4e9 `cmp r14d, 3`, 값은 0x144c11ae7에서 FSR1 설정 구조 +0x14로 복사). 2는 "FSR1 EASU Upsample"이다. 옵션 값 1이 렌더러 값 3으로 바뀌는 변환 코드는 찾지 못했다(설정 구조에 직접 쓰는 명령이 바이너리에 없어 통째로 복사되는 것으로 보인다). 렌더러 값 1이 그대로 들어간다면 TAAU도 FSR1도 붙지 않는 단순 확대 경로가 된다. 어느 쪽이든 옵션 1은 TAAU가 아니다.
- TAAU 정지 시 동작:
  - TAAU 플래그 아래에서 프레임 그래프가 설정 구조 +0x34를 표 인덱스로 읽는다(70 0x144bd30cc). 지터 수열 선택으로 보이며 지터도 TAAU 플래그에 묶여 있다.
  - TAAU 유니폼 설정 함수(70 0x14cc31fd0)는 위에서 받은 값(`SubPixelJitterAndValidHistory`, `TAAUpscalingParameters`, 현재·이전 뷰 투영)을 복사만 한다. 카메라가 완전히 멈췄을 때 이력을 초기화하거나 줄이는 분기는 이 함수에 없다. 이력 유효 판정과 혼합 가중치는 상위 코드와 셰이더 안에 있어 읽지 못했다.
  - TAAU 경로에는 RCAS 같은 후처리 선명화가 없다(TAAU 함수 문자열은 `TAAUpscaling`과 입력 이름뿐).
- Bilinear의 RCAS:
  - FSR1 설정 함수(70 0x14cc5b1f0 / 71 0x14cc81380)는 구조 +0x16 바이트가 1이면 첫 패스 출력을 중간 대상에 받고 "FSR1 RCAS" 패스를 추가한다. 선명도는 구조 +0x18 실수로 exp2(-값)을 계산해 넘긴다.
  - 이 두 값은 렌더러 설정 구조 +0x28(바이트)과 +0x20(실수)에서 복사된다(70 0x144c11afa, 0x144c11b04). Bilinear인지 EASU인지와 상관없이 같은 바이트로 켜진다.
  - 기본값과 이 값을 정하는 코드는 찾지 못했다. 출고 renderer JSON에는 sharpness, rcas 키가 없고, 클라이언트의 `sharpness` 문자열 참조는 마법 부여 하나뿐이다.
- 실측 영향: Resolution 50에서 Bilinear가 더 선명한 것은 RCAS가 켜져 있거나 TAAU 이력 혼합이 흐리게 만드는 것 중 하나로 설명된다. 코드만으로는 둘을 가를 수 없다.
- 확인해 줄 실측:
  - 검은·흰 경계가 있는 정지 장면을 Resolution 50, Bilinear로 찍는다. 경계 가로 단면에서 이웃 원래 픽셀의 최솟값과 최댓값 사이를 선형으로 잇는 경사(전이 폭 약 2출력 픽셀)만 보이면 RCAS가 꺼진 것이다. 경사가 그보다 가파르거나 경계 양쪽에 밝기 넘침이 있으면 RCAS가 켜진 것이다.
  - TAAU는 카메라를 멈춘 직후부터 1~2초 동안 같은 지점의 경계 값을 프레임별로 기록한다. 시간이 지날수록 선명해지면 이력 누적이 동작하는 것이고, 처음부터 끝까지 같은 흐림이면 정지 상태에서도 누적 이득이 없는 것이다.
- 미확인 범위: 옵션 1에서 렌더러 값 3으로의 변환 위치(또는 값 1의 단순 확대 경로), RCAS 켜짐 바이트(+0x28)와 선명도(+0x20)의 기본값과 설정 경로, TAAU 이력 유효 판정과 혼합 가중치, 1.26.71.1에서 이 절의 옵션 쪽 주소(설정 화면 컨트롤러와 프리셋 파서)는 대응 함수를 찾지 않았다.

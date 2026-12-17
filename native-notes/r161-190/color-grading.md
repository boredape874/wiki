# R161-R168, R188-R190 네이티브 확인: 색 보정 프로필

모든 판정은 코드, 머티리얼, 공개 타이핑에서 나온 예측이고 게임에서 확인한 동작이 아니다.

# 즉시 전달

- R164 밝기 구간 분리: 팩 수정 필요. 1.26.70.3 기본 설정 객체에서 shadowsMax와 highlightsMin은 둘 다 1.0이고 shadows, highlights의 enabled 기본값은 false다. matrix.mjs의 shadow, highlight, split 프로필은 enabled와 gain만 적으므로 경계 값이 둘 다 1.0(장면 평균 휘도와 같은 값)이 되어 split에서는 중간톤 구간이 사라진다. 공식 문서도 두 값이 같으면 안 된다고 적는다. 수정: profiles.shadow, profiles.split의 shadows에 `shadowsMax: 0.5`, profiles.highlight, profiles.split의 highlights에 `highlightsMin: 2.0`을 명시한다(JSON 문서 범위 shadowsMax 0.1~1.0, highlightsMin 1.0~4.0).
- R162 offset, R164 경계: 예상 변경. offset과 두 경계 값은 장면 평균 휘도에 곱해진다(공식 문서). ColorPostProcessing은 s_AverageLuminance0, s_PreExposureLuminance0를 읽고 자동 노출이 켜져 있다(엔진 data/renderer/average_luminance.json). 같은 offset이나 경계라도 화면에 무엇이 많이 보이는지에 따라 결과가 달라지므로 색표가 화면을 차지하는 비율과 시선을 고정하고 노출 안정 후 촬영해야 하며, offset을 "밝기와 무관한 고정 가산"으로 예상하면 안 된다.
- R188, R189 런타임 전환: 예상 변경, 서버 제어 실험 가능. `@minecraft/server-graphics` 1.0.0(정식, npm 2026-09-15)에 getBiomeColorGrading(biome)과 getPlayerColorGrading(biome, player)가 있고, BiomeColorGrading은 midtones/shadows/highlights의 contrast, gain, gamma, offset, saturation과 shadowsMax, highlightsMin, temperature를 set/reset 한다. 클라이언트 1.26.70.3에는 GraphicsOverrideParameterPacket 페이로드(Biome Identifier, Player Identifier, 파라미터 enum, Reset)가 있다. matrix.mjs 첫 줄 주석("BP does not switch it")은 값 단위 변경에 대해서는 틀렸다. 바꿀 수 없는 것: 톤매핑 operator, 프로필 식별자 자체, shadows/highlights/temperature의 enabled. R188 B와 R189 B는 BP manifest에 `{"module_name":"@minecraft/server-graphics","version":"1.0.0"}`를 추가하고 runtime.js에서 plains와 desert 각각에 대해 getPlayerColorGrading(biome, player).setMidtonesSaturation({x:0,y:0,z:0})와 resetMidtonesSaturation()을 호출하는 방식으로 실측할 수 있다.
- R167, R168 실측 위치: 팩 범위 주의. pack.mjs는 plains와 desert의 client_biome만 덮어쓴다. 다른 바닐라 바이옴은 바닐라 1.26.70.3 자체 프로필(예: minecraft:mesa_color_grading, 색온도 4800)을 계속 쓰므로, 경로 중간에 강이나 해변 등 다른 바이옴이 끼면 그 구간은 팩 프로필이 아니다. 경로가 plains와 desert만 지나도록 /locate와 F3 없이도 확인 가능한 좌표를 기록한다.

# 사례별 판정

공통 근거와 주소. 1.26.71.1 대응은 rel32와 RIP 변위를 가린 바이트 패턴으로 찾았고, 길이 4096은 비교 상한까지 전부 일치했다는 뜻이다.

| 역할 | 1.26.70.3 | 1.26.71.1 | 일치 길이 |
| --- | --- | --- | --- |
| 색 보정 JSON 스키마(V0, V1) 등록 | 0x143635b10 | 0x14365afd0 | 4096 |
| 식별자 조회, 없을 때 기본 객체 생성 | 0x143649ff0 | 0x14366f4b0 | 1988(전체) |
| format_version 처리 | 0x14364a990 | 0x14366fe50 | 4096 |
| color_grading 폴더 로더 | 0x14364cd60 | 0x143672220 | 2796(전체) |
| client_biome color_grading_identifier 검증 | 0x142efbd70 | 0x142f20e60 | 1333(전체) |
| 바이옴별 설정 누락 경고("will use default settings instead") | 0x143655fb0 | 0x14367b470 | 1505(전체) |
| ColorPostProcessing 유니폼 설정 | 0x14cc510a0 | 0x14cc77230 | 4096 |
| 렌더러 유니폼 등록(BiomeBlendingMap, ColorGrading_OptimizeGammaCorrection 등) | 0x144bcc750 | 0x144bf1c00 | 4096 |
| GraphicsOverrideParameterType enum | 0x144374940 | 0x144399df0 | 4096 |
| GraphicsOverrideParameterPacket 페이로드 | 0x144372dd0 | 0x144398280 | 4096 |
| server-graphics 스크립트 함수 등록 | 0x14e663100 | 0x14e689290 | 4096 |
| renderer/tone_mapping.json 스키마 | 0x14303eca0 | 0x143064160 | 4096 |
| renderer/average_luminance.json 스키마 | 0x14362ebc0 | 0x143654080 | 3892(전체) |
| deferred_lighting 공유 설정(local_exposure, biome_blending) | 0x14365cc40 | 0x143682100 | 414(전체) |

머티리얼: `ColorPostProcessing.material.bin`(패스 ColorPostProcess), `GammaScreenColorPostProcessing.material.bin`, `LuminanceHistogram.material.bin`, `LocalExposure.material.bin`, 그리고 BiomeBlendingMap 사용처 확인을 위해 전체 159개를 문자열 검색했다.

ColorPostProcessing 유니폼과 샘플러(셰이더에 도달하는 값): ColorGrading_{Contrast,Gain,Gamma,Offset,Saturation}_{Midtones,Shadows,Highlights} 15개, ColorGrading_Temperature_Params, ColorGrading_Misc, ColorGrading_Misc2, TonemapParams0, GenericTonemapperCrosstalkParams, GenericTonemapperContrastAndScaleAndOffsetAndCrosstalk, LuminanceMinMaxAndWhitePointAndMinWhitePoint, ExposureCompensation, RasterizedColorEnabled, ScreenSize, ViewportScale. 샘플러: s_ColorTexture0, s_AverageLuminance0, s_PreExposureLuminance0, s_CustomExposureCompensation0, s_RasterizedColor0. 머티리얼 헤더에 톤매핑 연산자별 변형 플래그 이름은 없다. shadowsMax, highlightsMin, enabled 플래그, 연산자 번호를 담는 별도 이름의 유니폼도 없으므로 Misc, Misc2, TonemapParams0 안에 묶여 있다고 추정한다(셰이더 해석은 하지 않음, 미확인).

공식 문서: Microsoft Learn "Color Grading and Tone Mapping"(2025-10-01 갱신), server-graphics 모듈과 BiomeColorGrading 페이지(2026-12 갱신), Mojang bedrock-samples v1.26.70.3 resource_pack/color_grading와 biomes(gh api로 확인), npm @minecraft/server-graphics 1.0.0 index.d.ts.

## R161 흑백

- 판정: 근거 없음(실측만)
- 실측 영향: gray 프로필의 midtones.saturation [0,0,0]은 스키마 필드 이름과 문서 범위(0~10) 안이다. shadows/highlights가 꺼진 상태라 중간톤 값이 모든 픽셀에 적용된다는 문서 설명과 기본 enabled=false가 맞으므로 팩 수정은 필요 없다.
- OS·빌드: Windows 1.26.70.3 정적 분석, 1.26.71.1 대응 함수 일치. ColorPostProcessing.material.bin.
- 근거: 0x143635b10(1.26.71.1 0x14365afd0) 스키마의 Midtones 필드 contrast, gain, gamma, offset, saturation. 기본 객체 0x143649ff0(0x14366f4b0). 유니폼 ColorGrading_Saturation_Midtones.
- 확인한 처리 단계: JSON은 cereal 스키마로 이름 그대로 읽힌다. V1 스키마의 color_grading은 midtones, highlights, shadows, temperature를 가지고 최상위는 description, color_grading, tone_mapping이다. 값은 셰이더 유니폼 이름 그대로 ColorPostProcess 패스에 전달된다.
- 다른 가설 / 반증할 실측 / 미확인 범위: 파서가 범위를 벗어난 값을 자르는지는 스키마 등록에서 범위 제약을 찾지 못했고 유니폼 설정 함수의 클램프도 확인하지 못했다. 0과 1은 문서 범위 안이므로 이 사례에는 영향이 없다. 월드만 바뀌고 UI는 안 바뀌는지는 [composition-and-effects.md](composition-and-effects.md)의 R185에서 다루며, 이 패스에 s_RasterizedColor0와 RasterizedColorEnabled가 있다는 점만 전달한다.

## R162 채널별 색조

- 판정: 예상 변경
- 실측 영향: offset은 장면 평균 휘도에 곱해진 뒤 더해지므로(문서), offset 0.12의 효과 크기는 화면 평균 밝기와 자동 노출 상태에 따라 달라진다. 밝은 면과 어두운 면 비교 외에 색표가 화면에서 차지하는 비율과 주변 밝기를 고정해야 회차 간 비교가 된다.
- OS·빌드: Windows 1.26.70.3 / 1.26.71.1 일치. ColorPostProcessing.material.bin, LuminanceHistogram.material.bin.
- 근거: 유니폼 ColorGrading_Gain_Midtones, ColorGrading_Offset_Midtones와 샘플러 s_AverageLuminance0. 엔진 data/renderer/average_luminance.json(low_percent 80, high_percent 100, adaptive_time_coefficient 1.0, light_adaptation 1.0, dark_adaptation 1.0), 스키마 0x14362ebc0(0x143654080).
- 확인한 처리 단계: 같은 패스가 평균 휘도 텍스처를 샘플링한다. 평균 휘도는 LuminanceHistogram의 BuildHistogram, CalculateAverage 패스가 이전 프레임 값과 섞어 만든다(PreviousFrameAverageLuminance, AdaptedFrameAverageLuminance).
- 다른 가설 / 반증할 실측 / 미확인 범위: offset 효과가 장면 밝기와 무관하게 일정하게 나오면 문서 설명과 다르다는 반증이다. gain 1.6은 문서 범위(0~10) 안이다.

## R163 포스터화

- 판정: 예상 변경
- 실측 영향: contrast 2, 4는 문서 범위(0~4) 안이고 4는 상한이다. 엔진 설정 local_exposure가 true이고 LocalExposure 패스(bilateral grid)가 있으므로 같은 회색 램프라도 화면 위치와 주변 밝기에 따라 단계가 달라질 수 있다. 단계 수는 램프가 화면 중앙의 같은 크기로 보일 때만 비교한다.
- OS·빌드: Windows 1.26.70.3 / 1.26.71.1 일치. LocalExposure.material.bin(패스 ApplyLocalExposure, GaussianDownsample), ColorPostProcessing.material.bin.
- 근거: data/renderer/shared_config/deferred_lighting_configuration.shared.json(local_exposure true, biome_blending true, optimize_gamma_correction true), 스키마 0x14365cc40(0x143682100).
- 확인한 처리 단계: 색 보정 대비는 유니폼 ColorGrading_Contrast_Midtones로 전달된다. 국소 노출은 별도 패스에서 장면 색을 다룬다.
- 다른 가설 / 반증할 실측 / 미확인 범위: 국소 노출 패스와 색 보정 패스의 순서는 확인하지 않았다. 의도적 양자화 경로는 찾지 못했다.

## R164 밝기 구간 분리

- 판정: 팩 수정 필요
- 실측 영향: 현재 shadow, highlight, split 프로필은 경계 값을 생략해 둘 다 기본 1.0이 된다. 그림자 구간은 평균 휘도 미만 전체, 하이라이트 구간은 평균 휘도 초과 전체가 되고 split에서는 중간톤이 없다. 경계를 명시하고, 결과는 평균 휘도에 따라 움직이므로 색 전이 위치를 회색표 단계 번호로 적을 때 노출 안정 후 값을 쓴다.
- 수정: matrix.mjs profiles에서 `shadow:{shadows:{enabled:true,shadowsMax:.5,gain:[.4,.75,1.6]}}`, `highlight:{highlights:{enabled:true,highlightsMin:2,gain:[1.6,.65,.35]}}`, split도 같은 두 값을 넣는다. 필드 이름은 shadows 객체 안의 `shadowsMax`, highlights 객체 안의 `highlightsMin`이다(스키마 문자열 확인).
- OS·빌드: Windows 1.26.70.3 / 1.26.71.1 일치. ColorPostProcessing.material.bin.
- 근거: 스키마 0x143635b10의 Highlights(enabled, highlightsMin, contrast, gain, gamma, offset, saturation)와 Shadows(enabled, shadowsMax, 같은 다섯 값). 기본 객체 0x143649ff0(0x14366f4b0): midtones contrast 1, gain 1, gamma 2.2, offset 0, saturation 1; highlights enabled false, highlightsMin 1.0, 나머지는 midtones와 같은 기본값; shadows enabled false, shadowsMax 1.0, 같은 기본값; temperature enabled false, 6500. 유니폼 ColorGrading_*_Shadows, ColorGrading_*_Highlights. 문서의 "This value should not be equal to Highlight Min".
- 확인한 처리 단계: 식별자 조회 함수는 없는 식별자에 대해 위 기본값으로 객체를 만든다. JSON 로드도 같은 기본 생성자에서 시작한다고 보는 것이 자연스러우나 로드 경로에서 직접 확인하지는 않았다(중간 확신). 생략한 shadows의 contrast, gamma, offset, saturation은 1, 2.2, 0, 1이 될 것으로 예측한다.
- 다른 가설 / 반증할 실측 / 미확인 범위: 셰이더가 경계 사이를 선형 혼합하는지, 계단으로 나누는지는 셰이더를 해석하지 않아 모른다. 경계를 넣은 뒤에도 split에서 중간 회색 단계가 그림자나 하이라이트 색을 띠면 기본값 추정이 틀렸거나 혼합 폭이 넓다는 뜻이다. 스크립트 범위(shadowsMax 0~1, highlightsMin 1~20)와 JSON 문서 범위(0.1~1, 1~4)가 다르므로 범위 밖 값은 쓰지 않는다.

## R165 톤매핑

- 판정: 예상 변경
- 실측 영향: 연산자 이름은 aces, hable, reinhard, reinhard_luma, reinhard_luminance, generic 여섯 개이고 팩의 generic, hable, reinhard, aces는 모두 유효하다. 자동 노출이 켜져 있고 노출 설정은 엔진 data/renderer 폴더에 있어 팩에서 바꾸는 경로를 찾지 못했으므로, 백색 포화점 비교는 노출 적응이 끝난 뒤(같은 시선 수 초 유지) 해야 한다.
- OS·빌드: Windows 1.26.70.3 / 1.26.71.1 일치. ColorPostProcessing.material.bin, RTXPostFX.Tonemapping.material.bin은 RTX 경로라 제외.
- 근거: 스키마 0x143635b10의 Tonemapper enum 문자열과 ToneMapping 구조의 필드 이름 `operator`(코드 안 8바이트 즉시값으로 확인). data/renderer/tone_mapping.json(exposure_compensation_type constant, exposure_compensation 0.0, min_luminance -3, max_luminance 4, f_stop 19, min_white_point 1), 스키마 0x14303eca0(0x143064160). 유니폼 TonemapParams0, GenericTonemapper*, LuminanceMinMaxAndWhitePointAndMinWhitePoint, ExposureCompensation, 샘플러 s_CustomExposureCompensation0.
- 확인한 처리 단계: 연산자는 머티리얼 변형이 아니라 유니폼 값으로 고르는 것으로 보인다(헤더에 변형 이름이 없음). 노출 보정과 백색점은 엔진 설정에서 온다.
- 다른 가설 / 반증할 실측 / 미확인 범위: tone_mapping.json을 리소스 팩이 덮어쓸 수 있는지는 로더가 팩 스택을 도는지 확인하지 못했다(근거 없음). 식별자를 못 찾았을 때의 기본 연산자는 확인하지 못했다. reinhard_luma, reinhard_luminance를 추가 변형으로 넣을 수 있다.

## R166 감마

- 판정: 예상 변경
- 실측 영향: gamma 1.6(dark), 2.8(light)는 문서 범위 0~4 안이다. 문서상 감마는 색 보정과 톤매핑 뒤 최종 색에 적용되고 낮을수록 어둡다. 엔진 설정 optimize_gamma_correction이 true이고 렌더러가 ColorGrading_OptimizeGammaCorrection 값을 등록하므로, 감마가 표준 2.2에서 벗어날 때 다른 계산 경로를 탈 수 있다. 결과가 예상 방향과 반대이거나 변화가 없으면 이 설정을 기록에 남긴다.
- OS·빌드: Windows 1.26.70.3 / 1.26.71.1 일치. ColorPostProcessing.material.bin, GammaScreenColorPostProcessing.material.bin(ColorGrading_Misc만 사용).
- 근거: 0x144bcc750(0x144bf1c00)의 ColorGrading_OptimizeGammaCorrection, 0x14365cc40(0x143682100)의 optimize_gamma_correction, 유니폼 ColorGrading_Gamma_Midtones.
- 확인한 처리 단계: 감마 값은 다른 값과 같은 방식으로 유니폼에 들어간다. 최적화 플래그가 셰이더에서 무엇을 하는지는 보지 않았다.
- 다른 가설 / 반증할 실측 / 미확인 범위: 플래그의 효과는 미확인. 두 감마 값의 중간 회색 밝기 순서가 dark < neutral < light이면 문서대로다.

## R167 바이옴 전환

- 판정: 예상 변경
- 실측 영향: 팩 배선은 맞다. desert.client_biome.json의 minecraft:color_grading_identifier가 vv:gray를 가리키고 color_grading/desert.json이 그 식별자를 정의한다. 다만 팩은 plains와 desert만 덮어쓰므로 경로에 다른 바이옴이 끼면 바닐라 프로필이 적용된다. 바이옴 경계가 화면 픽셀 단위로 나뉘는 효과는 예상하지 않는다: 색 보정은 프레임 전체에 하나의 유니폼 세트로 들어가고, BiomeBlendingMap은 물 계열 머티리얼만 읽는다.
- OS·빌드: Windows 1.26.70.3 / 1.26.71.1 일치. 머티리얼 159개 검색: BiomeBlending을 포함한 것은 DeferredWater, PopulateVolume, WaterExtinction, WaterPrepass뿐.
- 근거: 클라이언트 바이옴 컴포넌트 이름 minecraft:color_grading_identifier와 필드 color_grading_identifier(SharedTypes::v1_21_70::ColorGradingIdentifierClientBiomeJsonComponent), 검증 0x142efbd70(0x142f20e60)과 오류 "color_grading_identifier: cannot find color grading definition '%s'". 누락 시 0x143655fb0(0x14367b470) "Color Grading settings: %s, does not exist. Biome: %s, will use default settings instead". 바닐라 v1.26.70.3 biomes/plains.client_biome.json, desert.client_biome.json(format 1.21.120, fog_appearance, atmosphere, lighting, water 컴포넌트 포함).
- 확인한 처리 단계: 로드 시 각 바이옴의 식별자가 정의돼 있는지 검사하고 없으면 경고 후 기본 설정을 쓴다. 전환 시간과 거리 혼합을 정하는 코드는 찾지 못했다.
- 다른 가설 / 반증할 실측 / 미확인 범위: 팩의 client_biome 파일이 바닐라 파일을 통째로 대체한다면 plains와 desert의 안개, 대기, 조명, 물 식별자가 빠진다. neutral과 border 팩이 같은 구조라 A/B 비교는 공정하지만 바닐라 화면과는 다를 수 있다. 병합 방식은 확인하지 않았다. 전이 거리와 잔류 시간은 실측만 가능하다.

## R168 카메라 기준점

- 판정: 근거 없음(실측만)
- 실측 영향: 프로필 선택이 카메라 위치를 따르는지 플레이어 위치를 따르는지 코드에서 확정하지 못했다. runtime.js는 near, far 장면에서 minecraft:free 카메라를 저장 지점에 두므로 2x2 실측 설계는 그대로 쓸 수 있다.
- OS·빌드: Windows 1.26.70.3 / 1.26.71.1 일치(아래 주소). 머티리얼 확인 범위는 R167과 같다.
- 근거: BiomeBlendingLastUpdatePosition 유니폼 등록 0x144bcc750(0x144bf1c00). 이 위치 값은 물 계열 바이옴 혼합 맵에 쓰이며 색 보정 머티리얼은 이 맵을 읽지 않는다.
- 확인한 처리 단계: 색 보정 값은 프레임 단위 전역 유니폼이다. 어느 좌표의 바이옴으로 값을 고르는지는 호출 경로(0x143655fb0을 부르는 7곳)를 끝까지 따라가지 못했다.
- 다른 가설 / 반증할 실측 / 미확인 범위: 물 혼합 맵과 같은 기준(카메라)을 쓸 가능성, 플레이어 위치를 쓸 가능성 둘 다 열려 있다. 플레이어는 plains, 카메라는 desert일 때 흑백이 나오면 카메라 기준이다.

## R188 폼 연동

- 판정: 예상 변경
- 실측 영향: 프로필 식별자를 바꾸는 런타임 입력은 찾지 못했지만, 값 단위 런타임 변경은 정식 스크립트 API로 가능하다. 폼 열기에서 getPlayerColorGrading(biome, player).setMidtonesSaturation({x:0,y:0,z:0}), 닫기에서 resetMidtonesSaturation()을 부르면 수동 프로필 교체 없이 폼 연동 실측을 할 수 있다. plains와 desert 두 BiomeType 모두에 호출해야 한다.
- 수정(선택): build.mjs BP manifest dependencies에 `{module_name:'@minecraft/server-graphics',version:'1.0.0'}` 추가(peer @minecraft/server ^2.3.0, 현재 2.12.0과 맞음). 시작 직후 제한 실행 모드에서는 호출할 수 없으므로 이벤트 처리기 안에서 호출한다.
- OS·빌드: Windows 1.26.70.3 클라이언트, BDS 1.26.70.26, 1.26.71.1 대응 일치. npm @minecraft/server-graphics 1.0.0(2026-09-15 게시, 1.26.70 이전).
- 근거: BDS의 ScriptModuleServerGraphics::ScriptBiomeColorGrading 메서드 36개(set/reset Midtones, Shadows, Highlights 각 Contrast, Gain, Gamma, Offset, Saturation, set/reset ShadowsMax, HighlightsMin, Temperature), 인자 Vec3 또는 float, 생성 인자(ServerLevel, ScriptBiomeType, ScriptPlayer 포인터). 함수 등록은 ScriptServerGraphicsModuleFactory.cpp 136행 getBiomeColorGrading, 147행 getPlayerColorGrading(BDS 0x146f714f0). 클라이언트 0x144374940(0x144399df0) enum: MidtonesContrast...ShadowsSaturation, HighlightsMin, ShadowsMax, Temperature 등. 페이로드 0x144372dd0(0x144398280): Parameter Keyframe Values, Float Value, Vec3 Value, Biome Identifier, Player Identifier, Identifier for Parameter, Reset Parameter.
- 확인한 처리 단계: 서버 스크립트가 바이옴과 선택적 플레이어를 지정해 파라미터 하나를 덮어쓰거나 리셋하고, 이 값은 GraphicsOverrideParameterPacket으로 클라이언트에 전달되는 구조다. 패킷 enum에 톤매핑 연산자, 프로필 식별자, enabled 플래그는 없다.
- 다른 가설 / 반증할 실측 / 미확인 범위: 패킷 수신 후 반영 지연과 보간 여부는 확인하지 않았다. 팩에서 shadows, highlights, temperature가 enabled false면 해당 값을 스크립트로 바꿔도 보이지 않을 것으로 예측한다(enabled를 켜는 enum 없음). /fog와 카메라 프리셋이 색 보정을 바꾸는 경로는 찾지 못했다(문자열 범위 검색만, 미확인).

## R189 개인별 필터

- 판정: 예상 변경
- 실측 영향: getPlayerColorGrading(biome, player)는 한 플레이어 대상 덮어쓰기이고 문서상 바이옴 덮어쓰기보다 우선한다. 한쪽 플레이어만 흑백을 받는 실험을 서버 스크립트로 할 수 있으므로 "개인 VV 전환은 별도 판정"을 스크립트 경로로 실측한다. 기기 설정 차이와 구분하려면 두 기기 모두 VV를 켠 상태에서 한쪽만 API를 호출한다.
- OS·빌드: Windows 1.26.70.3 / 1.26.71.1 일치, BDS 1.26.70.26.
- 근거: R188과 같음. 페이로드 필드 Player Identifier, 스크립트 객체 생성 인자 ScriptPlayer 포인터, 공식 문서 문장 "PlayerColorGrading controls will always take precedence over BiomeColorGrading".
- 확인한 처리 단계: 플레이어 덮어쓰기와 바이옴 덮어쓰기가 따로 존재하고 플레이어 쪽이 우선한다(문서). 서버가 해당 플레이어에게만 패킷을 보내는지는 BDS 전송 코드를 보지 않았다.
- 다른 가설 / 반증할 실측 / 미확인 범위: 상대 화면이 같이 바뀌면 패킷이 전체 전송되는 것이다. 재접속, 차원 이동 후 덮어쓰기가 유지되는지 미확인.

## R190 기기별 비용

- 판정: 근거 없음(실측만)
- 실측 영향: 엔진 플랫폼 설정 데이터상 Android는 등급 3~5, PC는 1~5에만 VV 품질 프리셋이 있다. Android 등급 3 Performance는 bloom false, target_resolution 480p, default_deferred_distance 4다. 모바일 결과에는 기기 등급과 선택한 프리셋(Performance, Quality)을 반드시 기록한다.
- OS·빌드: Windows 1.26.70.3 설치본의 data/renderer/platform_config(android, ios, pc 등). 모바일 바이너리는 없어 코드 확인 불가.
- 근거: platform_configuration.pc.json, platform_configuration.android.json, ios 설정 파일. LuminanceHistogram.material.bin에 Fallback, ThreadLimit, LimitedAt128 이름이 있어 계산 셰이더 제약 기기용 대체 경로가 있다.
- 확인한 처리 단계: 설정 데이터만 읽었다. 등급 판정과 VV 비활성화 로직은 보지 않았다.
- 다른 가설 / 반증할 실측 / 미확인 범위: 프리셋이 없는 등급의 기기에서 VV 옵션이 숨겨지는지, 고전 렌더러로 돌아가는지는 미확인. VV가 꺼지면 색 보정 JSON은 적용되지 않을 것으로 예상하지만(색 보정 유니폼이 지연 조명 계열 머티리얼에만 있음) 고전 경로의 GammaScreenColorPostProcessing 사용 조건은 확인하지 않았다.

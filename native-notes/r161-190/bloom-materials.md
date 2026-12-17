# R169-R176 네이티브 확인: 블룸, HDR, 투명 재질

모든 판정은 코드와 머티리얼에서 나온 예측이고 게임에서 확인한 동작이 아니다.

# 즉시 전달

- R171~R176 공통 (예상 변경): 판은 카메라 앞 1.3블록의 엔티티다. 1.26.71.1 설치본의 ActorForwardPBR와 ActorPrepass 머티리얼에 DitherParams, DitherParams2, DitheringEnabledToggle 유니폼이 있고, 옵션 문자열은 "Player and mob dithering: Enables an effect that fades out players and mobs near the player camera"다. 이 옵션이 켜져 있으면 판이 알파 합성이 아니라 디더 무늬로 사라질 수 있다. 접근성의 Player and mob dithering을 끄고 그 상태를 settings 열에 기록한다. 켠 상태는 별도 행으로만 남긴다.
- R171~R176 공통 (원인 분리): PC 품질 프리셋 기본값이 taau다(platform_configuration.pc.json의 Quality 프리셋은 upscaling_mode taau, Performance는 bilinear). Upscaling.material.bin에 InputTAAHistory, InputBufferMotionVectors, SubPixelJitterAndValidHistory가 있다. 움직이는 띠나 노이즈의 번짐은 TAAU 누적일 수 있으므로 Video의 Upscaling을 Bilinear와 TAAU로 나누고 Resolution(업스케일 비율)을 Native로 고정한 행을 추가한다.
- R172, R173 (미지원 근거): 엔티티 PBR 머티리얼 ActorForwardPBR의 모든 패스(ForwardPBROpaque, ForwardPBRAlphaTest, ForwardPBRTransparent, DepthOnly*)가 읽는 샘플러는 MatTexture, MatTexture1, MERSTexture, NormalTexture, BrdfLUT, CausticsTexture, ScatteringBuffer, ShadowCascades, SpecularIBLRecords, PointLightShadowTextureAtlas, PreviousFrameAverageLuminance뿐이다. 장면 색이나 장면 깊이 입력이 없어서 반투명 엔티티가 뒤 배경을 굴절하거나 흐리게 할 경로가 없다. 예상을 "노멀과 거칠기는 반사광(태양 정반사, 하늘 IBL) 위치와 퍼짐만 바꾸고 뒤 체크무늬의 교차점 변위와 경계 폭은 변하지 않음"으로 고친다.
- R175 (예상 변경): 같은 이유로 겹친 판은 공간 혼합을 만들 수 없고 투과율 곱(어두워짐과 색 섞임)만 가능하다. 레거시 entity_alphablend 정의는 Blending 상태만 더하고 DisableDepthWrite가 없어서, 앞 판이 먼저 그려지면 뒤 판이 깊이 검사로 빠질 수 있다. 2겹과 4겹의 밝기가 1겹 예상치(단일 판 투과율의 2제곱, 4제곱)와 다르고 한 장의 double/quad 판과 같으면 깊이 가림으로 분류한다. 비교용으로 RP materials/entity.material에 "vv_stack:entity_alphablend": {"+states": ["DisableDepthWrite"]}를 두고 double, quad의 client entity materials.default를 vv_stack으로 바꾼 변형을 추가할 수 있다. VV가 이 레거시 상태를 존중하는지는 코드로 확인하지 못했다.
- R169 (예상 변경): 블룸은 팩으로 바꿀 수 없다. 사용자 옵션 Bloom intensity(options.bloomStrengthSlider, 옵션 ID BLOOM_STRENGTH, 사용자 지정 BLOOM_CUSTOM_STRENGTH)와 설치 폴더 renderer/shared_config/bloom_configuration.shared.json(toggle_default true, intensity 0.02), 플랫폼 프리셋의 "bloom" 값만 있다. iOS tier 1 프리셋 두 개는 bloom false다. 슬라이더가 보이지 않는 기기와 프리셋은 hold로 둔다.
- R170 (원인 분리): .hdr은 텍스처 탐색 확장자 목록에 있고 stb_image의 HDR 디코더가 float로 읽는다. 그러나 엔티티 texture_set의 color 층이 1.0을 넘는 값을 GPU까지 유지하는지는 확인하지 못했다. high와 lamp의 중심 밝기와 블룸 반경이 같으면 "HDR 값이 8비트로 잘림"으로, 다르면 "HDR 색이 albedo로 곱해짐"으로 분류한다. 팩 파일 자체(헤더, RLE, texture_set 필드)는 고칠 필요가 없다.

## R169 블룸

- 판정: 예상 변경
- 실측 영향: 블룸 입력은 조명이 끝난 HDR 장면 색 전체이고 발광 마스크가 따로 없다. 밝기 임계 다운샘플이 평균 휘도를 기준으로 하므로 같은 발광체라도 주변 노출이 바뀌면 번짐 반경이 달라진다. 비교는 Video의 Bloom intensity 슬라이더 값만 바꾸고 자동 노출이 안정된 뒤 캡처한다.
- OS와 빌드: Windows 1.26.70.3 실행 파일, 1.26.71.1 설치본 머티리얼(Version 1.26.7101.0). 함수 대응은 아래 근거에 적었다. 읽은 머티리얼: Bloom, ColorPostProcessing, RTXPostFX.Bloom(RTX 전용).
- 근거:
  - Bloom.material.bin 패스: ThresholdedDownSample, DFDownSample, DFUpSample, BloomBlend. 샘플러: s_HDRi, s_AverageLuminance, s_BlurPyramidTexture. 유니폼: BloomParams, ViewportScale, ScreenSize. G 버퍼, MER, 발광 텍스처 샘플러는 없다.
  - ColorPostProcessing.material.bin에는 블룸 텍스처 입력이 없다. 블룸은 BloomBlend에서 HDR 색에 먼저 더해진 뒤 노출, 톤매핑, 컬러 그레이딩을 거친다고 본다(패스 이름과 입력으로 추론).
  - 블룸 설정 로더 0x1422005b0 (1.26.71.1 0x1422255d0, 4096바이트 상한까지 일치): renderer/shared_config/ 경로와 bloom_configuration.shared.json 문자열을 쓴다. 설치 파일 내용은 toggle_default true, intensity 0.02.
  - 옵션 문자열: options.bloomStrengthSlider ("Bloom intensity", "Control how vividly lights glow"), options.userCustomBloom, #bloom_strength_enabled, 옵션 ID BLOOM_STRENGTH, BLOOM_CUSTOM_STRENGTH. options.bloomStrengthSlider는 0x1437b39a0 안에서 참조된다.
  - 팩 lighting 스키마의 Emissive 객체 0x147503040 (1.26.71.1 0x147528270, 458/458바이트)는 desaturation만 가진다. 블룸 관련 팩 필드 문자열은 찾지 못했다. BLOOM_THRESHOLD, BLOOM_MAGNITUDE, BLOOM_BLUR_SIZE는 TONEMAP_TECHNIQUE, SHOULDER_STRENGTH와 같은 묶음의 RTX 후처리 키다.
  - platform_config/*/platform_configuration.*.json의 lods.bloom: PC 전 프리셋 true, iOS 첫 두 프리셋 false.
- 확인한 처리 단계: HDR 장면 색을 평균 휘도 기준 임계로 줄여 피라미드로 내리고 올린 뒤 원래 HDR 색에 섞는다. 그 뒤 ColorPostProcessing이 노출과 톤매핑, 그레이딩을 한다. 블룸 세기는 사용자 옵션과 설치본 설정에서 온다.
- 다른 가설: 슬라이더 0이 블룸 패스를 끄는지, 세기만 0으로 하는지는 모른다.
- 반증할 실측: 슬라이더를 바꿔도 광원 바깥 명도 곡선이 같으면 이 기기 프리셋에서 블룸이 꺼져 있다는 뜻이다(iOS tier 1 가능).
- 미확인 범위: BloomParams 각 성분의 뜻, 임계값 수치, 슬라이더 값과 intensity의 관계. 셰이더 본문은 읽지 않았다.

## R170 HDR 발광

- 판정: 원인 분리 근거
- 실측 영향: 블룸은 MER 발광 채널을 직접 읽지 않는다. 발광 텍셀이 HDR 장면 색을 임계보다 밝게 만들 때만 번진다. high(.hdr, 선형 4.0)와 lamp(PNG 255)가 같은 MER(G 255)를 쓰므로 둘의 차이는 color 층이 HDR 값을 유지하는지에만 달려 있다.
- OS와 빌드: Windows 1.26.70.3과 1.26.71.1 (아래 함수 모두 대응 확인). 머티리얼: Bloom, ActorPrepass, ActorForwardPBR, DeferredShadingBase.
- 근거:
  - 확장자 목록 함수 0x140fe9ca0 (1.26.71.1 0x14100ec10, 1512/1512바이트): 목록 0은 .tga .png .jpg .jpeg .hdr .ktx, 목록 1은 빈 확장자 다음에 같은 여섯 개다.
  - texture_set 층 이미지 로더 0x14702d880 (1.26.71.1 0x147052be0, 2128/2128): 목록 1로 파일을 찾는다. 실패 메시지 "Specified image could not be found", "Failed to parse the image after loading".
  - mce::ImageUtils::loadImageFromMemory 0x140b99790 (1.26.71.1 0x140bbe6d0, 2939/2939): stb의 HDR 판별 결과가 참이면 float 로더 0x140ff2a80 (1.26.71.1 0x1410179f0, 앞 437/1273바이트 일치, 유일 후보)로, 아니면 8비트 로더로 간다.
  - stb HDR 디코더 0x141002700 (1.26.71.1 0x141027670, 앞 223/3110바이트 일치, 유일 후보): "#?RADIANCE" 또는 "#?RGBE" 헤더, FORMAT=32-bit_rle_rgbe, "-Y n +X n" 해상도, 폭 8 이상 32767 이하일 때 RLE 스캔라인을 받는다. art.mjs의 hdr()은 이 조건을 모두 만족하고 중심 값은 128x2^(131-136)=4.0이다.
  - ActorPrepass 패스 GeometryPrepass, GeometryPrepassAlphaTest와 ActorForwardPBR 패스 ForwardPBRTransparent 등 모두 MERSTexture, NormalTexture를 샘플한다. DeferredShadingBase 입력은 ColorMetalnessSubsurface, EmissiveAmbientLinearRoughness, Normal, SceneDepth다. 유니폼 EmissiveMultiplierAndDesaturationAndCloudPCFAndContribution이 있다.
- 확인한 처리 단계: lamp와 high는 entity_alphatest(폭 4)라 알파 테스트 계열이다. 패스 이름으로 보면 GeometryPrepassAlphaTest에서 MER 발광이 G 버퍼 EmissiveAmbientLinearRoughness에 쓰이고, DeferredShadingBase에서 HDR 장면 색이 된다. 그 HDR 색을 Bloom이 읽는다. 엔티티 MER는 지연(prepass) 경로와 전방(ForwardPBRTransparent) 경로 모두 지원된다. 레거시 머티리얼 이름에서 RenderDragon 패스로 가는 매핑 코드는 찾지 못했고 Blending, ALPHA_TEST 상태와 패스 이름의 대응으로 추론했다.
- 다른 가설: texture_set color 층이 액터용 텍스처로 만들어질 때 8비트로 변환되면 high와 lamp가 같아진다. 반대로 float이 유지되고 발광 항이 albedo를 곱하면 high가 약 4배 밝고 블룸 반경이 커진다.
- 반증할 실측: 블룸 슬라이더 최소와 기본에서 high와 lamp 중심 밝기, 반경을 비교한다. 블룸 최소에서도 high가 더 밝으면 HDR 값이 셰이딩까지 유지된다는 뜻이다.
- 미확인 범위: 액터 texture_set 생성 시 HDR 이미지 형식 처리, 발광 항이 albedo를 곱하는지, EmissiveMultiplier 기본값.

## R171 전면 모델

- 판정: 원인 분리 근거
- 실측 영향: 판은 반투명 PBR 표면으로 그려지고 태양광, 하늘 IBL, 안개와 체적 산란(ScatteringBuffer)이 함께 적용되므로 균일한 감광이 아니다. 카메라 근처 엔티티 디더링이 켜져 있으면 판이 점무늬로 사라진다. 디더링 끔을 먼저 고정한다.
- OS와 빌드: 1.26.71.1 설치본 머티리얼 ActorForwardPBR, ActorPrepass, Actor. 옵션 문자열은 1.26.70.3 실행 파일과 1.26.71.1 설치본 en_US.lang.
- 근거:
  - ActorForwardPBR와 ActorPrepass 유니폼: DitherParams, DitherParams2, DitheringEnabledToggle. 레거시 Actor 머티리얼에도 DitheringEnabledToggle이 있다.
  - 옵션: accessibility.enable_dithering_mobs, options.enableDitheringMobs ("Player and mob dithering", "Enables an effect that fades out players and mobs near the player camera"), 옵션 ID ENABLE_DITHERING_MOBS.
  - DitherParams 유니폼 등록 0x144ab7760 (대응 미확인). 거리 임계값은 찾지 못했다.
  - 판 엔티티 glass, double, quad, flat, slope, smooth, rough, grain, cells는 pack.mjs에서 폭 8이라 entity_alphablend다. 이 머티리얼은 컬링이 켜져 있어 카메라 쪽 north 면만 보인다.
- 확인한 처리 단계: 반투명 엔티티는 ForwardPBRTransparent 계열로 그려지고(추론), 조명, 그림자, 안개, 체적 산란이 판 색에 더해진다. 디더링 유니폼이 같은 머티리얼에 있다.
- 다른 가설: 자유 카메라 위치가 디더링 거리 계산에 쓰이지 않을 수 있다.
- 반증할 실측: 디더링 켬과 끔에서 판 영역을 확대 캡처해 점무늬 유무를 본다. FOV별로 판 테두리 누락이 생기면 근평면 잘림이 아니라 판 크기(8x5블록) 한계인지 표적 폭으로 확인한다.
- 미확인 범위: 디더링 거리, 근평면 거리, 자유 카메라에서의 디더링 적용 여부.

## R172 노멀 맵

- 판정: 미지원 근거 (배경 굴절), 반사광 변화는 실측 대상
- 실측 영향: slope 노멀은 정반사 하이라이트와 확산광 위치만 옮긴다. 뒤 체크무늬의 교차점 변위는 0으로 예상한다. 이동 띠가 판 뒤에서 어긋나 보이면 굴절이 아니라 TAAU나 디더링부터 의심한다.
- OS와 빌드: 1.26.71.1 설치본 머티리얼 ActorForwardPBR, ActorPrepass, ParticleForwardPBR, RenderChunkForwardPBR, ItemInHandForwardPBR, ScreenSpaceReflections. texture_set 파서는 1.26.70.3 0x14702b050, 1.26.71.1 0x1470503b0 (4096바이트 상한까지 일치).
- 근거:
  - ActorForwardPBR 샘플러 목록(즉시 전달 참고)에 장면 색, 장면 깊이, 이전 프레임 색이 없다. 다른 ForwardPBR 머티리얼도 같다.
  - 장면 색을 읽는 머티리얼은 ScreenSpaceReflections(GbufferDepth, GbufferNormal, GbufferRoughness, HiZBuffer, RasterColor, PreviousReflectionBuffer)처럼 지연 G 버퍼를 쓰는 후처리뿐이다. 반투명 엔티티는 G 버퍼에 쓰이지 않는다(ActorPrepass는 불투명과 알파 테스트 패스만 가진다).
  - texture_set 파서가 받는 층: color, normal, heightmap, metalness_emissive_roughness, metalness_emissive_roughness_subsurface, metalness, emissive, roughness. heightmap과 normal 동시 사용, MER와 MERS 동시 사용은 오류다. art.mjs의 flat, slope, smooth, rough는 color, MER, normal만 쓰므로 거부될 필드가 없다.
- 확인한 처리 단계: 노멀 텍스처는 같은 패스에서 조명 계산의 법선만 바꾼다. 화면 공간 오프셋으로 배경을 읽는 단계가 없다. RTX의 RefractionRayGenInline은 VV 경로가 아니다.
- 다른 가설: 없음. 셰이더 본문은 읽지 않았지만 입력에 배경이 없으므로 배경 변위를 만들 수 없다.
- 반증할 실측: TAAU 끔, 디더링 끔에서 flat과 slope의 뒤 체크무늬 교차점 좌표를 비교한다. 차이가 1픽셀 이상이면 이 판정을 다시 연다.
- 미확인 범위: 정반사가 실제로 보일 만큼 강한지(태양 방향과 시점에 따라 하이라이트가 화면 밖일 수 있음).

## R173 거칠기

- 판정: 미지원 근거 (투과 배경 블러), 반사 퍼짐은 실측 대상
- 실측 영향: 거칠기 최소, 중간, 최대는 하늘 IBL과 태양 반사의 퍼짐만 바꾼다. 투과 배경의 경계 폭은 세 조건에서 같아야 한다.
- OS와 빌드: R172와 같다.
- 근거: ActorForwardPBR 샘플러에 SpecularIBLRecords와 BrdfLUT가 있고 배경 입력은 없다. 레거시 IBL 유니폼 IBLParameters, ConvolutionType, LastSpecularIBLIdx가 있다.
- 확인한 처리 단계: MER의 B 채널이 거칠기로 BRDF와 IBL 밉 선택에 쓰인다고 본다(입력 이름에서 추론). 투과는 하드웨어 알파 블렌드뿐이라 거칠기와 무관하다.
- 다른 가설: 거칠기가 프레넬과 정반사 에너지를 바꿔 판 전체 밝기가 달라질 수 있다. 이것은 블러가 아니라 밝기 변화로 기록한다.
- 반증할 실측: 투과 배경 경계 폭 중앙값이 세 조건에서 0.5픽셀 이상 다르면 다시 연다.
- 미확인 범위: 셰이더 안의 정확한 BRDF.

## R174 거리 안개

- 판정: 원인 분리 근거
- 실측 영향: VV에서도 거리 안개 값은 셰이더로 들어간다. 다만 안개 색은 팩의 fog_color가 아니라 하늘 색을 따를 수 있다는 커뮤니티 보고가 있어 대비 감소량만 비교하고 색은 따로 기록한다. VV에는 피사계 심도 경로가 없으므로 경계 폭 변화가 보이면 업스케일링이나 체적 안개 해상도를 먼저 의심한다.
- OS와 빌드: fog 로더 1.26.70.3 0x146283a90 (1.26.71.1 0x1462a8f40), fog 스키마 0x1462747a0 (1.26.71.1 0x146299c50), 둘 다 4096바이트 상한까지 일치. 머티리얼 DeferredShadingBase, ActorForwardPBR, VolumeScattering, ActorPrepass.
- 근거:
  - fog 스키마 필드: distance 아래 air, weather, water, lava, lava_resistance, powder_snow, 각 항목에 fog_start, fog_end, fog_color, render_distance_type(fixed, render), water의 transition_fog(init_fog, min_percent, mid_seconds, mid_percent, max_seconds). volumetric 아래 density(max_density, uniform, zero_density_height, max_density_height), media_coefficients(absorption, scattering, cloud), henyey_greenstein_g. 로더는 minecraft:fog_settings, description.identifier, format_version을 읽는다.
  - DeferredShadingBase와 ActorForwardPBR 유니폼: FogColor, FogAndDistanceControl, FogSkyBlend, UndergroundFogColor, RenderChunkFogAlpha, SkyZenithColor, SkyHorizonColor, AtmosphericScattering. ActorForwardPBR는 ScatteringBuffer도 샘플한다. VolumeScattering 머티리얼은 ScatteringBufferIn, ScatteringBufferOut을 쓴다.
  - 피사계 심도 문자열 DEPTH_OF_FIELD_* 와 DepthOfField*는 RTX 후처리 키 묶음에만 있고 VV 머티리얼 이름에는 없다.
- 확인한 처리 단계: pack.mjs의 fogs/short.json(format 1.16.100, distance.air만, fixed 4~18)은 스키마에 맞아 거부될 필드가 없다. runtime.js의 /fog push vv:short vv_lab은 거리 안개만 바꾸고 volumetric 값은 하위 스택(바이옴 기본)에 남는다고 본다(스택 병합 규칙은 공식 문서 기준, 코드 미확인). 표적은 entity_alphatest라 지연 경로에서 안개가 적용된다.
- 다른 가설: VV가 FogColor를 하늘 색으로 채우면 #AAAAAA 대신 하늘색 안개가 된다(커뮤니티 보고, 코드 미확인). 18블록 표적은 fog_end와 같아서 완전히 덮일 수 있다.
- 반증할 실측: 기본과 short에서 6, 12, 18블록 표적의 흑백 대비를 기록하고, 안개 영역 RGB를 하늘 RGB와 #AAAAAA에 각각 비교한다.
- 미확인 범위: FogColor 값의 출처, fixed 거리의 VV 내부 단위 변환, /fog 스택 병합 코드.

## R175 젖빛 유리

- 판정: 예상 변경
- 실측 영향: 겹친 판은 투과율 곱과 판 자체 조명만 더한다. 공간 혼합(경계 폭 증가)은 생길 경로가 없다. 2, 4겹이 1겹과 같은 밝기면 깊이 가림을 의심한다.
- OS와 빌드: 1.26.71.1 설치본 ActorForwardPBR, 레거시 resource_packs/vanilla/materials/entity.material.
- 근거:
  - ActorForwardPBR ForwardPBRTransparent 패스 입력에 배경이 없다(R172 근거와 같음).
  - 레거시 entity.material의 entity_alphablend:entity는 +states Blending만 가진다. DisableDepthWrite와 DisableCulling이 없다.
  - 투과율 설계: glass 알파 90(0.353), double 50 두 장(0.196), quad 26 네 장(0.102). 투과율은 각각 0.647, 0.646, 0.650으로 같다.
- 확인한 처리 단계: 각 판은 독립 엔티티로 알파 블렌드된다. 그리는 순서가 앞에서 뒤이고 깊이 쓰기가 켜져 있으면 뒤 판이 빠진다. VV 패스의 깊이 상태와 반투명 액터 정렬 순서는 바이너리 머티리얼에서 읽지 못했다.
- 다른 가설: 엔진이 반투명 액터를 뒤에서 앞으로 정렬하면 세 조건의 평균 밝기가 같아야 한다. 판마다 조명과 반사광이 더해지므로 겹이 많을수록 약간 밝아질 수 있다.
- 반증할 실측: 세 조건의 평탄부 RGB와 경계 폭, 프레임 시간을 기록한다. 경계 폭이 겹 수에 따라 커지면 다시 연다.
- 미확인 범위: VV에서 레거시 머티리얼 상태(+states)의 적용 여부, 반투명 액터 정렬.

## R176 노이즈

- 판정: 원인 분리 근거
- 실측 영향: 특별한 노이즈 처리는 없다. 이동 노이즈의 프레임 간 변동이 줄거나 꼬리가 남으면 TAAU 시간 누적 때문일 수 있다. Upscaling을 Bilinear와 TAAU로 나눠 같은 영상을 찍는다.
- OS와 빌드: 1.26.71.1 설치본 Upscaling, FSR1, LocalExposure, ScreenSpaceReflections, ActorForwardPBR, ActorPrepass, platform_config. 옵션 문자열은 en_US.lang과 1.26.70.3 실행 파일.
- 근거:
  - Upscaling.material.bin 패스 Upscaling, Fallback. 입력 InputTAAHistory, InputBufferMotionVectors, InputFinalColor, 유니폼 TAAUpscalingParameters, SubPixelJitterAndValidHistory, PreviousViewProjectionMatrixUniform.
  - 장면 머티리얼에 SubPixelOffset 유니폼(지터)이 있다. ActorForwardPBR와 ActorPrepass 정점 출력에 prevWorldPos가 있다.
  - 옵션: options.upscalingModeOptions.taau ("Use multiple frames to create a crisper upscaled frame"), options.upscalingModeOptions.bilinear, options.upscalingPercentage(Native, Automatic), 옵션 ID DEFERRED_UPSCALING_MODE, DEFERRED_UPSCALING_PERCENTAGE.
  - platform_configuration.pc.json: Performance 프리셋 bilinear, Quality 프리셋 taau. FSR1 머티리얼(FSR1Compute, FSR1Frag)도 있으나 선택 옵션 문자열은 찾지 못했다.
  - 다른 시간 누적: ScreenSpaceReflections의 SSRTemporalAccumulationParams와 PreviousReflectionBuffer(반사에만), LocalExposure와 Bloom의 PreviousFrameAverageLuminance(노출 적응, 공간 혼합 아님).
- 확인한 처리 단계: TAAU는 이전 프레임 이력과 움직임 벡터로 현재 색을 누적한다. 반투명 판이 움직임 벡터를 쓰는지는 모른다. 쓰지 않으면 움직이는 grain 판에 잔상이 생길 수 있다.
- 다른 가설: 업스케일 비율이 Native 아래면 bilinear만으로도 노이즈 대비가 줄어든다.
- 반증할 실측: Bilinear와 Native에서 이동 노이즈의 프레임 간 분산이 정지 노이즈와 같으면 시간 블러가 없다는 뜻이다.
- 미확인 범위: Native 100%에서도 TAA가 도는지, 반투명 패스의 움직임 벡터 기록.

## 팩 점검 (art.mjs, pack.mjs)

- 판정: 수정 필수 항목 없음. 위 R175의 DisableDepthWrite 변형은 선택 사항이다.
- manifest: RP에 최상위 capabilities ['pbr'], format_version 2, min_engine_version [1,26,70]. 문서 요구와 맞는다.
- texture_set: format_version 1.16.100, 키 color, metalness_emissive_roughness, normal. 파서 0x14702b050가 거부하는 조합(heightmap과 normal 동시, MER와 MERS 동시, MER와 단일 metalness/emissive/roughness 동시, color 없음)에 해당하지 않는다. 형식 버전별 키 제한은 읽지 않았다.
- MER 값: R 금속성 0, G 발광(lamp 중심과 high 중심 255, 나머지 0), B 거칠기(smooth 0, flat과 slope 128, rough 255). 의도와 맞다.
- high.hdr: 헤더와 RLE 스캔라인이 stb 디코더 조건에 맞고 탐색 확장자 목록에 .hdr이 있다. 같은 이름의 png가 없으므로 .hdr이 선택된다.
- 엔티티 머티리얼: 폭 8 판은 entity_alphablend(컬링 켜짐, 카메라 쪽 면만 보임), 나머지는 entity_alphatest(컬링 꺼짐).
- fog: format 1.16.100 distance.air만 정의, 스키마에 맞다.

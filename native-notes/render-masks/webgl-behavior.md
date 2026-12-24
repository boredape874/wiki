# Model Lab WebGL 렌더러용 동작 명세

근거와 판정은 [findings.md](./findings.md)에 있다. 이 문서는 뷰어가 Windows 1.26.71.1 일반 그래픽과 같은 그림을 내려면 지켜야 할 동작만 적는다. "추론"과 "모름"으로 적은 항목은 게임과 다를 수 있다.

## 버퍼

1. 깊이 24비트, 스텐실 8비트 버퍼 하나를 지형, 엔티티, 파티클이 함께 쓴다.
2. 프레임마다 색, 깊이, 스텐실(0)을 한 번 비운다. 엔티티나 렌더 컨트롤러 사이에서는 비우지 않는다.

## 그리기 순서

1. 불투명, 알파 테스트 지형
2. `Blending` 없는 파티클(`particles_alpha`, `opaque`, `effects`, `random_test`, `base`)
3. 액터 opaque
4. 액터 alphatest와 emissive
5. 그림자 볼륨과 오버레이
6. 블렌드 액터와 블렌드 파티클(`blend`, `add`). 둘 사이의 순서는 모름
7. 반투명 지형. 블렌드 액터보다 나중이고, 블렌드 파티클과의 순서는 모름

버킷은 `TINTED_ALPHA_TEST`이거나 `Blending` 없는 `ALPHA_TEST`면 4, 아니고 `Blending`이면 6, 나머지는 3이다. `DisableColorWrite`는 버킷을 바꾸지 않는다.

3과 4의 안쪽 정렬 키는 엔티티의 렌더 컨트롤러 순번 하나다. 모든 엔티티의 0번 레이어를 먼저, 그다음 모든 엔티티의 1번 레이어를 그린다. 같은 순번의 엔티티 사이 순서는 정하지 말고, 그 순서에 결과가 달라지는 장면에는 경고를 낸다. 6에서는 엔티티 하나의 레이어를 모두 그린 뒤 다음 엔티티로 간다.

## 머티리얼 상태

| 속성 | 뷰어 동작 |
|---|---|
| `DisableColorWrite` | `colorMask(false, false, false, false)`. 깊이와 스텐실은 계속 쓴다 |
| `DisableDepthWrite` | `depthMask(false)` |
| `DisableDepthTest` | 깊이 검사 `ALWAYS`, 깊이 쓰기도 끔 |
| `depthFunc` | 이름 그대로. 기본값 `LESS` |
| `depthBias`, `slopeScaledDepthBias` | 무시 |
| `EnableStencilTest` | 없으면 스텐실을 읽지도 쓰지도 않는다 |
| `StencilWrite` | 무시 |
| `stencilRef` | 하위 8비트, 앞뒤 공용, 기본값 0 |
| `stencilReadMask` | 하위 8비트 |
| `stencilWriteMask` | 무시하고 항상 `stencilMask(0xFF)` |
| op | `Keep`, `Replace`만 받는다 |
| `backFace` | 카메라를 향한 면. WebGL에서 앞면이 카메라를 향한 면이면 `stencilFuncSeparate(gl.FRONT, ...)`에 넣는다 |
| `frontFace` | 카메라를 등진 면. `gl.BACK`에 넣는다 |
| `alphaSrc`, `alphaDst` | 무시 |
| 블렌드 쌍 | findings.md의 8쌍만. 다른 쌍은 블렌드 끔 |

기본 컬링은 카메라를 향한 면만 그리고, `InvertCulling`은 등진 면만, `DisableCulling`은 둘 다 그린다.

## 알파 버리기

- 알파 테스트는 보통 0.5 미만을 버린다. `USE_EMISSIVE`나 색 변경 계열은 0에 가까울 때만 버린다(공개 셰이더 소스의 값 1e-5, 직접 읽지 않음). 마스크 텍스처는 버릴 곳을 알파 0, 남길 곳을 1로 만든다.
- opaque는 버리지 않는다.

## 그림자

바닐라 그림자를 그릴 때는 볼륨이 깊이를 통과한 픽셀의 스텐실 바이트 전체를 1 또는 0으로 바꾸고, 값이 정확히 1인 픽셀을 어둡게 한다. 사용자 머티리얼이 1을 남기면 그 영역도 어두워져야 한다.

## 뷰어 검사 장면

| 장면 | 기대 결과 |
|---|---|
| 레이어 A0, A1과 B0, B1을 겹치고 `depthFunc: Always` | 1번 레이어가 항상 0번 위 |
| 비트 2를 쓰고 `stencilRef` 128, 쓰기 마스크 128로 덮은 뒤 비트 2를 읽기 | 읽히지 않음 |
| 닫힌 상자, 기본 컬링, `backFace`만 `Replace` | 스텐실이 써짐 |
| 색을 끈 깊이 상자 뒤의 `particles_alpha`와 `particles_blend` | 앞의 것만 보임 |
| `addons/entity-clip-plane`의 `clip:creature` | 고리 아래가 어느 카메라에서도 안 보임 |

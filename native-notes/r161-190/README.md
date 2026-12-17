# R161-R190 Vibrant Visuals 실측 키트의 네이티브 판독

브랜치 `research/ui-runtime-trials`의 `trials/r161-190` 키트(README의 "네이티브 확인 순서")에 대한 정적 판독이다. 근거는 Windows 1.26.70.3 디컴파일, 1.26.71.1 설치본의 `renderer/materials/*.material.bin` 문자열(패스, 유니폼, 샘플러 이름), 바닐라 UI와 엔진 설정 JSON, `@minecraft/server-graphics` 공개 타이핑이다. 근거 함수는 rel32와 RIP 변위를 가린 바이트 패턴으로 1.26.71.1에서 대응 주소를 찾았다. 모바일 바이너리는 보지 않았다. 판정은 게임에서 확인하기 전의 예측이며 사이트 문서에 규칙으로 옮기지 않는다. 실측 대조는 각 문서의 "실측 후속" 단락에, PC 실측 결과는 [runtime-trials-1-26-71](../runtime-trials-1-26-71/r161-190-results.md)에 있다.

판정 값은 [R101-R160 판독](../r101-160/README.md)의 네 가지에 `미지원 근거`(대상 빌드의 머티리얼 선언과 로더에 경로가 보이지 않음)를 더한 다섯 가지다.

| 파일 | 질문 순서 | 사례 |
| --- | --- | --- |
| [frame-access-upscaling.md](./frame-access-upscaling.md) | 1, 4 | R181-R184 |
| [composition-and-effects.md](./composition-and-effects.md) | 2 | R177-R180, R185-R187 |
| [color-grading.md](./color-grading.md) | 3, 5 | R161-R168, R188-R190 |
| [bloom-materials.md](./bloom-materials.md) | 4 | R169-R176 |
| [screen-effects-native.md](./screen-effects-native.md) | 화면 효과 목록 | 멀미, 포탈, 상태 효과, 오버레이, 카메라, 안개의 구현과 켜는 코드 |
| [screen-effects-public.md](./screen-effects-public.md) | 화면 효과 목록 | 같은 효과를 켜는 공개 명령, Script API, 팩 경로와 출처 |

## 실측 계획에 영향을 주는 판독

| 사례 | 판독 | 실측 쪽 조치 |
| --- | --- | --- |
| R164 | shadowsMax와 highlightsMin 기본값이 둘 다 1.0이라 split에서 중간톤 구간이 사라진다 | 프로필에 `shadowsMax`, `highlightsMin`을 명시한다 |
| R181B, R184C | 팩이 고를 수 있는 머티리얼에 장면 색 샘플러가 없고 JSON UI 텍스처 위치도 파일 종류뿐이다 | hold 대신 미지원 근거로 기록한다 |
| R182 | SSR은 장면 색 복사본을 화면 공간에서 샘플하고 low 품질에서는 꺼진다 | 반사 품질을 Medium 이상으로 고정한다 |
| R172, R173, R175 | 반투명 액터 패스에 장면 색과 깊이 입력이 없다 | 반사광만 변하고 배경은 그대로라는 예상으로 바꾼다 |
| R171-R176 | 카메라 근처 액터 디더링과 TAAU 누적이 결과를 바꿀 수 있다 | 디더링을 끄고 Resolution 100으로 고정한다. 100에서는 업스케일러가 빠지므로 TAAU와 Bilinear 구분은 100 미만에서만 필요하다 |
| R169 | 블룸 입력은 HDR 장면 전체이고 팩 경로가 없다 | 기기 블룸 슬라이더로만 비교한다 |
| R185 | 색 보정은 ColorPostProcessing에만 있고 UI는 ColorCorrectedUI에 따로 그려 합친다 | HUD 채도 유지 예상 |
| R186 | 바닐라 server_form에는 전체 화면 암막이 없다 | 카드의 기본 암막 전제를 고친다 |
| R177-R179 | 호박, 망원경, 가루눈, 멀미는 자기 텍스처만 그리는 오버레이이고 포탈은 카메라 행렬 변환이다 | 화면 재샘플 후보에서 뺀다 |
| R188, R189 | `@minecraft/server-graphics` 1.0.0에 바이옴별, 플레이어별 색 보정 값 덮어쓰기가 있다 | 스크립트로 런타임 전환 실측이 가능하다 |

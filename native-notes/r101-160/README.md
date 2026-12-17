# R101-R160 실측 키트의 네이티브 판독

브랜치 `research/ui-runtime-trials`의 `trials/r101-160` 키트가 던진 네이티브 질문(`NATIVE.md`)에 대한 정적 판독이다. 모든 판정은 Windows 1.26.70.3 디컴파일에서 나온 예측이고 게임에서 확인한 동작이 아니다. 근거 함수는 rel32와 RIP 변위를 가린 바이트 패턴으로 Windows 1.26.71.1에서 대응 주소를 찾았다. 모바일 1.26.71.1 바이너리는 보지 않았으므로 터치 전용 경로는 Windows 코드 기준이다. 실측으로 확인되기 전에는 사이트 문서에 규칙으로 옮기지 않는다. 실측 대조는 각 문서의 "실측 후속" 단락에, PC 실측 결과는 [runtime-trials-1-26-71](../runtime-trials-1-26-71/r101-160-results.md)에 있다.

판정 값은 네 가지다. `팩 수정 필요`는 현재 팩으로는 목표 동작을 시험할 수 없다는 뜻이다. `예상 변경`은 카드의 예상과 다른 결과를 코드가 가리킨다는 뜻이다. `원인 분리 근거`는 화면만으로 가를 수 없는 원인을 코드가 나눠 준다는 뜻이다. `근거 없음(실측만)`은 코드로 정하지 못했다는 뜻이다.

| 파일 | 분기 | 사례 |
| --- | --- | --- |
| [input-hud-slots.md](./input-hud-slots.md) | I, S | R139-R150, R153, R154 |
| [touch-stack-forms.md](./touch-stack-forms.md) | T, F | R131-R138, R151, R152, R155-R160 |
| [anim-render-expressions.md](./anim-render-expressions.md) | A, R, H | R101, R102, R107, R110-R116, R118-R120 |
| [forms-maps-actors.md](./forms-maps-actors.md) | F, M, G, D, H | R103-R106, R108, R109, R117, R121-R130 |

## 팩 수정이 필요한 사례

| 사례 | 원인 | 수정 |
| --- | --- | --- |
| R101 | A 막대는 1 GUI 단위 미만으로 움직이고 B는 칸 경계에서만 바뀐다 | `fill`의 `#clip_ratio`를 120칸 단위로 맞추거나 차이를 예상에 넣는다 |
| R104B | 한 컨트롤에서는 조건을 통과한 첫 매핑 하나만 발동한다(NB-805) | row_toggle 매핑을 `button.submit_custom_form` 하나로 줄인다 |
| R107 | guard_latch `#visible` 식에서 NB-722 규칙으로 `V2:` 검사가 버려진다 | `#fresh`, `#step`을 별도 바인딩으로 나눈다 |
| R118 | track1 `#visible` 식이 자기 bag에 없는 `#quantity`를 읽어 늘 참이 된다 | 원천 바인딩을 함께 넣는다 |
| R131 계열 | Windows 마우스는 hover만, 모바일 HUD 버튼은 터치되지 않은 기존 실측(kn-7, INP-16) | hover 상태에 별도 색을 줘 입력 없음과 hover만을 가른다 |
| R133 | 바닐라 hud_screen은 맨 위가 아닐 때 그려지지 않고 나가기 페이드로 alpha 0이 된다(NB-960, NB-672) | `render_only_when_topmost: false`, `$screen_animations: []`를 더하고 일시 정지 화면으로 한정한다 |
| R140B | hotbar_select 처리기는 버튼 property bag의 `#collection_index` 정수를 읽는다 | 140B 버튼에 `property_bag`의 정수 `#collection_index`를 넣는다 |
| R145B | 첫 매핑에 `scope: "global"`이 없으면 대상 ID가 화면 입력으로 다시 들어가지 않는다(NB-920) | 첫 매핑에 scope를 더한다 |
| R152B/C | 폼 화면의 `is_showing_menu: false` 때문에 busy 판정(NB-674)이 일어나지 않는다 | 기본 overlay 팩으로 돌리고 쌓임은 별도 조건으로 둔다 |

## 예상이 바뀌는 사례

R102, R116(애니메이션은 다시 보여도 재시작하지 않는다), R106(GPU 업로드는 월드에서 그 지도를 그릴 때만), R125(HUD 제목 글은 시간으로 지워지지 않는다), R130(BDS는 값 비교 없이 변경 비트를 켠다), R136, R137, R155(UI 매핑에 반복과 넘겨받기가 없다), R141-R144(jump, sneak, sprint 처리기 없음, forward와 use 문자열 없음), R151(absorbs_input은 블록 조작에서만 읽힌다), R156, R157(한 포인터는 한 축, scroll_view는 한 축). 세부와 반증할 실측은 각 파일에 있다.

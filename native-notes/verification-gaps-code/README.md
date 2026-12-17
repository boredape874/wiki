# main 4d188a18 검증 공백: 코드 쪽 판독

main 4d188a18 기준 검증 공백 조사에서 코드 근거나 원자료 대조가 비어 있던 항목을 다시 읽은 결과다. 코드 판독은 Windows 1.26.70.3 디컴파일이고, 결론에 쓴 함수는 rel32와 RIP 변위를 가린 바이트 패턴으로 Windows 1.26.71.1에서 찾았다. 코드에서 읽은 동작은 예측이며 게임에서 확인한 동작이 아니다. 게임은 실행하지 않았다.

| 파일 | 항목 |
| --- | --- |
| [expressions.md](./expressions.md) | EXP-60, EXP-63, EXP-64, DBG-22 |
| [screens-and-sources.md](./screens-and-sources.md) | HOST-46, ALT-15, HOST-54, LAY-70 |
| [raw-data-and-two-client-designs.md](./raw-data-and-two-client-designs.md) | BND-03, ANI-07, DBG-13, MOD-20, R108, R121, R122, R123 |
| [../r161-190/bloom-materials.md](../r161-190/bloom-materials.md) 끝 절 | R172, R173 액터 PBR 결합 조건 |

## 판정 요약

| 항목 | 판정 | 요점 |
| --- | --- | --- |
| EXP-60 | 코드 근거 확보 | bool과 정수의 곱은 bool을 0과 1로 바꾼 곱이고, `'%.0s'`는 빈 문자열이 된다. `'#calc' + true`는 `#calctrue`가 된다. `('#calc' + (#a * 1))`은 `#a`만 구독하므로 `#calc1`만 바뀌면 다시 계산되지 않는다고 예측한다. |
| EXP-60 실측 후속 | 코드 근거 확보 | 1.26.71.1 실측에서 `('#calc' + (#a * 1))`은 `#a`가 바뀔 때만 다시 계산되고 한 단계 늦은 `#calc1`을 읽었다. `#` 항이 없는 상수 view 바인딩은 소스 이름 목록이 비어 `Must define a source property name in the binding!`을 내고 한 번도 계산되지 않는다. `#hud_actionbar_text_string`은 실행 파일에 없는 이름이다. |
| Motion Lab 라디오 토글 | 부분 근거 | 토글 초기화와 표시 갱신은 돈다(실측: Charge만 켜짐, Lab 목록은 처음부터 맞음). 바인딩 적용이 `#collection_length`와 `#maximum_grid_items`만 대상 컨트롤 플래그 비트 하나가 꺼져 있으면 0으로 두므로, view 바인딩의 처음 값이 사라지고 첫 클릭에야 팩토리가 만든다. `#visible`은 이 조건이 없다. 비트를 켜는 시점은 찾지 못했다. 노란 잔상 약 0.55초는 팩 애니메이션 설계대로다. |
| Slot Dock 라디오 토글 | 부분 근거 | 첫 인벤토리에서 A와 B가 모두 꺼진 모양은 켜짐을 `toggle_default_state`로 되돌리는 토글 리셋과 맞는다. 실측에서 계기는 인벤토리 화면 종류였고, 기본 라디오에 `toggle_default_state: true`를 두면 A가 켜졌다. 리셋은 컨트롤 트리 전체를 도는 순회에서 오며 `toggle_name`을 보지 않는다. 순회를 부르는 곳 가운데 화면 불러오기 단계가 유력하지만 인벤토리에서만 도는 이유는 확인하지 못했다. |
| EXP-63 | 코드 근거 확보 | 반복은 프레임마다가 아니라 구독 콜백의 재귀로 돌고 값이 같아지면 멈춘다. 전체 횟수 상한은 없고 깊이 19 제한이 가지마다 걸린다. |
| EXP-64 | 코드 근거 확보 | `binding loop detected`는 속성 쓰기 함수가 깊이 19 이상에서 남기고 그 가지만 멈춘다. `1a`는 정수 1로 다시 읽혀 비교가 참이 되지 않는다. |
| DBG-22 | 원자료 대조 일치 | 테스터의 경고 다섯 가지는 클라이언트 NB와 맞는다. `'%.Ns'`는 클라이언트도 UTF-8 경계를 보지 않는다. 빈 문자열로 나누기는 테스터가 1을 내지만 클라이언트는 멈춤이 예상된다. |
| HOST-46 | 원자료 대조 일치 | 실측 기록은 MS 6장(Windows 1.26.52, 2026-10-23)이다. 규칙 출처에 더했다. |
| ALT-15 | 원자료 대조 일치 | 실측 기록은 OL 6장 사망 화면 버튼(Windows 1.26.52, 2026-10-23)이다. 규칙 출처에 더했다. |
| HOST-54 `cache_screen` | 코드 근거 확보 | 화면을 뺄 때 화면 이름을 키로 트리를 보관하고, 다시 만들 때 꺼내 재사용한 뒤 항목을 지운다. 바닐라에서 켠 화면은 `inventory_screen_common`과 `pause_screen`이다. |
| HOST-54 `load_screen_immediately` | 코드 근거 확보 | 켜면 화면 마무리 단계를 그 자리에서 실행하고, 끄면 `Background screen loading` 작업으로 미룬다. 몇 프레임 늦는지는 코드로 정할 수 없다. |
| HOST-54 `cache_screen` 서버 폼 | 부분 근거 | 서버 폼도 같은 조회 경로를 지나지만, 실측에서 true와 false의 다시 열기가 같았다. 보관이 꺼진 상태인지, 닫기 경로가 다른지, 새 컨트롤러가 상태를 되돌리는지는 가르지 못했다. |
| HOST-54 `cache_screen` 보관 스위치 | 부분 근거 | 보관 표에 넣을지는 엔진 전역 스위치 하나가 함께 정한다. 이름은 찾지 못했다. 1.26.71.1 Windows 실측에서는 서버 폼과 `pause_screen` 모두 효과가 관찰되지 않았다. |
| HOST-54 `close_on_player_hurt` | 부분 근거 | 게터만 찾았다. 1.26.71.1 실측(서버 폼 덮어쓰기, 각 3회)에서 `entity_attack`, `magic`, `projectile` 피해에 닫혔고 `fall`과 원인 없는 피해에는 남았으며, 덮어쓰기가 없으면 `entity_attack`에도 남았다. 넷이즈 대조 실측 M-N06과 같다. |
| LAY-70 | 부분 근거 | 비우기 예약을 직접 부르는 곳은 `screen_not_flushable`을 지키는 "비우고 넣기" 하나다. 게임 사건별로 어느 모드를 쓰는지는 찾지 못했다. |
| HOST-54 나머지 | 부분 근거 | `gamepad_cursor`와 `gamepad_cursor_deflection_mode`는 읽는 곳을 찾았다. `is_modal`, `use_custom_pocket_toast`, `should_be_skipped_during_automation`은 부르는 곳을 찾지 못했다. |
| BND-03 | 원자료 대조 일치 | 설치본 205개 파일의 수가 규칙의 1.26.70.3 값과 같다. 1.26.50.4 수치는 원자료가 없어 다시 세지 못했다. |
| ANI-07 | 원자료 대조 일치 | 설치본 파일은 한 줄로 압축되어 규칙의 줄 번호는 VN 기준이다. |
| DBG-13 | 원자료 대조 일치(현재 상태만) | `tab_offset_anim`, `tab_wait_anim`은 인벤토리 파일에서만 빠졌고 다른 두 파일에는 남아 있다. 이전 판은 없어 변경 자체는 대조하지 못했다. |
| MOD-20 | 원자료 대조 일치 | 지침이 JSON UI와 글꼴 파일 덮어쓰기를 금지한다. 원문에는 "Marketplace"라는 말과 `modifications` 언급이 없다. |
| R108, R121-R123 | 실측 설계 | 두 클라이언트 절차, 바꾸는 변수, 기록할 값, 판정표를 적었다. |
| R172, R173 | 원인 분리 근거 | MERS가 묶이는 지점과 세 조건을 찾았다. 그 슬롯을 채우는 코드와 바닐라와 커스텀 엔티티를 가르는 조건은 찾지 못했다. |

## 규칙 문서에 반영하지 않은 것

코드 판독 결과를 EXP, DBG-22, HOST-54 규칙 문장에 옮기는 일은 검토 뒤에 한다. 이 브랜치에서 규칙 JSON은 실측 기록이 이미 있는 HOST-46과 ALT-15의 출처만 바꿨다.

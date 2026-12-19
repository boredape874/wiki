# 원자료 대조와 두 클라이언트 실측 설계: BND-03, ANI-07, DBG-13, MOD-20, R108, R121-R123

기준 자료는 설치본 `C:/XboxGames/Minecraft for Windows/Content/data/resource_packs/vanilla/__brarchive/ui.brarchive`와 그 옆 `ui/` 폴더의 하위 아카이브 4개(`csb_sections`, `marketplace_sdl`, `realmsPlus_sections`, `settings_sections`)다. `MicrosoftGame.config`의 버전은 `1.26.7101.0`이다. `resource_packs/vanilla/manifest.json`은 버전이 `[0,0,1]`이라 빌드를 알려 주지 않는다. `ui.brarchive`의 수정 시각은 2026-12-09 11:04로 1.26.71.1 업데이트 뒤에도 바뀌지 않았다. 설치본 UI 파일은 모두 한 줄로 압축된 JSON이라 줄 번호는 전부 1이다. 위치는 바이트 오프셋과 JSON 경로로 적는다.

게임은 실행하지 않았다. R108, R121, R122, R123의 내용은 측정 설계이며 결과가 아니다.

## R108 실측 설계

- 판정: 실측 설계
- 규칙에 넣을 문장: 없음
- 근거: `trials/r101-160/runtime/live.js`(108 분기, `tick`), `runtime/main.js`(세션은 플레이어 ID마다 하나, `s.log`는 `console.warn('RT ...')`), `cases.txt` 108행, `trials/r101-160/README.md` 46행, `native-notes/r101-160/forms-maps-actors.md` R108, `docs/ore-ui/ddui-server-guide.mdx` 4장과 5장(26.70 변수 이름 규칙, `Change`의 `UpdateCount`), `runtime-trials-1-26-71/r101-160-runs.csv`(6행 모두 hold, "needs two players")
- 확인한 처리 단계: 각 플레이어가 `/scriptevent rt:go 108 <A|B> [1|10|100]`로 자기 `CustomForm`을 연다. 폼은 label 하나, 버튼 `iron`, `gold`, 닫기 버튼이다. A는 첫 틱의 인벤토리 글만 쓰고 멈춘다. B는 매 틱 시작한 플레이어 자신의 인벤토리에서 철괴와 금괴를 세어 많은 순으로 정렬한 글을 만들고, 그 글 뒤에 `<t>.<j>`를 붙여 `setData`를 burst 횟수만큼 부른다. 그래서 B의 label은 인벤토리가 그대로여도 매 틱 바뀐다. 인벤토리 글이 바뀐 틱에만 `inventory` 로그가 남는다. 버튼은 고정이라 순서가 바뀌는 것은 label 글뿐이고, 콜백 ID가 바뀌는 상황은 이 팩으로 만들 수 없다. 선택한 재료가 0개가 되면 글에 `missing`이 붙는다.
- 준비: 서버는 사용자가 승인한 `.ui-field-lab` BDS 하나만 쓴다(포트 19777, online mode, allow list). 이 BDS는 1.26.70.3이고 클라이언트는 1.26.71.1이다. 접속이 거부되면 거기서 멈추고 사용자에게 묻는다(새 서버 복사본은 만들지 않는다). 클라이언트는 Windows PC 1대(P1, 패킷 캡처 담당)와 휴대폰 1대(P2) 또는 Windows PC 2대다. 두 계정 모두 allow list와 운영자 권한이 있어야 `/scriptevent`를 쓸 수 있다. 서버 콘솔에 `RT ready live 1.0.0` 줄이 나와야 회차를 시작한다(@minecraft/server 2.12.0, server-ui 2.4.0 로드 확인). 두 플레이어 모두 철괴 5개, 금괴 3개로 시작한다. 아이템 지급과 회수는 서버 콘솔(`commands.txt`)의 `/give`, `/clear`로 P1에게만 한다.
- 바꾸는 변수 하나: P1의 철괴 수량. P2의 인벤토리와 두 폼의 모드, burst는 회차 안에서 고정한다.
- 절차: (1) P1, P2가 같은 모드와 burst로 폼을 연다. (2) P1이 `iron`을 누른다(`pick` 로그). (3) 10초 뒤 콘솔에서 P1에게 철괴 +10(금괴보다 많아져 순위는 그대로), 10초 뒤 금괴 +20(순위 반전), 10초 뒤 철괴 전부 회수(0 경계, `missing`). (4) 두 사람 모두 닫기 버튼으로 닫는다.
- 각 클라이언트 기록: P1과 P2 모두 60fps 화면 녹화. 프레임 안에 핫바 수량과 label이 함께 보이게 한다. label 끝의 `<t>.<j>`가 서버 틱을 화면에 싣고 있으므로 녹화만으로 표시 지연을 틱 단위로 읽는다. 서버 콘솔에서 `RT {"key":"108B",...,"event":"inventory"|"pick"|"start"|"end"}` 줄(틱, 플레이어 ID 포함)을 남긴다. P1 쪽 패킷 캡처는 `ClientBoundDataDrivenUIShowScreen`(`FormID`, `DataInstanceID`), `ClientBoundDataStore`의 `Change` 항목(`VariableName`, `UpdateCount`, 문자열 값), `ServerBoundDataStore`의 `Update`(`VariableName`, `UpdateCount`)다. 변수 이름은 문서 5장 규칙상 `minecraft.custom_form_data_<DataInstanceID>.layout[0].text`(label), `layout[1].onClick`(iron), `layout[2].onClick`(gold)로 예상하지만 캡처에서 확정한다. 게임 MCP 패킷 도구가 DataStore 패킷을 보이지 않으면 BDS 앞에 gophertunnel 프록시를 두는데, 이것은 새 서버가 아니지만 사용자에게 먼저 확인한다.
- 반복: A 3회, B는 burst 1, 10, 100 각 3회. 합 12회. 회차 사이 폼을 닫고 인벤토리를 시작값으로 되돌린다.
- 판정표:

| 관찰 | 뜻 |
| --- | --- |
| P1 캡처에서 한 틱에 label 변수 `Change`가 burst 수만큼 오고 `UpdateCount`가 burst만큼 오른다 | 서버가 같은 틱의 `setData`를 합치지 않고 모두 보낸다 |
| 한 틱에 `Change`가 1개이고 값이 `<t>.<burst-1>`이다 | 서버 쪽 병합. 화면 병합과 구분된다 |
| `Change`는 burst만큼 오지만 녹화 프레임에는 `.<burst-1>`만 보인다 | 클라이언트가 구독자에게 마지막 값만 그린다(기존 기록과 같은 방향) |
| P2의 label 순위와 수량이 P1의 지급, 회수 동안 그대로다(꼬리 `t.j`만 바뀜) | 본인 수량만 반영. 예상대로 |
| P2의 label에 P1의 수량이 나타난다 | 실패. 스크립트의 `s.p` 선택이나 변수 이름 충돌을 캡처의 `DataInstanceID`로 가른다 |
| 서버 `inventory` 틱과 화면에 그 글이 처음 보인 틱의 차이 | 표시 지연(틱). burst 1, 10, 100 사이에서 비교한다 |
| 철괴 0 뒤 `iron` 버튼을 눌러도 `pick` 로그가 iron으로 남는다 | 버튼 ID는 고정. 콜백 ID 변화는 이 팩으로 시험할 수 없다고 기록한다 |
| A에서 지급 뒤에도 label이 첫 글 그대로다 | 대조군 정상 |

- 실측으로 넘길 것: 위 표 전체. 특히 한 틱의 `Change` 개수.
- 미확인 범위: 1.26.71.1 클라이언트가 1.26.70.3 BDS에 붙는지. 휴대폰 클라이언트의 패킷은 캡처하지 않는다. 항목 순서가 바뀌며 콜백이 다른 ID로 가는지는 팩을 바꾸지 않는 한 시험되지 않는다.

## R121 실측 설계

- 판정: 실측 설계
- 규칙에 넣을 문장: 없음
- 근거: `runtime/hud.js`(121 분기: A는 `common`, B는 `s.mark`), `runtime/main.js`(`send`는 `p.onScreenDisplay.setTitle`로 시작한 플레이어 `s.p`에게만 보냄), `ui.mjs` 1행(`#hud_title_text_string`을 `#raw`로 읽음), `trials/r101-160/README.md` 40행, `forms-maps-actors.md` R121(타이틀 패킷 처리 0x1479f0ad0, 1.26.71.1 0x147a16500, 1527바이트 일치, NB-914), `r101-160-runs.csv`(6행 hold)
- 확인한 처리 단계: 각 세션은 매 틱 `<key><표식>/<초>` 글을 만들어 바뀔 때만 1300틱 유지 타이틀로 보낸다. 앞에 `R`이 붙어 화면 글은 `R121Bxxx/12` 꼴이다. B의 표식은 `args[0]`이 있으면 그 값, 없으면 세션 Map에서의 순번(1부터)이다. 이 기본값에는 함정이 있다. P1(1번), P2(2번)가 시작한 뒤 P1만 멈췄다 다시 시작하면 Map 순서가 [P2, P1]이 되어 P1의 새 표식도 `2`가 되고 P2의 `2`와 같아진다. 그러면 섞이지 않았는데도 섞인 것처럼 보인다. README대로 표식을 반드시 인자로 준다(`121 B Alice`, `121 B Bob`).
- 준비: R108과 같은 서버, 두 클라이언트, 운영자 권한. HUD 팩이 두 클라이언트에 모두 내려왔는지 각 화면에서 `RT:off` 타이틀 모양으로 확인한다.
- 바꾸는 변수 하나: P1 세션의 중단과 재시작. P2는 회차 내내 그대로 둔다.
- 절차: (1) P1 `/scriptevent rt:go 121 B Alice`, 5초 뒤 P2 `/scriptevent rt:go 121 B Bob`. (2) 20초 뒤 P1만 `/scriptevent rt:go stop`. (3) 5초 뒤 P1 `/scriptevent rt:go 121 B Alice` 재시작. (4) 세션은 200틱(10초)에서 끝나므로 각 회차는 짧다. 200틱 안에 (2), (3)이 들어가도록 간격을 줄여 P1 중단은 시작 4초 뒤, 재시작은 그 2초 뒤로 한다. A는 같은 절차를 인자 없이 돌린다.
- 각 클라이언트 기록: 두 화면의 60fps 녹화(타이틀 글과 초 숫자가 읽히는 크기). 서버 콘솔의 `RT` 줄(`start`, `end`와 `reason`, `calls`, 플레이어 ID). P1 패킷 캡처는 `SetTitle` 패킷의 `ActionType`, `Text` 필드이며, P1이 받은 모든 `Text`에 `Bob`이 한 번도 없는지 센다.
- 반복: A 3회, B 3회(CSV 행 구성과 같음). B에서 인자 없는 기본 표식 1회를 추가로 돌려 위 충돌이 실제로 생기는지 따로 기록한다. 이 회차는 판정에서 뺀다.
- 판정표:

| 관찰 | 뜻 |
| --- | --- |
| P1 화면에는 `Alice`만, P2 화면에는 `Bob`만, 재시작 전후 모두 | 각자 자기 표식만. 예상대로 |
| P1의 `SetTitle` `Text`에 `Bob`이 있다 | 서버가 다른 플레이어에게 보냄. 실패이며 원인은 스크립트의 수신자 선택 쪽이다 |
| 캡처에는 `Bob`이 없는데 P1 화면에 `Bob`이 보인다 | 클라이언트 쪽 혼입. 정적 판독과 어긋나므로 바로 보고한다 |
| P1 중단 시 P2 화면의 초 숫자가 끊기거나 `RT:off`가 뜬다 | 한쪽 세션 종료가 다른 쪽에 영향. 영향 횟수로 센다 |
| A에서 두 화면의 글은 같지만 초 숫자가 각자 0부터 | 대조군 정상(A는 표식만으로는 섞임을 가릴 수 없고 초 숫자로 가린다) |
| 인자 없는 회차에서 재시작 후 두 화면 모두 `2` | 팩 기본 표식의 충돌. 섞임이 아니다 |

- 실측으로 넘길 것: 위 표 전체.
- 미확인 범위: 분할 화면처럼 한 클라이언트에 로컬 플레이어가 여럿인 경우는 이 설계에 없다. 휴대폰 쪽 패킷은 캡처하지 않는다.

## R122 실측 설계

- 판정: 실측 설계
- 규칙에 넣을 문장: 없음
- 근거: `runtime/live.js`(모듈 전역 `state`, 세션별 `snap`, 버튼 `Read`, `+1`), `runtime/model.js` 4행 `write`(guard가 켜져 있고 읽은 버전이 현재 버전과 다르면 상태를 그대로 둠), `README.md` 47행, `forms-maps-actors.md` R122, `ddui-server-guide.mdx` 5장(`onClick` 쓰기가 콜백을 부름), `r101-160-runs.csv`(6행 hold)
- 확인한 처리 단계: `state`는 스크립트 모듈 전역이라 두 플레이어 세션이 같은 카운터를 본다. 각 세션의 `snap`은 그 플레이어가 마지막으로 `Read`한 값이다. `+1`은 `snap.value+1`을 쓰고, B(guard)는 `snap.version`이 현재 버전과 다르면 거부한다. 결과는 그 플레이어의 label에만 `OK` 또는 `STALE`과 상태 JSON으로 쓴다. 상대 label은 그 사람이 `Read`를 누르기 전까지 바뀌지 않는다. 서버 스크립트 콜백은 한 스레드에서 차례로 돌기 때문에, 같은 틱에 두 버튼이 눌려도 처리 순서는 직렬이다. 판정 근거는 서버의 `commit` 로그(`snap`, `before`, `state`, `accepted`)다. 화면의 OK/STALE은 그 결과를 그린 것이다. 카운터는 스크립트가 다시 로드될 때만 0으로 돌아가므로 회차 시작값을 기록한다.
- 준비: R108과 같은 서버와 두 클라이언트. 두 사람은 반드시 같은 모드로 연다(guard는 쓰는 사람의 모드로 정해진다).
- 바꾸는 변수 하나: 모드(A 무조건 쓰기, B 버전 일치 시만 쓰기). 누르는 순서는 고정한다.
- 절차: (1) P1, P2가 `/scriptevent rt:go 122 <A|B>`. (2) P1 `Read`, P2 `Read`(둘의 label이 같은 버전 v, 값 x). (3) P1 `+1`. (4) 2초 뒤 P2 `+1`. (5) P2 `Read` 후 `+1`. (6) P1 `Read`. 추가로 B에서 (3)과 (4)를 같은 순간에 누르는 근접 회차 1회를 넣어 직렬 처리 순서만 기록한다.
- 각 클라이언트 기록: 각 단계 직후 두 화면의 스크린샷(label의 OK/STALE과 JSON). 서버 콘솔의 `read`, `commit` 줄. P1 패킷 캡처는 `ServerBoundDataStore` `Update`의 `VariableName`(`...layout[2].onClick`으로 예상), `UpdateCount`, 그리고 돌아오는 `ClientBoundDataStore` `Change`의 `layout[0].text` 값. 클릭이 서버에 닿았는지를 `commit` 로그 유무와 `ServerBoundDataStore` 유무로 함께 본다.
- 반복: A 3회, B 3회, B 근접 1회.
- 판정표(시작 상태를 버전 v, 값 x로 둔다):

| 관찰 | 뜻 |
| --- | --- |
| A: (3) `accepted:true` {v+1, x+1}, (4) `accepted:true` {v+2, x+1} | 덮어쓰기(갱신 손실). 예상대로 |
| B: (3) `accepted:true` {v+1, x+1}, (4) `accepted:false`, P2 화면 `STALE` | 두 번째 요청 거부. 예상대로 |
| B: (5) 다시 읽은 뒤 `accepted:true` {v+2, x+2} | 재시도 성공. 예상대로 |
| B에서 (4)가 `accepted:true` | 스크립트 결함(guard 미적용 또는 모드 혼동). 서버 `start` 로그의 key로 모드를 확인한다 |
| 버튼을 눌렀는데 `commit` 로그가 없다 | 클릭 유실. 캡처에 `ServerBoundDataStore`가 있으면 서버 쪽, 없으면 클라이언트 입력 쪽이다 |
| P1이 (3)을 누른 뒤 P2가 `Read` 없이도 새 값을 본다 | 스크립트가 상대 label을 쓰지 않으므로 예상 밖. 캡처로 P2 폼 변수에 `Change`가 왔는지 확인한다 |
| B 근접 회차에서 한쪽만 `accepted:true` | 직렬 처리. 어느 쪽이 먼저인지 로그 틱과 함께 기록한다 |

- 실측으로 넘길 것: 위 표 전체.
- 미확인 범위: BDS가 오래된 `UpdateCount`의 클라이언트 쓰기를 거부하는지는 이 시험과 다른 질문이다(이 시험의 버튼은 `onClick` 쓰기). 휴대폰 쪽 패킷은 캡처하지 않는다.

## R123 실측 설계

- 판정: 실측 설계
- 규칙에 넣을 문장: 없음
- 근거: `runtime/map.js`(n이 123 이상인 분기), `runtime/model.js` 3행 `stamp`(차원 ID, x, z를 이은 키), `README.md` 55행, `forms-maps-actors.md` R123(`ScriptDimension::getTopmostBlock` 바인딩 문자열만 확인, 함수 본문 미판독), `r101-160-runs.csv`(6행 hold)
- 확인한 처리 단계: 4틱마다 플레이어 주변 3x3 열을 본다. A는 세션마다 따로 있는 `s.mine`, B는 모듈 전역 `cache`를 쓴다. 항목이 없거나 `system.currentTick` 기준 36틱 이상 지났으면 `getTopmostBlock`을 불러 `reads`를 올리고, 아니면 `hit`를 올린다. 예외가 나면 `invalid`를 올리고 `unloaded` 로그를 남긴다. 20틱마다 `counts`([reads, hit, invalid]), 끝에 `summary`를 남긴다. B 캐시는 설치, 파괴 이벤트에서만 해당 키를 지운다. 이 시험은 클라이언트 UI를 쓰지 않는다. 두 클라이언트가 필요한 이유는 서버에 두 플레이어 위치가 있어야 해서이며, 판정 자료는 서버 콘솔뿐이다. 차원이 키에 들어 있으므로 다른 차원 값이 섞이는 오염은 스크립트 구조상 생기지 않는다. 오염 항목은 그 구조가 실제로 지켜지는지 적중 수로 확인하는 것이다.
- 스크립트 산술상 예상치(게임 결과 아님): 한 플레이어가 가만히 서 있으면 한 키는 9번 검사 중 1번 읽는다. 1200틱이면 키마다 검사 300번, 읽기 약 34번이고, 9개 키로 읽기 약 306, 적중 약 2394다. A에서 두 사람이 같은 자리에 있으면 읽기 합이 약 612, B에서는 겹치는 동안 합이 약 306에 가깝다.
- 준비: R108과 같은 서버와 두 클라이언트. 평지, 같은 차원, 같은 X/Z(한 사람 위에 다른 사람을 세우지 말고 같은 블록 칸 안에 서게 `/tp`로 맞춘다). 회차 사이 36틱 이상 기다린다(README). 시험 중 블록을 설치하거나 파괴하지 않는다.
- 바꾸는 변수 하나: 두 플레이어의 상대 위치(같은 칸, 16블록 떨어짐, 다른 차원 같은 X/Z). 모드 A와 B는 위치마다 둘 다 돈다.
- 절차: (1) 두 사람을 위치에 `/tp`하고 움직이지 않는다. (2) P1, P2가 1초 안에 `/scriptevent rt:go 123 <A|B>`. (3) 60초(1200틱) 종료까지 대기. (4) 다른 차원 조건은 P2만 `/execute in nether run tp`로 옮겨 같은 X/Z에 둔다.
- 각 클라이언트 기록: 화면은 위치 확인용 스크린샷 1장씩(좌표 표시 켬). 서버 콘솔의 `counts`, `summary`, `unloaded` 줄(플레이어 ID, 틱 포함). 패킷 캡처는 필요 없다.
- 반복: 위치 3종 x 모드 2종 x 3회 = 18회.
- 판정표:

| 관찰 | 뜻 |
| --- | --- |
| 같은 칸: B의 두 사람 `reads` 합이 A 합의 약 절반, 나중에 시작한 사람의 `hit` 비율이 높다 | 겹친 구역의 공유 캐시가 조회를 줄인다. 예상대로 |
| 16블록 거리: B의 `reads` 합이 A와 비슷하다 | 3x3 범위가 겹치지 않으면 공유 이득 없음. 예상대로 |
| 다른 차원: B의 `reads` 합이 A와 비슷하다 | 차원 키 분리가 지켜짐(오염 없음) |
| 다른 차원에서 B의 `reads` 합이 크게 줄었다 | 키 분리 실패. 오염. 스크립트 결함으로 보고 |
| `invalid`가 0이 아니다 | 플레이어 주변인데도 열이 로드되지 않았거나 API 예외. `unloaded` 로그의 오류 글을 남긴다 |
| 회차마다 합이 들쭉날쭉하다 | 두 세션의 시작 틱 차이(4틱 위상)를 `start` 로그로 기록하고 겹친 시간으로 나눠 다시 비교한다 |

- 실측으로 넘길 것: 위 표 전체. 청크 로드와 높이 정보 출처는 이 설계로 가려지지 않는다.
- 미확인 범위: `getTopmostBlock`의 엔진 내부(청크 판정, 높이 맵 사용 여부)는 읽지 않았다. 두 세션의 검사 순서는 세션 Map 순서를 따른다.

## BND-03 바닐라 binding_type 횟수

- 판정: 원자료 대조 일치 (1.26.70.3 수치). 1.26.50.4 수치는 대조 불가
- 규칙에 넣을 문장: 설치본 1.26.71.1(MicrosoftGame.config 1.26.7101.0)의 바닐라 UI 파일 205개에서도 `collection` 755, `collection_details` 277, `global` 270, `view` 239, `none` 1이다. 이 다섯 값을 글자 그대로 쓴 곳은 1,542곳이고, `binding_type` 값을 변수로 받는 곳은 1,243곳(서로 다른 변수 148개)이다.
- 근거: `ui.brarchive` 182개 + `ui/` 하위 아카이브 4개의 23개 = 205개 JSON. 그중 `binding_type`이 있는 파일 124개. 주석 제거 전과 후의 수가 같다. 변수 사용 상위는 `$store_factory_collection_details` 589, `$offer_binding_type` 111, `$store_factory_binding_type` 80. `binding_type`으로 쓰이는 변수에 다섯 값을 기본값이나 인자로 넣는 곳은 804곳(`global` 289, `none` 282, `collection` 190, `collection_details` 43)이다.
- 확인한 처리 단계: 정규식 `"binding_type"\s*:\s*"(...)"`로 값 문자열을 모아 `$`로 시작하는 것을 변수로 나눴다. 하위 아카이브를 빼면 182개 파일에서 685, 265, 259, 202, 1이 나온다. 규칙의 205개는 하위 아카이브를 포함한 수와 같다.
- 실측으로 넘길 것: 없음
- 미확인 범위: bedrock-samples 1.26.50.4의 `ui/` 파일은 이 PC에 없다(로컬 작업 폴더를 4단계 깊이까지 찾았으나 bedrock-samples 체크아웃이나 VN 원본이 없음). 그래서 787, 287, 265, 240, 1은 다시 세지 못했다. 1.26.71.1 설치가 UI 아카이브를 다시 쓰지 않은 것으로 보이며(수정 시각 2026-12-09), 1.26.70.3과 1.26.71.1의 수가 같은 것은 같은 파일이기 때문일 수 있다.

## ANI-07 cursor_renderer 위치

- 판정: 원자료 대조 일치 (단, 줄 번호는 설치본에 적용되지 않음)
- 규칙에 넣을 문장: 설치본 1.26.71.1에서 `hud_screen.json`의 `cursor_renderer` 정의는 남아 있지만 `root_panel`의 컨트롤 29개 어디에도 인스턴스가 없다. 커서는 `hud_crosshair_overlay.json`의 `hud_crosshair_screen`이 같은 파일 안에 새로 정의한 `hud_crosshair.cursor_renderer`를 `cursor`라는 이름으로 넣어 그린다.
- 근거: 설치본 `hud_crosshair_overlay.json`(398바이트, 한 줄): 오프셋 30에 `cursor_renderer` 정의(type custom, size [16,16], renderer `cursor_renderer`, layer 4), 오프셋 375에 `hud_crosshair_screen.controls[0]` = `cursor@hud_crosshair.cursor_renderer`. 설치본 `hud_screen.json`(72,113바이트, 한 줄): 오프셋 9138에 같은 모양의 `cursor_renderer` 정의. 아카이브 205개 파일 전체에서 `cursor_renderer` 문자열은 이 두 파일에만 있고 `hud.cursor_renderer` 참조는 0회다. `_ui_defs.json`에 `ui/hud_crosshair_overlay.json`이 등록되어 있다.
- 확인한 처리 단계: 규칙의 "참조된다"는 정확히는 `hud_screen.json`의 정의를 참조하는 것이 아니라, `hud_crosshair` 네임스페이스에 같은 정의를 따로 두고 그것을 인스턴스화한 것이다. `hud_screen.json:608`과 `hud_crosshair_overlay.json:4`는 줄바꿈된 bedrock-samples(VN) 기준 줄 번호다. 설치본은 줄바꿈이 없어 줄 번호는 1이다.
- 실측으로 넘길 것: 없음
- 미확인 범위: 1.26.20.26과 1.26.30.5의 비교는 이전 판 파일이 없어 다시 하지 못했다.

## DBG-13 1.26.10.4에서 1.26.50.4 변경표

- 판정: 원자료 대조 일치 (현재 상태 쪽만. 이전 판 대조 불가). 한 행은 부분 일치
- 규칙에 넣을 문장: 없음
- 근거: `docs/json-ui/debugging-and-versions.mdx` 92~108행 표, 설치본 205개 파일
- 확인한 처리 단계: 맡긴 작업은 DBG-01~12를 "위 변경"으로 봤지만, 문서에서 DBG-13 바로 위의 "위 변경"은 DBG-01~12가 아니라 92~108행의 변경표다. DBG-01~12는 디버깅 절차와 스키마 이야기라 `ui/` 변경 주장이 아니다(DBG-12만 대조 지점 이름을 적으며, `server_form_factory`의 `long_form`·`custom_form`, `hud_title_text`, `chat_grid_item`, `small_chest_screen` 등은 이번 판독에서 따로 보지 않았다). 그래서 변경표의 각 행을 설치본과 대조했다.

| 표의 행 | 설치본 1.26.71.1 |
| --- | --- |
| `custom_form` 팩토리에 `multiselect` | 일치. `server_form.json` 오프셋 5588 부근 `control_ids`에 `"multiselect":"@server_form.custom_multiselect"`, 정의 `custom_multiselect@settings_common.option_generic` 있음 |
| HUD 자막 `subtitle_container_factory` | 일치. `hud_screen.json`에 1회, `root_panel`에 `subtitle_container_host` |
| HUD 루트 `cursor_renderer` 제거 | 일치(ANI-07) |
| `button.menu_inventory_exit` | 일치. `inventory_screen.json` 오프셋 47394 `button.menu_inventory_cancel`을 이 id로 매핑. `inventory_screen_pocket.json` 1회, `furnace_screen.json` 2회 |
| 탭 팩토리의 `#*_tab_visible` 전역 바인딩 | 일치. `inventory_screen.json` 오프셋 10006 `items_tab_panel`의 `binding_type: global`, `#items_tab_visible`. 같은 꼴 7개(`blocks`, `buy_now`, `construction`, `equipment`, `food`, `items`, `nature`) |
| 채팅 라벨 폭 `100% - 3px` | 일치. `chat_screen.json` 오프셋 5863 `messages_text/text` label size `["100% - 3px","default"]` |
| `_ui_defs.json` 추가 4개, 제거 목록 | 일치. 추가 4개 모두 등록. 제거 목록은 모두 미등록이며 `realmsPlus_sections/`는 `realmsPlus_purchase_warning_screen.json` 하나만 등록, 아카이브에도 그 파일만 있음. 등록 수 201 |
| `furnace_screen.json` 레시피 북, 252줄에서 2,006줄, 최상위 선언 48개 추가 | 부분 확인. 레시피 북 관련 이름(`recipe_book` 14회, `search` 23회)과 최상위 선언 61개(namespace 제외)는 있다. 설치본은 한 줄 압축이라 줄 수는 셀 수 없고, 48개 "추가"는 이전 판이 없어 확인할 수 없다 |
| 인벤토리 탭 등장 애니메이션 제거, `creative_layout_toggle` 이동, furnace 토글 2개 삭제 | 부분 일치. `inventory_screen.json`, `inventory_screen_pocket.json`에는 `tab_offset_anim`, `tab_wait_anim`이 없다. 그러나 같은 이름의 정의가 `furnace_screen.json`(namespace furnace)과 `ui_template_tabs.json`(namespace common_tabs)에 남아 있고, 후자의 `tab_wait_anim.next`는 아카이브에 정의가 없는 `@crafting_pocket.tab_offset_anim`을 가리킨다. `creative_layout_toggle`은 `crafting`(inventory_screen.json)에만 있고 `common`(ui_common.json)에는 없다. `furnace_recipe_book_layout_toggle`, `furnace_survival_layout_toggle`은 0회 |
| `common.text_edit_control`, `button.search_bar_*`, `gamepad_helper_face_*`, `#controller_fixed_face_*_icon`, 이모트 팁 helper | 일치. `ui_common.json`에 `text_edit_control@common.text_edit_box`와 `gamepad_helper_face_up/right/down/left`. `button.search_bar_clear/deselected/hovered/selected`. `#controller_fixed_face_down/left/right/up_icon`. `hud_screen.json` 오프셋 51009~51584의 `emote_tip_0~3`이 `common.gamepad_helper_face_up/right/down/left`를 씀 |
| `$9_color_format`, `$external_link_*` 8개 | 일치. `[0.267, 0.499, 1.0]`, `$external_link_*` 8개 |
| 거래 `enchantment_details_button` 글이 `dab` | 일치. `trade_2_screen.json` 오프셋 14868 `$button_text: "dab"`, `$font_type: "rune"`. `trade.mysteriousText`는 0회 |
| 1.26.60.29 프리뷰 선행 신호 | 일치. `csb_view_packs_screen`, `realms_slots_screen`, `realms_plus_ended_screen` 미등록, `hotbar_slots_renderer`(hud_screen.json 4회), `#multiselect_option_text`(server_form.json 1회) 있음 |

- 맞지 않는 주장: 탭 애니메이션 행은 "제거"가 인벤토리 파일에만 맞고, 이름 자체는 `furnace_screen.json`과 `ui_template_tabs.json`에 남는다. 표의 문구를 "인벤토리 화면 파일에서 제거"로 좁히는 편이 정확하다. 화로 행의 줄 수와 48개 추가는 설치본으로 확인할 수 없다.
- 실측으로 넘길 것: 없음
- 미확인 범위: bedrock-samples v1.26.10.4와 v1.26.50.4는 이 PC에 없어 "변경" 자체(이전 판에 있었다는 것)는 확인하지 못했다. 현재 상태가 변경 뒤 쪽과 맞는지만 봤다. DBG-12의 대조 지점은 이번 범위에서 따로 열지 않았다.

## MOD-20 협력형 애드온 지침

- 판정: 원자료 대조 일치 (금지 내용). "Marketplace" 표현은 원문과 다름
- 규칙에 넣을 문장: Microsoft Learn의 협력형 애드온 지침은 JSON UI(`ui/`)와 글꼴(`font/`)이 여러 애드온이 같은 자산을 함께 고칠 수 있게 덮어쓸 수 없다는 이유로, 협력형 애드온이 JSON UI와 글꼴 글리프 파일을 덮어쓰지 말라고 적는다.
- 근거: https://learn.microsoft.com/minecraft/creator/documents/practices/guidelinesforbuildingcooperativeaddons (문서 갱신일 2025-07-22). 절 제목 "JSON UI and Custom Fonts overrides are disalllowed"(원문 철자 그대로) 아래 문장 "cooperative Add-Ons should not override any JSON UI or font glyph files". "Types of Customizations to Avoid" 목록에도 UI 파일 덮어쓰기 금지 항목이 있고, 요약 절도 UI JSON 덮어쓰기를 피할 기능으로 든다.
- 확인한 처리 단계: 페이지를 받아 읽었다. 금지 대상과 이유(여러 애드온이 같은 자산을 협력적으로 고칠 수 없음)는 규칙과 같다. 다만 이 페이지는 "Marketplace"를 말하지 않고 협력형 애드온 일반의 지침으로 적는다. `modifications`(MOD-13)를 따로 언급하지도 않는다. 규칙의 "`modifications`조차 피한다"는 지침에서 나온 추론이며, 규칙 level `inferred`와 맞다.
- 실측으로 넘길 것: 없음(정책 문서)
- 미확인 범위: 실제 심사에서 `modifications`만 쓴 팩이 거부되는지. Marketplace 제출 문서에 같은 조항이 있는지는 찾지 않았다.

# re10 프로브 V-01 ~ V-04의 1.26.70.3 코드 확인

짝: [`addons/re10-probes/README.md`](../addons/re10-probes/README.md)의 결과표. 분석 대상은 Windows 1.26.70.3 `Minecraft.Windows.exe`(이미지 베이스 `0x140000000`)이고 주소는 이 판의 VA다. 클라이언트에 든 내장 서버 코드를 정적으로 읽은 것이고, BDS 바이너리는 보지 않았다. 컴포넌트 이름은 실행 파일에 남은 타입 이름의 FNV-1a 32비트 해시와 코드의 해시 상수를 맞춰 얻었다.

## V-01 NPC 대화

### /dialogue

실행 함수는 `0x14a4c4cd0`이다. `open`(모드 0)은 다음 순서로 검사한다.

| 검사 | 실패 문구 |
| --- | --- |
| NPC 선택자가 비었는가 | `commands.generic.noTargetMatch`, `commands.dialogue.npcNotFound` |
| 둘 이상인가 | `commands.dialogue.tooManyNPCs` |
| 대상에 `NpcComponent`(해시 `0xc5b76c7f`)가 있는가 | `commands.dialogue.noNpcComponent` |
| 플레이어마다 수평 거리(x, z만 계산)가 한도 이하인가 | `commands.dialogue.npcNotInRange` |
| 장면 이름이 비어 있지 않으면 대화 파일에 있는가 (`0x143a96110`) | `commands.dialogue.invalidScene` |

- 엔티티 종류는 검사하지 않는다. NPC 자리가 플레이어여도 `NpcComponent`만 있으면 통과한다. `minecraft:interact`도 보지 않는다.
- 거리 한도는 명령 실행자가 플레이어면 그 플레이어 쪽 객체의 `+0x370` 정수에 16을 곱한 값이고, 아니면 64다. `+0x370`이 청크 단위 거리라는 것은 추정이다.
- 장면 인자가 없으면 플레이어별로 저장된 장면(`0x144212c70`)을 쓴다.
- `change`(모드 1)는 장면이 없으면 `invalidScene`, 플레이어를 지정하지 않은 변경이 실패하면 `changeFailed`를 낸다.

### NPC 상호작용

- 상호작용 공급자 목록을 만드는 함수는 `0x147fc3900`이다. `InteractComponent`(`0xa352344a`)가 세 번째(`0x148002d50`), `NpcComponent`가 열여덟 번째(`0x148003e00`)로 들어간다.
- NPC 공급자는 엔티티 종류를 보지 않고 `NpcComponent`가 있으면 `0x144212490`을 부른다. 이 함수는 버튼 글자로 `action.interact.talk`를 쓰고, `0x141be9240`이 참이면 `action.interact.edit`를 쓴다.
- `0x141be9240`은 플레이어의 능력 6번과, 게임 모드가 1(크리에이티브)이거나 5(기본값)이면서 월드 기본 모드가 1인지를 함께 본다. 능력 6번이 관리자 명령 권한이라는 것은 프로토콜의 능력 순서로 짝지은 것이다.
- 눌렀을 때 실행되는 함수 `0x144262130`은 플레이어별 장면, 없으면 기본 장면을 고르고 `/dialogue open`과 같은 장면 검사와 열기 호출을 한다.

### 이벤트 없는 minecraft:interact

- `0x1441f45e0`이 `interactions` 항목을 차례로 보고, `0x1441f46e0`이 항목 하나를 판정한다. 판정 조건은 남은 쿨다운과 체력에 관한 숫자 비교(무엇을 뜻하는지는 추정), `on_interact` 필터, 항목의 플래그 하나가 켜졌을 때 하는 손에 든 아이템 검사다.
- 이벤트가 있는지는 검사하지 않는다. 필터만 통과하면 이벤트가 없어도 실행 함수가 채워진 유효한 상호작용이 나온다.
- 공급자 목록을 돌며 결과를 고르는 코드는 찾지 못했다. 앞선 공급자의 유효한 결과가 나오면 멈춘다면 이벤트 없는 `minecraft:interact`가 NPC 대화를 막는다. 등록 순서와 빈 결과의 형태에서 나온 추정이고, 두 번째 플레이어가 없어 실측도 하지 못했다.

### 스크립트

`ScriptModuleMinecraft::ScriptNpcComponent` 타입은 실행 파일에 있다. `NpcComponent`가 붙은 플레이어에서 `hasComponent("minecraft:npc")`가 false로 나온 이유는 확인하지 않았다.

## V-02 hasitem

### 파서

`0x142687360`이 선택자 인자 전체를 읽고, `hasitem` 안의 키를 이름으로 비교한다. 이 함수가 아는 키는 `item`, `data`, `quantity`, `location`, `slot` 다섯이다.

| 키 | 읽는 방법 | 실패 문구 |
| --- | --- | --- |
| `item` | 문자열. 비면 실패 | `commands.hasitem.fail.noItem` |
| `data` | 정수 하나(`0x142681b60`). 범위와 `!`를 받지 않는다 | `commands.hasitem.fail.invalidData` |
| `quantity` | 정수 범위(`0x142682410`) | `commands.hasitem.fail.invalidQuantity` |
| `location` | 문자열. 파서는 값을 검사하지 않는다 | 없음 |
| `slot` | 정수 범위(`0x142682410`) | `commands.hasitem.fail.invalidSlot` |

- `slot`이 있는데 `location`이 비면 `commands.hasitem.fail.slotNoLocation`이다. `noItem`을 먼저 검사한다.
- 정수 범위는 `5`, `5..`, `..5`, `1..5`와 앞에 `!`를 붙인 형태다. 점만 있고 숫자가 없으면 실패한다. 빠진 쪽은 -2147483648 또는 2147483647이다.
- `quantity`를 쓰지 않으면 1 ~ 2147483647이다(`0x1503a24d0`).
- 같은 키를 두 번 쓰면 마지막 값이 남는다. 명령 문법 검사가 먼저 거르는지는 따라가지 않았다.

### 실행

- 필터는 `0x142727a30`이다(vtable `0x1503a3400`). 칸마다 `0x142942c40`이 아이템을 비교해 맞으면 개수를 더하고, 합계가 `quantity` 범위(양 끝 포함)에 드는지 본 뒤 `!`를 적용한다. 칸 하나의 개수가 아니라 합계다.
- `location`이 없으면 `0x142939860`이 인벤토리 컨테이너, 핫바 9칸, 보조 손, 방어구, 커서에 든 아이템을 모두 센다. 핫바와 커서는 대상이 플레이어일 때만 센다.
- `location`이 있으면 `0x142939b70`이 그 위치에서 `slot` 범위에 드는 칸만 센다. 손과 방어구처럼 칸이 하나인 위치는 `slot`이 0을 포함해야 한다. 핫바는 0 ~ 8이다.
- 위치 이름은 `0x1495424b0`이 번호로 바꾼다. 모르는 이름은 -1이 되고, 필터는 -1을 위치가 없는 것과 똑같이 처리한다. 모르는 이름이 이 단계까지 오는지는 실측하지 않았다.
- `data`의 처리는 명령 버전 값(`+0x4c`)에 따라 갈린다. 경계는 `0x19`, `0x22`, `0x24`다.

## V-03 쓰인 책

### 스크립트

길이 한도는 오류 객체 생성자 `0x14b6e6570`에 있다. 이유 값 0은 쪽 길이 256, 1은 쪽 수 50, 2는 제목 16이다. 오류 열거형 등록은 `0x14b6e6870`이다.

| 호출 | 비교 | 함수 |
| --- | --- | --- |
| `signBook` | 제목 `std::string` 크기가 16보다 크면 실패 | `0x14b78bdc0` |
| 글자 쪽 | `std::string` 크기가 256보다 크면 실패 | `0x14b6f0780` |
| RawMessage 쪽 | JSON으로 직렬화한 문자열 크기가 256보다 크면 실패 | `0x14b6f0cc0` |
| `setContents` | 쪽 배열이 50보다 길면 실패 | `0x14b776640` |
| `setPageContent` | 쪽 번호가 49보다 크면 실패 | `0x14b77aa70` |
| `insertPage` | 쪽 번호가 49보다 크거나 이미 50쪽이면 실패 | `0x14b77c2a0` |

- 비교하는 값이 `std::string`의 크기이므로 단위는 UTF-8 바이트다. 글자 수를 세는 코드는 없다.
- RawMessage 쪽은 보이는 글자가 아니라 `rawtext` 같은 키와 괄호까지 포함한 길이가 한도다. 이 행은 실측하지 않았다.
- `0x14b77c2a0`의 오류 문구에 들어가는 메서드 이름은 `setPageContent`다. 칸을 밀어 넣는 `0x1434681a0`을 부르므로 `insertPage`로 보았다.

### 책 편집 패킷

- 처리 함수는 `0x147666530`이고 글 필터를 거치는 앞 단계가 `0x1476656e0`이다. 동작은 ReplacePage 0, AddPage 1, DeletePage 2, SwapPages 3, Finalize 4다.
- 쪽 동작 0 ~ 2는 아이템이 `writable_book`일 때만 적용된다. 교체(`0x143467c90`)와 추가(`0x1434681a0`)는 NBT `pages`에 쓰며, 교체는 쪽 번호가 49보다 크면 아무 일도 하지 않고 끝난다.
- Finalize는 `0x143466e80`과 `0x143467430`을 거쳐 `title`을 NBT에 쓴다. 처리 함수와 NBT를 쓰는 함수에는 제목 16, 쪽 길이 256과의 비교가 없다. 패킷 필드를 읽는 쪽(`0x1445df4f0`)에 길이 제약이 있는지는 확인하지 않았다.
- 클라이언트 책 화면은 바닐라 `ui/book_screen.json`의 `max_length`로 입력을 막는다. 값은 `$max_page_length`와 `$max_title_length` 변수이고 이 JSON 안에 정의가 없다. 변수에 값을 넣는 코드는 찾지 못했다.

## V-04 /controlscheme

- 등록은 `0x14a6e5d40`, 실행은 `0x14a6e7cf0`이다. 설정은 `0x143d48e00`, 해제는 `0x143d492f0`이 맡고, 스크립트의 `setControlScheme`(`0x14cd75800`)도 같은 두 함수를 부른다.
- 플레이어의 현재 프리셋 이름(`ServerCameraStatesComponent`)으로 `ServerCameraAllowedControlSchemesComponent`의 목록을 찾고, 조작 방식이 목록에 있을 때만 적용한다. 없으면 false를 돌려줄 뿐 오류를 내지 않아 명령은 성공 횟수 0이 된다. 스크립트는 같은 경우에 `Control Scheme '{}' is not allowed for current camera: [{}]`를 던진다.

정적 초기화 함수 `0x143d866a0`이 만드는 허용 표:

| 프리셋 | 허용하는 값 | 기본값 |
| --- | --- | --- |
| `minecraft:first_person`, `minecraft:third_person`, `minecraft:third_person_front` | 0 | 0 |
| `minecraft:free` | 0, 4, 3, 1, 2 | 0 |
| `minecraft:follow_orbit` | 0, 3, 1 | 0 |
| `minecraft:fixed_boom` | 0, 1, 2, 4, 3 | 0 |

값은 0 `locked_player_relative_strafe`, 1 `camera_relative`, 2 `camera_relative_strafe`, 3 `player_relative`, 4 `player_relative_strafe`다(등록 `0x14276a1b0`).

- 프리셋마다 표를 채우는 함수는 `0x143d48090`이다. 허용 목록은 `0x143d47ca0`이 `inherit_from`을 따라 올라가 처음 만나는 위 여섯 프리셋의 목록을 그대로 복사한다.
- 기본값은 `0x143d479f0`이 정한다. 내장 프리셋에 닿기 전에 프리셋이나 부모의 `control_scheme`이 있고 허용 목록에 들면 그 값, 들지 않으면 무시하고 부모로 올라간다. 내장 프리셋에 닿으면 허용 목록의 첫 값이고, 여섯 모두 첫 값이 0이다.
- `clear`는 현재 프리셋의 기본값을 쓰고 "명령으로 설정함" 표시 컴포넌트를 지운다. 커스텀 프리셋에 유효한 `control_scheme`이 있으면 `clear` 결과는 그 값이다. 이 경우는 실측하지 않았다.
- 프리셋을 바꿀 때의 값은 `0x143d48280`이 정한다. 명령으로 설정한 방식이 새 프리셋에서도 허용되면 유지하고, 아니면 표시를 지우고 새 프리셋의 기본값을 쓴다.

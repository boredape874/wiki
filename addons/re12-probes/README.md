# RE12 명령과 JSON UI 대조

Windows 1.26.70.3, 안정판 server 2.6.0, 실험과 멀티플레이를 끈 전용 월드에서 검증했다. HUD는 GUI 480×270에서 판독했다.

1. 저장소 루트에서 `node scripts/build-addons.mjs`를 실행한다.
2. RE12 팩을 가져오고 전용 월드에만 두 팩을 활성화한다. 한 번에 못 가져오면 두 내부 팩을 각각 `.mcpack`으로 가져온다.
3. `/scriptevent re12:run version`으로 동작 팩을, HUD의 `numeric_positive`로 리소스 팩을 확인한다.
4. `/scriptevent re12:run <입력>`으로 아래 대조를 실행한다.

| 입력 | 대조와 결과 |
| --- | --- |
| `selector` | 거치대 2·4·8칸. 원점 0에서 `c=1/-1`은 2/8, 원점 10에서 8/2를 골랐다. |
| `command` | 성공한 차원 명령은 `successCount = 1`인 동기 객체를 반환했다. `then`·`catch`가 없었으며 잘못된 명령은 호출에서 예외가 났다. |
| `weather` | 이 안정판 프로필의 `Dimension.getWeather`는 함수로 노출되지 않았다. Preview 동작은 테스트하지 않았다. |
| `impulse` | 위쪽 충격 뒤 Y 속도는 즉시 0, 다음 틱 약 0.1016. 2.6.0 결과이며 2.1.0을 대신하지 않는다. |
| `swing` | 구독을 켠 후 클라이언트에서 허공을 한 번 좌클릭했다. `playerSwingStart`가 `Attack`을 반환했다. |
| `hit` | 생성한 양을 플레이어가 한 번 타격했다. 무필터 1회, 플레이어 타입 필터 1회, 양 타입 필터 0회였다. 이 조합에 한정된다. |
| HUD 식 | 숫자 시작 속성은 이름을 구분했다. `tail + 0`은 문자열 `tail0`, `0 + tail`은 숫자 0. 절단 포맷을 왼쪽에 두면 `Qua`, 오른쪽에 두면 포맷 문자열이 남았다. |

| `particles` (1.0.1) | 벽에 닿을 때 종료하도록 설정한 빨간 파티클이 먼저 사라지고 그쪽에 청록색 표식이 나타났다. 충돌 시 종료하지 않은 대조군은 계속 보였고, 자연 수명이 끝난 뒤에 표식이 나타났다. 화면 관측이며 충돌 좌표는 계측하지 않았다. |
| `offsets` (1.0.1) | 두 행의 배치와 재설치는 로그에서 확인했다. 캡처에 대조군이 충분히 들어오지 않아 렌더 위치의 반복성·선택 상자·충돌은 미확정이다. |

[측정값](./results/windows-1-26-70-3.json), [클라이언트 코드 대조](../../native-notes/re12-probes-1-26-70.md).

## JSON UI Tester 대조

[JSON UI Tester](https://github.com/mcbe-dev/json-ui-tester) `5615b8d`, 바닐라 리소스 `46ba6ea`. 전체 `hud.hud_screen`을 480×270으로 실행했고 진단은 0건이었다. RE12 보드의 양성 라벨 6개가 게임과 Tester 모두에서 보였고, 음성 대조 2개는 두 곳 모두 보이지 않았다. 라벨 가시성 대조이며 글꼴·픽셀 위치·애니메이션까지 일치한다는 뜻은 아니다.

```sh
node cli.mjs --vanilla ../bedrock-samples/resource_pack --pack ../wiki-re12-probes/addons/re12-probes/rp-main --root hud.hud_screen --host hud --w 480 --h 270 --json
```

## Script API 재현 (1.0.2)

`/scriptevent re12:run runtime`은 빈 시험 위치에서 통, 표지판, 방어구 거치대와 드롭 아이템을 잠깐 만든 뒤 정리한다. [원시 결과](./results/windows-1-26-70-3-runtime.json)의 `cases`에서 여섯 검증을 읽을 수 있다. `distant_facing`은 두 수평 방향에서만 10칸과 100,000칸을 대조했다. 임의의 각도에서의 오차 상한을 구한 것은 아니다.

## HUD 서브팩·뷰 바인딩 대조 (1.0.4)

이 버전은 공통 HUD와 색상 PNG만 다른 Blue·Amber 서브팩을 포함한다. 두 옵션에서 같은 위치의 사각형 색만 바뀌는지 비교한다. 산술 대조는 TRUE 행의 초록 사각형만 보여야 한다. `SINE 90`과 `SINE 0`의 사각형은 뷰 바인딩에서 `math.sin`을 읽는지 비교한다. 같은 카메라 거리에서 `re12:hudlab_molang_sine`과 `re12:hudlab_molang_constant` 파티클의 크기를 대조해 Molang 자체가 동작하는지도 따로 확인한다.

[Tester 예측값](./results/json-ui-tester-1-0-4.json)의 좌표와 사각형 가시성은 480×270 화면에서 얻었다. 인게임의 서브팩 전환·파티클·가시성은 아직 대조하지 않았다. 타이틀 페이드 대조는 기본 HUD에서 활성화하지 않았다.

배포 파일을 ZIP으로 열고 각 리소스 경로의 `swatch.png`를 RGBA로 디코딩하면 [서브팩별 픽셀값](./results/packaged-swatches-1-0-4.json)을 대조할 수 있다.

BDS 1.26.65.1 바닐라 글꼴 아카이브의 헤더와 오프셋은 저장소 루트에서 `node addons/re12-probes/results/check-vanilla-font-archives.mjs <vanilla-resource-pack-directory>`로 검사한다. [검사 결과](./results/vanilla-font-archives-1-26-65-1.json).

[게임 HUD 측정](./results/hud-subpack-ingame-1-0-4.json)에서는 Blue와 TRUE 대조색을 캡처했다. FALSE·SIN90·SIN0은 레이블만 트리에 남았다. 선택 파일만 바꾼 시도에서는 Blue가 남았다. 세계 편집 → 리소스 팩 → 사용 중인 1.0.4 팩 설정에서 슬라이더를 오른쪽 끝으로 옮긴 다음 닫고 다시 입장하면 Amber가 표시됐다. hud_screen을 확인하고 캡처 중앙 표본 (1187, 96)을 비교했다.

`node addons/re12-probes/results/check-hud-factories.mjs <vanilla-resource-pack> <tester-directory>`로 [팩토리 입력 조합](./results/hud-factory-model.json)을 재검사한다. 공식 샘플과 Tester 커밋은 위와 같다.

[명령 상태 시험 팩](./fixtures/command-state/manifest.json)은 독립 행동 팩이다. 공식 BDS 1.26.65.1의 격리 월드에 활성화하고 치트와 콘솔 콘텐츠 로그를 켠다. 콘솔에 `scriptevent re12:commands run`을 입력하고 `RE12_COMMAND_ORDER [3,312]` 출력 후 `scriptevent re12:commands reverse`를 입력한다. 임시 점수판 `re12_cmd_probe`가 이미 있으면 실행을 건너뛴다. [BDS 연산·예약 결과](./results/bds-command-state-1-26-65-1.json).

[블록 취소 대조 팩](./fixtures/block-cancel/manifest.json)은 Beta APIs와 치트를 켠 일회용 BDS 월드에서 활성화한다. 좌표 (2, 200, 1)과 (2, 201, 2)가 공기인 상태에서 콘솔에 `scriptevent re12:block run`을 입력한다. `RE12_BLOCK`은 before 이벤트 수와 8틱 뒤 블록을 기록한다. 함수 한도 대조는 별도 `.mcfunction` 두 개에 `scoreboard players add result re12_limit 1`을 각각 3줄과 10005줄 작성한 뒤 `re12_limit` dummy 점수판에서 매번 result를 0으로 초기화하고 실행한다. [격리 BDS 측정 결과](./results/bds-block-cancel-1-26-65-1.json).

[블록 신호 대조 팩](./fixtures/block-signals/manifest.json)을 Beta APIs와 치트를 켠 일회용 BDS 월드에 활성화한다. (6, 201, 6), (6, 200, 5), (7, 201, 6)이 공기인 상태에서 콘솔에 `scriptevent re12:signals run`을 입력한다. 시작 시 등록 이름·소비자 누락 진단을 확인하고 `RE12_SIGNALS_DONE`까지의 `RE12_SIGNAL` 행을 [실측 결과](./results/bds-block-signals-1-26-65-1.json)와 비교한다.

[컨테이너 시험 팩](./fixtures/container-state/manifest.json)은 치트와 콘솔 콘텐츠 로그를 켠 새 일회용 BDS 월드에서 실행한다. 좌표 x=10–31, y=200–201, z=12–18이 비어 있는 월드에서 콘솔에 `scriptevent re12:storage run`을 한 번 입력한다. 새 월드 복사본에서 반복하고 `RE12_STORAGE_DONE` 앞의 일곱 결과를 [BDS 원시 측정](./results/bds-container-state-1-26-65-1.json)과 비교한다. 시험은 통, 수레, 셜커, 발사기와 디스크 구조물을 월드에 남긴다.

[팔레트·책 독립 팩](./fixtures/palette-book/manifest.json)의 `generate.py`는 직접 만든 구조물 네 개를 쓰고 각 파일의 팔레트·엔티티 목록 길이를 다시 읽는다. 새 일회용 BDS 월드에서 팩을 켜고 치트와 콘솔 콘텐츠 로그를 활성화한 뒤 `scriptevent re12:palette_book run`을 한 번 실행한다. [결과 18개](./results/bds-palette-book-1-26-65-1.json)는 별도의 두 월드에서 일치했다.

새 일회용 BDS 월드에서 [첫 시험 팩](./fixtures/raw-page-area/manifest.json)을 활성화하고 `scriptevent re12:raw_area run`을 실행하면 [책·영역 첫 기록](./results/bds-raw-page-area-1-26-65-1.json)을 대조할 수 있다. 별도 새 월드에 [후속 시험 팩](./fixtures/page-place-controls/manifest.json)을 활성화하고 `scriptevent re12:controls run`을 실행한다. [후속 결과](./results/bds-page-place-controls-1-26-65-1.json)의 본문 UTF-16 코드 단위·UTF-8 바이트·compact JSON 바이트, 책 메모리·슬롯 읽기, 배치 시점별 목적지 수를 비교한다. 두 팩 모두 치트와 콘솔 콘텐츠 로그를 켠다.

### Saved ticking areas on Windows BDS 1.26.65.1

Install `fixtures/restart-area` in each of two fresh isolated worlds with cheats and Script API 2.6.0. From the server console run `scriptevent re12:prepare normal` in the first and `scriptevent re12:prepare swap` in the second. Wait for the `prepared` record in each log, stop the server normally and restart the saved world with the pack enabled. The `restart` record includes the first query and first successful block read for each marker. Preparation also records command registration, block-grid and method receiver controls. [Raw results](results/bds-restart-area-1-26-65-1.json)

### Block coordinates and script controls

Enable `fixtures/grid-controls` in a fresh isolated world on Windows BDS 1.26.65.1 with cheats and Script API 2.6.0. Run `scriptevent re12:grid` once from the server console. Collect the GRID_RESULT records through done and repeat in a second fresh world. [Two recorded runs](results/bds-grid-controls-1-26-65-1.json)

### World state and pack isolation

Enable both `fixtures/world-state/primary` and `fixtures/world-state/peer` in a fresh isolated BDS world with cheats. From the server console run `scriptevent re12:state` once. Collect STATE_RESULT records through done and repeat in a second fresh world. The primary pack clears its own test properties. The peer reads independently before and after the clear. [Recorded runs](results/bds-world-state-1-26-65-1.json)

### Windows form layout v1.0.1

Build the standalone [behavior pack](fixtures/form-layout/bp/manifest.json) and [resource pack](fixtures/form-layout/rp/manifest.json) together from the repository root. This fixture keeps the names, UUIDs and dependencies used in the measurement.

```powershell
node --input-type=module -e "import fs from 'node:fs'; import { pack } from './scripts/build-addons.mjs'; const dir='addons/re12-probes/fixtures/form-layout'; fs.writeFileSync('re12-form-layout-1.0.1.mcaddon',pack({id:'form-layout',dir,layout:''}),{flag:'wx'});"
```

In a dedicated Windows Bedrock 1.26.70.3 test world with cheats, enable both packs and run `/scriptevent layoutprobe:open` in player chat. The BP declares stable Script API 2.12.0 and server UI 2.0.0. Check for `[LAYOUT-PROBE] SHOW` in the content log and `LAYOUT READY / ESC` on screen. The fallback body indicates that the custom panel did not route.

At the recorded scale of 4 pixels per GUI unit, both 100-GUI-unit WIDTH tracks retained a 50-unit white segment. In OFFSET, 0 to 0.1 moved the enabled marker by 10 GUI units and left the disabled marker in place. CLIP at 0.25 and 0.75 retained 48px and 16px, respectively, at opposite vertical edges. Ratio 1 had no detected green pixels. Ratio 0 had 52px of detected green against a 64px logical height, with the cause unresolved. The screen showed `JSON UI parse failure: Invalid expression.` and `JSON UI parse failure: The # sign cannot be used without quotes around it`. Neither warning displayed a source path, and attribution remains unverified. [Recorded observations](results/client-form-layout-clipping-1-26-70-3.json)

### Cyan Grip in the main hand

Build the standalone [behavior pack](fixtures/cyan-grip/bp/manifest.json) and [resource pack](fixtures/cyan-grip/rp/manifest.json) together from the repository root.

```powershell
node --input-type=module -e "import fs from 'node:fs'; import { pack } from './scripts/build-addons.mjs'; const dir='addons/re12-probes/fixtures/cyan-grip'; fs.writeFileSync('re12-cyan-grip-1.0.0.mcaddon',pack({id:'cyan-grip',dir,layout:''}),{flag:'wx'});"
```

Import the add-on and enable both packs in a dedicated Windows Bedrock 1.26.70.3 test world with cheats. Run `/give @s handpositive:cyan_grip 1` and select the item in the main hand. On Windows 1.26.70.3, one unenchanted `handpositive:cyan_grip` held in the main hand showed a solid cyan body and a light protrusion in first person and in the front-facing third-person view. The hand was obscured in the rear third-person view, so that view could not be assessed. The content log reported undefined `texture.enchanted` and `material.enchanted` references in `controller.render.item_default`. The warning location showed the item ID and gave no filename. The observation covers ordinary unenchanted rendering of this item.

### RenderPair server registration

Build the standalone [BP](fixtures/renderpair/bp/manifest.json) and [RP](fixtures/renderpair/rp/manifest.json) together from the repository root.

```powershell
node --input-type=module -e "import fs from 'node:fs'; import { pack } from './scripts/build-addons.mjs'; const dir='addons/re12-probes/fixtures/renderpair'; fs.writeFileSync('re12-renderpair-1.0.0.mcaddon',pack({id:'renderpair',dir,layout:''}),{flag:'wx'});"
```

The tested archive was 11,905 bytes with SHA-256 `d80af6898e76d00851f6a7bc3572a9d49e8e5699da443ff37770c0322eb45de8`. The builder writes a new ZIP layout and metadata while preserving member file bytes.

In an isolated Windows BDS 1.26.70.3 world, activate both packs and preload the test chunk. At separate empty coordinates, run `setblock <x> <y> <z> <id>` and `testforblock <x> <y> <z> <id>` with the same coordinates and ID. The server logged the BP 1.0.0 stack entry and placed and read back all five blocks.

| Block ID | Verified position |
| --- | --- |
| `renderpair:uv_keys` | `9 80 8` |
| `renderpair:uv_base` | `10 80 8` |
| `renderpair:cull_a` | `11 80 8` |
| `renderpair:cull_b` | `12 80 8` |
| `renderpair:cull_off` | `13 80 8` |

The RP was linked to the world. This server run measured BP registration and block IDs.

### RenderPair client appearance

In a fresh flat Windows Bedrock 1.26.70.3 world, activate the same RenderPair 1.0.0 BP/RP. Use one cell for the test block and its east neighbor as the second cell. Read both IDs before each capture.

- Compare isolated `uv_keys` and `uv_base` from the same north-east view at the same cell. The observed north/east/top colors were red/blue/gray and gray/gray/gray, respectively.
- Compare `cull_a` beside air, `cull_b`, and another `cull_a`, then compare a no-rule `cull_off` pair. The near east face disappeared only in the `cull_a` pair, where the far outer face stayed visible. Both faces remained visible for the no-rule pair. Score only visible, separable face areas. The lower area stayed outside the captured view.

Restore both cells and the HUD. The observed run restored both cells to air and saved and exited normally. [Client visual receipt](results/client-renderpair-1-26-70-3.json)

### Stair corner connections

Enable the standalone behavior pack in `fixtures/stair-corner-controls` in a new flat Windows BDS 1.26.70.3 world with cheats and stable Script API 2.12.0. Preload the cells with `tickingarea add 8 80 5 39 80 23 cornerprobe true` and run `scriptevent cornerprobe:run` from the server console. The probe runs once and compares air, stone, tagged custom stairs, and vanilla oak stairs. [Recorded server states](results/bds-stair-corner-controls-1-26-70-3.json)

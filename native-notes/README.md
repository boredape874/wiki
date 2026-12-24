# 바이너리 분석 원자료 (`native-notes/`)

위키 사이트(`docs/`)에 싣지 않는 네이티브 클라이언트·BDS 분석의 세부를 모아 둔 폴더다. 함수와 클래스 이름, 주소, 구조체와 vtable 오프셋, 코드를 찾는 데만 쓰인 해시처럼 결론을 재확인하거나 다음 판에서 다시 찾을 때만 필요한 정보가 여기에 있다. 결론과 실용적인 의미는 사이트 페이지에 있고, 각 항목은 짝이 되는 페이지나 시험 팩을 가리킨다.

- Docusaurus는 `docs/`만 빌드하므로 이 폴더는 사이트에 나오지 않는다.
- 판 번호가 붙은 주소·오프셋·해시는 해당 빌드에서만 유효하다.
- `docs/`, `i18n/`, `addons/`, `trials/`, `scripts/` 여러 곳에서 경로를 직접 참조하므로 기존 파일 경로는 옮기지 않고 이 색인으로 분류한다.

## 한눈에 보기

| 분류 | 항목 수 | 주요 대상 빌드 |
| --- | ---: | --- |
| [1. 빌드별 클라이언트·BDS 정적 분석](#1-빌드별-클라이언트bds-정적-분석) | 12 | Windows 1.26.65.1 · 1.26.70.3 · 1.26.71.1, BDS 1.26.70.3 |
| [2. 엔진 내부 · Ore UI · JSON UI · 팩/NBT](#2-엔진-내부--ore-ui--json-ui--팩nbt) | 10 | Android 1.26.52.3, Windows 1.26.x |
| [3. 프로브 · 실측 키트 · 검증 공백](#3-프로브--실측-키트--검증-공백) | 7 | Windows 1.26.70.3 · 1.26.71.1 |
| [4. UI 실측실 · 체크리스트](#4-ui-실측실--체크리스트) | 6 | 실기 측정 계획·후속 확인 |
| [5. 렌더링 · 애니메이션 · 엔티티](#5-렌더링--애니메이션--엔티티) | 3 | Windows 1.26.70.3 · 1.26.71.1 |
| [6. 외부 가이드 대조](#6-외부-가이드-대조) | 1 | BDS 1.26.70.3 · 넷이즈 중국판 대조 |

---

## 1. 빌드별 클라이언트·BDS 정적 분석

### 클라이언트 분석

| 파일 | 빌드 | 짝이 되는 사이트 페이지·내용 |
| --- | --- | --- |
| [client-1-26-65-findings.md](./client-1-26-65-findings.md) | Windows 1.26.65.1 | `docs/json-ui/files-and-definitions.mdx` 1.11절, `docs/ore-ui/overview.mdx`, `docs/scripting/versions-and-beta.mdx`, `docs/basics/manifest.mdx`, `docs/content/functions-and-commands.mdx` 7절, `docs/rendering/` 머티리얼과 Molang 절 |
| [client-1-26-70-findings.md](./client-1-26-70-findings.md) | Windows 1.26.70.3 | `docs/content/entities.mdx` 기본값 차이 표·커스텀 블록 위 스폰·엔더 드래곤·`damage_sensor`·`trail`, `docs/json-ui/input-buttons-toggles.mdx` 상자 칸과 폼 슬라이더, `docs/rendering/attachables-and-items.mdx` 장비 칸과 지도, `docs/server/server-software.mdx` |
| [client-1-26-71-findings.md](./client-1-26-71-findings.md) | Windows 1.26.71.1 | `docs/design/invui/player-inventory-slot-count.mdx` 등 정적 판독 (파티클 수명·충돌 이벤트, 슬롯 수 확인) |

### Windows BDS 1.26.70.3 단일 항목 추적

| 파일 | 내용 |
| --- | --- |
| [bds-1-26-70-block-geometry.md](./bds-1-26-70-block-geometry.md) | 블록 `minecraft:geometry` BP 키 인식과 정적 비교 치수 |
| [bds-1-26-70-dimension-bounds.md](./bds-1-26-70-dimension-bounds.md) | `minecraft:dimension_bounds` 컴포넌트 이름 전달과 타입 테이블 |
| [bds-1-26-70-fill.md](./bds-1-26-70-fill.md) | `/fill` 등록·실행 함수와 32,768(`0x8001` 비교) 볼륨 분기 |
| [bds-1-26-70-molang-property.md](./bds-1-26-70-molang-property.md) | `query.property` 등록과 누락 프로퍼티 진단(`query.has_property` 안내) |
| [bds-1-26-70-molang-time.md](./bds-1-26-70-molang-time.md) | `query.time_of_day` 등록과 콜백 경로 |
| [bds-1-26-70-named-tick.md](./bds-1-26-70-named-tick.md) | named tick 등록 주소와 래퍼 매핑 표 |
| [bds-1-26-70-neighbor-change.md](./bds-1-26-70-neighbor-change.md) | `minecraft:neighbor_change` 컴포넌트 이름 레코드 참조 |
| [bds-1-26-70-player-experience.md](./bds-1-26-70-player-experience.md) | `Player.addExperience` 등록·부호 변환(`cvttsd2si`) 및 음수 전달 경로 |
| [bds-1-26-70-queue-command-target.md](./bds-1-26-70-queue-command-target.md) | `queue_command` 스키마의 `target`·`other` 등록 |

---

## 2. 엔진 내부 · Ore UI · JSON UI · 팩/NBT

| 파일 | 짝이 되는 사이트 페이지·내용 |
| --- | --- |
| [json-ui-engine.md](./json-ui-engine.md) | `docs/internals/json-ui-engine-findings.mdx` |
| [ore-ui-engine.md](./ore-ui-engine.md) | `docs/internals/ore-ui-engine-findings.mdx` |
| [ore-ui-overview.md](./ore-ui-overview.md) | `docs/ore-ui/overview.mdx` |
| [ore-ui-loading-paths.md](./ore-ui-loading-paths.md) | `docs/ore-ui/loading-paths.mdx` |
| [ore-ui-geo-item.md](./ore-ui-geo-item.md) | `docs/ore-ui/geo-item-and-containers.mdx` |
| [ore-ui-ddui-server-guide.md](./ore-ui-ddui-server-guide.md) | `docs/ore-ui/ddui-server-guide.mdx` |
| [structure-renderer.md](./structure-renderer.md) | `docs/design/structure-renderer.mdx` "2. 속성 전체" |
| [ui-input-names.md](./ui-input-names.md) | `docs/design/pack-ui-patterns.mdx` UI 입력 이름 설치본 대조 (2026-12-22) |
| [block-item-definition-nbt.md](./block-item-definition-nbt.md) | `docs/server/custom-items-and-blocks.mdx` "블록·아이템 정의 NBT에서 실측한 것" |
| [pack-access-strategies.md](./pack-access-strategies.md) | `docs/basics/pack-delivery-and-encryption.mdx`, `docs/ore-ui/modifying-pages.mdx`, ALT-11 |

---

## 3. 프로브 · 실측 키트 · 검증 공백

| 파일·폴더 | 짝이 되는 자료·내용 |
| --- | --- |
| [re10-probes-1-26-70.md](./re10-probes-1-26-70.md) | 시험 팩 `addons/re10-probes/README.md` 결과표 (V-01 NPC 대화, V-02 `hasitem`, V-03 책 한도, V-04 `/controlscheme`) |
| [re11-probes-1-26-70.md](./re11-probes-1-26-70.md) | 시험 팩 `addons/re11-probes/README.md` RE11 앵커·크기 바인딩과 실측 대조 |
| [re12-probes-1-26-70.md](./re12-probes-1-26-70.md) | 시험 팩 `addons/re12-probes/README.md` RE12 문자열 식 평가기 코드 대조 |
| [r101-160/](./r101-160/README.md) | `trials/r101-160` 실측 키트의 네이티브 질문 정적 판독 (Windows 1.26.70.3 → 1.26.71.1 매핑) |
| [r161-190/](./r161-190/README.md) | `trials/r161-190` Vibrant Visuals 실측 키트의 네이티브 질문 정적 판독 |
| [runtime-trials-1-26-71/](./runtime-trials-1-26-71/README.md) | `trials/r101-160`, `trials/r161-190` 키트의 Windows 1.26.71.1 PC 실측 결과와 기록표 CSV 사본 |
| [verification-gaps-code/](./verification-gaps-code/README.md) | `main 4d188a18` 검증 공백 중 코드 근거·원자료 대조가 비어 있던 규칙과 시험 항목 판독 |

---

## 4. UI 실측실 · 체크리스트

| 파일 | 짝이 되는 사이트 페이지·내용 |
| --- | --- |
| [field-suite.md](./field-suite.md) | `docs/design/json-ui-performance/field-suite.mdx` UI 실측실 시작 순서와 네이티브 분기표 (`scripts/build-ui-field-kit.mjs`가 번들에 포함) |
| [catalog-lab-checks.md](./catalog-lab-checks.md) | `docs/design/json-ui-performance/catalog-lab.mdx`, `docs/server-ui/hud-and-titles.mdx` 실측 계획 |
| [motion-lab-checks.md](./motion-lab-checks.md) | `docs/design/json-ui-performance/motion-lab.mdx`, `addons/motion-lab/` 게임 실측표 |
| [radar-lab-checks.md](./radar-lab-checks.md) | `docs/design/json-ui-performance/radar-lab.mdx`, `addons/radar-lab/` 실측 순서와 판정 |
| [slot-dock-checks.md](./slot-dock-checks.md) | `docs/design/invui/slot-dock.mdx`, `addons/slot-dock/` 실측과 네이티브 확인 분기 |
| [pack-sample-follow-up.md](./pack-sample-follow-up.md) | 공개 페이지에 반영된 팩 코드 관찰과 이후 게임 시험·네이티브 확인 분리 기록 |

---

## 5. 렌더링 · 애니메이션 · 엔티티

| 폴더 | 짝이 되는 사이트 페이지·팩 |
| --- | --- |
| [render-masks/](./render-masks/findings.md) | `docs/rendering/render-masks.mdx`, `docs/rendering/depth-and-stencil.mdx`, `docs/design/portal-clipping.mdx`, `docs/rendering/materials-and-shaders.mdx` 스텐실·깊이 절, 시험 팩 `addons/entity-clip-plane/` |
| [death-hurt-animation/](./death-hurt-animation/findings.md) | `docs/content/entities.mdx` "사망 기울기, 사망 후 제거, 피격 신호", `docs/rendering/render-controllers.mdx` "색과 틴트" |
| [rider-link/](./rider-link/findings.md) | `docs/content/entities.mdx` "탑승자를 탈것 애니메이션에 맞추기", 시험 팩 `addons/rider-link-kit/` |

---

## 6. 외부 가이드 대조

| 폴더 | 내용 |
| --- | --- |
| [netease-guide/](./netease-guide/tasks-reverse.md) | 넷이즈 중국판 개발 가이드 대조: 리버싱·실측 과제, 식별자 목록, BDS 1.26.70.3 실측 원자료 (`bds-1-26-70/`, `measure-packs/`) |

---

## 새 노트 추가·유지 규칙

1. **경로 보존**: 기존 파일·폴더 이름은 `docs/`, `i18n/`, `addons/`, `trials/`, `scripts/`에서 직접 참조하므로 바꾸지 않는다.
2. **근거 명시**: 분석 대상 OS·빌드 번호와 실행 파일 SHA-256을 문서 상단에 적고, 코드 판독(예측)과 인게임 실측을 구분한다.
3. **색인 동기화**: 새 파일이나 하위 폴더를 추가하면 위 분류표에 함께 등록한다. 여러 소형 파일을 묶는 주제는 하위 폴더 + `README.md` 형태로 둔다.
4. **링크 확인**: 짝이 되는 사이트 페이지·시험 팩 경로를 적을 때는 실제 저장소 상대 경로가 존재하는지 확인한다.

# 다음 AI의 시작점

현재는 준비 단계다. R101~160은 이 폴더의 로컬 연구 번호다. 기존 RE12 R1~100 및 컨테이너 버튼 연구와 섞지 않는다. 이 문서를 읽고 README.md → CASES.md의 해당 카드 → NATIVE.md 순으로 진행한다. 한국어로 보고하고 실제 관측, 송신자 로그, 정적 분석, 예상 결과를 분리한다.

1. 저장소 루트에서 git status -sb와 git log -1을 확인한다. 기존 작업은 보존한다. 기준 main은 05edc4c다. 이후 연구 결과가 들어왔다면 먼저 docs/design/boundary-condition-measurements.mdx, docs/design/json-ui-performance/field-suite.mdx, docs/design/invui, native-notes와 대조한다.
2. README의 재빌드와 검사를 실행한다. 배포본만 받은 경우 SHA256SUMS와 실행기 RT ready, HUD 왼쪽 위 표식을 먼저 확인한다. 한 월드에는 한 쌍만 적용한다. 실제 플레이 월드, 상용 서버, 전역 팩 설정을 수정하지 않는다.
3. 첫 회차는 PC에서 101A/B, 107A/B, 103B, 109B, 126A/B 순서다. 터치 기기가 있으면 131A/B → 139A/B → 140A/C/D → 141B → 154A/B 순서다. 139B가 실패해도 기본 말줄임표와 131B가 모두 정상인지 먼저 확인한다. 105는 실존 지도 ID, 106은 지도 업데이트가 가능한 호스트, 121·122·123은 두 클라이언트가 필요하다.
4. 원본 runs.csv는 보존하고 결과 복사본에 기록한다. 증거 파일은 run ID 기준으로 분리한다. 실패 대조군·다른 API 버전·입력 장치 없음은 hold다. pending을 통과로 치환하지 않는다. 한 결과로 다른 플랫폼 전체를 일반화하지 않는다.
5. 새 결과의 재현 조건, 반례, 아직 모르는 사항을 인계한다. 검증된 구현만 관련 한영 문서에 통합한다. 미측정 가설을 공개 규칙으로 승격하지 않는다. 요청이 없는 배포 및 원격 병합은 하지 않는다.

## 소스 지도

- trials/r101-160/cases.txt 한 줄이 하나의 실험이다. ID, 팩, 제목, A, B, 절차, 지표, 예상, 네이티브 분기를 | 로 구분한다. CASES.md와 CSV는 build.mjs가 생성한다.
- runtime/main.js는 실행·종료와 로깅, runtime/model.js는 순수 비교식이다. 키트별 동작은 runtime/그룹명.js에 있다. build.mjs가 GROUP과 config.js를 패키징 시 결정한다.
- ui.mjs는 화면, entities.mjs는 렌더링·상호작용 표적을 생성한다. 기존 addons/hud-bus와 addons/virtual-list의 원본을 읽고 수정하지 않는다.
- mapprobe는 R106용 Go 송신 어댑터다. 일반 BP가 임의 픽셀 패킷을 직접 보낼 수 있다고 가정하지 않는다. report.mjs는 수기 실측 CSV와 선택적인 Content Log를 읽는다.
- 같은 폴더의 verify.mjs로 생성물을 검사하고 replay.mjs로 BP 명령 분기와 종료를 확인한다. 기본 CSV 139조건×3회가 모두 pending이어야 새 시험지다. 외부 도구나 실기 없이 완료되는 검사는 클라이언트 동작의 증거가 아니다.

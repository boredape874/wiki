# 실측 팩 소스

`../results-measure.md`의 실측에 쓴 팩을 만드는 소스다. 완성된 팩은 넣지 않았다.

- `kit.mjs <cases/ne-N.mjs> <development_resource_packs 안의 출력 폴더> <팩 이름>`을 Node로 돌리면 리소스 팩을 쓰고, 행동 팩이 있는 사례는 이웃 폴더 `development_behavior_packs`에 같은 이름으로 쓴다.
- `cases/ne-N.steps.mjs`는 게임에 보낸 명령, 키, 촬영 순서다. `call`은 게임을 조작하는 MCP 도구 호출이라 이 폴더만으로는 돌지 않는다. 손으로 할 때는 안의 명령을 순서대로 친다.
- `ne-world.mjs`를 쓰는 사례는 환경 변수 `VANILLA_PLAYER_ENTITY`에 바닐라 `player.entity.json` 경로를 준다. 투구 변수를 눈으로 보려고 여기에 표시용 상자 두 개를 더한다.
- `ne-15`와 `ne-16`은 월드에 들어갈 때 게임이 꺼진다(M-N10).
- `shots/`의 사진은 잘라 붙인 것이고, `m-n15-two-controllers.png`는 계정 값이 나온 로그 한 줄을 가렸다. `logs/`는 결과에 인용한 줄만 뽑은 것이다.

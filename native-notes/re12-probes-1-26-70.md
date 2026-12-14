# RE12 식 평가기 코드 대조

대상: Windows 1.26.70.3 PE, SHA-256 `5c4e95001e6c63124f01c3dd0c45e2c740ea06c8303efe7a86cd2dc3a573efe2`. [실측 결과](../addons/re12-probes/README.md).

- 문자열이 포함된 `+`의 왼쪽→오른쪽 결합 경로는 `0x140da4e90`(NB-733), 결과 재분류는 `0x140da1d10`(NB-737)이다. `tail + 0`과 `0 + tail`의 서로 다른 비교 표지가 실제 HUD에서 둘 다 켜졌다.
- 문자열 정밀도 형식은 `0x140da4e90`의 곱셈 경로와 `0x140dd9570`(NB-735)에 연결된다. 왼쪽이 포맷인 표지와, 오른쪽에 포맷을 두었을 때 포맷 문자열이 남는 표지를 각각 확인했다.
- 숫자로 시작하는 `#7meter`는 인게임에서 `#meter`와 구분했다. 이 관측을 허용되는 모든 속성 이름 문법으로 확대하지 않았다.
- 명령과 Script API 결과는 전용 월드 실측이다. 이 기록은 그 서버 측 구현을 새로 역컴파일했다는 뜻이 아니다.

## 1.0.2 Script API 대조

- `Container.getItem` 등록 코드는 `0x14b7e45a0`에 있다. `0x14b836780`의 디스패처가 인자 하나를 받고 슬롯 번호를 읽어 수신 객체의 가상 메서드(`+0x30`)를 호출한다. 반환 타입 해시 `0xe2f3fb9b`는 선택적 `ScriptItemStack` 핸들이 들어 있는 결과 타입과 일치한다.
- 이 경로만으로는 `ItemStack`의 복사 여부를 알 수 없다. 인게임에서는 가져온 객체의 수량과 이름을 바꿔도 슬롯에 적용되지 않았고, `setItem` 뒤에 반영됐다. [1.0.2 실측값](../addons/re12-probes/results/windows-1-26-70-3-runtime.json).

- `MolangVariableMap`의 이름 등록 루틴(`0x14f7cdae0`–`0x14f7d492a`)에서 `setColorRGB`(`0x14f7ce58e`), `setColorRGBA`(`0x14f7cf297`), `setSpeedAndDirection`(`0x14f7cf932`), `setVector3`(`0x14f7d07e6`), `setFloat`(`0x14f7d0dfd`)를 확인했다. 주소는 1.26.70.3의 이름 조립 지점이다. 인게임에서는 `setRGBA`가 `undefined`였다. 이 결과는 메서드 노출 범위만 확인하며 입력 범위나 실제 렌더링 정확도를 보장하지 않는다.

- 엔티티 속성은 네이티브 반환 경로가 다르다. 공통 등록 함수 `0x14bf4ccd0`에서 `id`(`0x14bfd1500`)와 `typeId`(`0x14bfd1a00`)의 getter는 문자열을, `isValid`(`0x14c031060`)는 bool을 반환한다. `location`(`0x14bfd4ec0`)은 위치 또는 무효 엔티티 오류를 담는 결과를 반환한다. 제거 후 실제 읽기 결과는 1.0.2 실측 기록에 따로 남겼다. 이 경로를 분석하지 않은 속성까지 일반화하지 않는다.

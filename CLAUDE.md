# Task Matter — jinpark 협업 가이드

## 작업을 시작할 때

1. `git status -sb`로 현재 브랜치와 사용자의 미커밋 변경을 확인한다.
2. [HANDOFF.md](HANDOFF.md)의 첫 섹션에서 최신 결정과 미검증 항목을 읽는다. 아래의 이전 인수인계와 충돌하면 최신 섹션을 따른다.
3. 이 문서는 `jinpark`의 원형 플레이어와 공유 렌더러에 적용한다. 다른 브랜치에서 UI를 옮길 때는 대상 브랜치의 렌더링 구조를 먼저 확인한다.

## UI 병합 시 보존할 동작

- `main`의 `11cbb4a`는 WebGL 2 지원 여부에 따라 렌더러를 선택했다. `jinpark`는 노트북과 파이에서 **Three.js r160과 WebGL 1만** 사용한다. UI를 가져올 때 `getContext('webgl2')` 검사, `matter-core-pi.js` 로더, 별도 파이 빌드를 복원하지 않는다.
- 기본과 경량 모드는 모두 `/matter-core.js`를 로드한다. `/play`는 물리 유리와 입체 연기, `/play?pi=1&compat=1`은 표면 반사와 연기 단면을 사용한다. 경량 효과를 기본 모드에 일괄 적용하지 않는다.
- 메인 도형은 WebGL 캔버스에 직접 표시한다. 매 프레임 `readPixels`로 읽거나 2D 캔버스에 복사하지 않는다. 가변 해상도와 `stats=1` 표시를 유지한다.
- UI 변경 후에는 독립 데모 시작, 휴대폰 도형 설정 동기화, 전시 모드 진입·종료와 연결 코드 유지도 확인한다.

## 수정 위치와 빌드

| 변경 대상 | 먼저 수정할 소스 |
| --- | --- |
| 원형 화면, 모드 선택, 해상도, 연결 | `build/device/device.src.html` |
| 재질, 연기, 반사광, 메시 | `build/parts/renderer.js` |
| WebGL 1 컨텍스트, 굴절 샘플링 | `build/parts/webgl1.js` |
| 휴대폰 UI와 도형 키트 | `build/app/planner.src.html`, `build/app/tasks.src.html`, `build/app/shapekit.js` |
| 로컬 플레이어가 제공하는 파일 | `build/device/preview.py`의 `ROUTES` |

저장소 루트에서 아래 순서로 빌드한다. 기기 빌드는 생성된 `planner.html`에서 도형 키트를 가져온다. 병합 충돌은 소스에서 해결하고 생성물을 다시 만든다.

```sh
python3 build/parts/build.py build/base.html task-matter-deploy/index.html
python3 build/app/build.py
python3 build/device/build.py
git diff --check
```

관련 소스와 생성물을 같은 커밋에 담는다. `output/`의 로컬 측정 파일과 브라우저 프로필은 제외한다.

## 검증과 완료 보고

1. 브라우저에서 저장소의 `build/tests/webgl1.html` 파일을 직접 열고 주소 끝에 `?device`, `?device&pi=1`을 각각 붙인다. 두 경우 모두 WebGL 2 요청을 차단한 상태에서 **PASS**가 표시돼야 한다.
2. `python3 build/device/preview.py` 실행 후 [기본](http://127.0.0.1:8000/play?stats=1)과 [경량](http://127.0.0.1:8000/play?pi=1&compat=1&stats=1)에서 중앙을 누르고 도형 전환과 애니메이션을 확인한다. 이 서버는 테스트 HTML이나 계정 API를 제공하지 않는다.
3. 휴대폰 연결과 `/expo`는 Vercel Preview에서 확인한다. 파이 측정은 [기기 가이드](build/device/README.md)를 따른다.
4. 보고할 때 노트북, 파이 SwiftShader, 파이 VC4 결과를 구분한다. 테스트하지 못한 환경은 미검증으로 남긴다. 셰이더 실패 시 첫 오류와 해당 셰이더 이름을 기록한다.

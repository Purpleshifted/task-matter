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

## VC4에서 유지할 조건 (S14, 2026-12-14)

파이 Chromium 156의 Broadcom VC4 V3D 2.1에서 `Full` 시작 화면을 검증했다. 마지막 표본은 192px에서 31.0 FPS였다. 이를 평균 FPS나 모든 과업의 성능 기준으로 사용하지 않는다. 사용자가 화면 흐림과 끊김을 보고했다. 다음 최적화에서는 실제 캔버스 폭과 프레임 간격의 95백분위도 함께 비교한다. 초기 지연과 전체 표본은 [HANDOFF.md](HANDOFF.md)에 있다.

- **물리 재질** — `build/parts/webgl1.js`의 `installTransmissionSampling`은 `lights_physical_fragment`도 수정한다. `GL_OES_standard_derivatives`가 없으면 `dFdx`, `dFdy`를 컴파일하지 않고 `geometryRoughness`만 0으로 둔다. 기본 거칠기, 투과, 굴절은 유지한다. 새 셰이더도 미분 함수가 필요한지 확인한다.
- **연기와 입자** — `prepareSmokeProgram`의 프로그램 재사용과 `preparePlayerScene`의 첫 그리기 전 컴파일을 유지한다. 24³ 연기 텍스처의 RG와 BA는 이웃한 두 단면이다. 텍스처 생성과 샘플링을 함께 수정한다.
- **버퍼** — 기기에서는 단일 색상 타깃과 깊이·스텐실 버퍼를 사용한다. `build/parts/build.py`는 r160 내부 굴절 버퍼에 8비트 선형 필터를 적용하고 밉맵 생성을 끈다. 엔진 변경으로 패턴 검사가 실패하면 해당 코드와 상수를 다시 대조한다.
- **오류 대응** — 기본 모드를 Lite로 자동 전환하지 않는다. 컨텍스트 손실 후 표시된 셰이더 이름만으로 원인을 단정하지 않는다. 먼저 아래 로컬 진단으로 최초 실패와 컨텍스트 상태를 확인한다.

## 수정 위치와 빌드

| 변경 대상 | 먼저 수정할 소스 |
| --- | --- |
| 원형 화면, 모드 선택, 해상도, 연결 | `build/device/device.src.html` |
| 재질, 연기, 반사광, 메시 | `build/parts/renderer.js` |
| WebGL 1 컨텍스트, 굴절 샘플링 | `build/parts/webgl1.js` |
| 기기용 굴절 버퍼 빌드 패치 | `build/parts/build.py` |
| 휴대폰 UI와 도형 키트 | `build/app/planner.src.html`, `build/app/tasks.src.html`, `build/app/shapekit.js` |
| 로컬 플레이어가 제공하는 파일 | `build/device/preview.py`의 `ROUTES` |
| 자동 갱신, 셰이더 진단과 회귀 테스트 | `build/device/diagnose.js`, `build/tests/webgl1.html` |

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
3. [기기 가이드](build/device/README.md)에 따라 `python3 build/device/preview.py --bind PC_IP --port 8000 --diagnose`로 실행한다. `PC_IP`를 노트북 IPv4로 바꾸고 파이에서 `http://PC_IP:8000/play?stats=1`을 연다. 같은 빌드의 파이 로그를 노트북 로그와 구분한다.
4. `context`에서 GPU를 확인한다. `link`에서 MatterSmokeAtlas, MatterComposite, MatterSmokeSpeck, MatterSurface의 `vs`, `fs`, `link`가 모두 `ok`인지 본다. `frame`에서 Full, `lost=False`, 증가하는 `draws`와 FPS를 확인한다. `draws`는 그리기 호출 수다. 실패하면 `fresh-base`와 `fresh-same`을 비교하고 `creation` 차단 여부도 확인한다.
5. 휴대폰 연결과 `/expo`는 Vercel Preview에서 확인한다. 노트북, 파이 SwiftShader, 파이 VC4 결과를 구분하고 테스트하지 못한 환경과 과업은 미검증으로 남긴다.

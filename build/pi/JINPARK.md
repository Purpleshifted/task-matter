# Raspberry Pi player on main: 박진's jinpark rules

This folder brings the round player's WebGL 1 work from the `jinpark` branch (박진, up to 62ef221, 2026-12-15 "task37") onto main.
**Read this before touching anything the Pi draws: shaders, materials, the insides, /play, /device.** Shaders that run on a laptop
very often do not compile in the Pi's browser (VC4, WebGL 1, GLSL ES 1.00, often no OES_standard_derivatives).

## How main differs from jinpark

| | jinpark | main |
|---|---|---|
| Engine for the lab, app, planner, /tasks | three r160, WebGL 1 everywhere (`matter-core.js`) | three r187, WebGL 2 (`matter-core.js`), unchanged |
| Engine for the round player | same `matter-core.js` | `matter-core-pi.js`, built by `build/pi/build.py` from main's `matter-core.js` + `three-r160.min.js` + `webgl1.js` + `swaps.json` |
| Who gets the Pi engine | everyone | `/device` and `/play` on a Raspberry Pi (Linux ARM user agent), where WebGL 2 is missing, or with `?gl1=1` (full WebGL 1 player) / `?pi=1` (lightweight player). `?pi=0` forces the full renderer. `window.TM_PI` says which one loaded |
| `build/parts/webgl1.js` | source | `build/pi/webgl1.js` (+ a flat-shading guard when derivatives are missing) |
| `build/parts/renderer.js`, `look.js` jinpark edits | in the source | as `build/pi/swaps.json` (each swap must match exactly once; the build stops otherwise) |
| r160 refraction buffer patches (`parts/build.py` step 5) | in `build/parts/build.py` | in `build/pi/build.py` |
| Shape kit `readLinear` | always 8-bit | float on WebGL 2, 8-bit on WebGL 1 |
| Kiosk URL (`pi/setup.sh`) | `/play` | `/play?gl1=1` (SwiftShader offers WebGL 2, so the page is told) |

When this was made, `matter-core-pi.js` was byte-identical to jinpark 62ef221's `matter-core.js`.

## Build and check (main)

```sh
python3 build/parts/build.py build/base.html task-matter-deploy/index.html   # lab + matter-core.js
python3 build/pi/build.py                                                    # matter-core-pi.js (always after the line above)
python3 build/app/build.py
python3 build/device/build.py
```

Then open `build/tests/webgl1.html` (it loads `matter-core-pi.js` with WebGL 2 blocked) with `?device&vc4&no-half-float`, `?device`,
`?device&pi=1`, and also `?device&vc4&no-half-float&no-derivatives`: all must say PASS. The cases include what the lab makes now
(material by burden: pearl, ceramic, flock, cobalt, frost, jelly, velvet, moss, thorn; insides none, glow, beads; disc stacks, ring
chains, clusters, capsule rows). The local player: `python3 build/device/preview.py`, then `http://127.0.0.1:8000/play?gl1=1&stats=1`
(full WebGL 1) and `/play?pi=1&compat=1&stats=1` (lightweight). Pi logs: see build/device/README.md (`--diagnose`).

## Same blobs everywhere (2026-12-15)

The Pi draws tasks with the same shape rule as the lab and the phone (TMBlob in matter-core; never fork it for the Pi). The example
person's tasks are no longer swapped to clear glass with an old inside on the device: they are drawn from their own lab record, like
the lab and the phone. A shader or material the lab adds must be checked with the tests above before it reaches the Pi.

---

The rest is 박진's guide and latest handoff, copied from jinpark as they were (paths are jinpark's; map them with the table above).

## Task Matter — jinpark 협업 가이드

### task37 과업 전환 (2026-12-15)

단독 VC4 Full 데모의 다음 과업은 Worker에서 448×448로 미리 그린다. 기존 가변 해상도는 연결 과업 등 기존 경로에 적용한다. `taskWorker`와 `liveFit`은 함수 소스가 Worker에 복사되므로 DOM이나 외부 지역 변수를 참조하지 않는다. `lwFrame`은 양쪽 경로가 공유한다. Worker 오류와 첫 표시 지연은 [HANDOFF.md](HANDOFF.md)의 진단 절차를 따른다.

### 작업을 시작할 때

1. `git status -sb`로 현재 브랜치와 사용자의 미커밋 변경을 확인한다.
2. [HANDOFF.md](HANDOFF.md)의 첫 섹션에서 최신 결정과 미검증 항목을 읽는다. 아래의 이전 인수인계와 충돌하면 최신 섹션을 따른다.
3. 이 문서는 `jinpark`의 원형 플레이어와 공유 렌더러에 적용한다. 다른 브랜치에서 UI를 옮길 때는 대상 브랜치의 렌더링 구조를 먼저 확인한다.

### UI 병합 시 보존할 동작

- `main`의 `11cbb4a`는 WebGL 2 지원 여부에 따라 렌더러를 선택했다. `jinpark`는 노트북과 파이에서 **Three.js r160과 WebGL 1만** 사용한다. UI를 가져올 때 `getContext('webgl2')` 검사, `matter-core-pi.js` 로더, 별도 파이 빌드를 복원하지 않는다.
- 기본과 경량 모드는 모두 `/matter-core.js`를 로드한다. `/play`는 물리 유리와 입체 연기, `/play?pi=1&compat=1`은 표면 반사와 연기 단면을 사용한다. 경량 효과를 기본 모드에 일괄 적용하지 않는다.
- **VC4 Full에서는 표시 캔버스를 분리한다.** WebGL 1에서 그리기를 마친 뒤 `globalCompositeOperation = "copy"`로 한 번 복사한다. 표시 캔버스를 먼저 지우거나 일반 재생 루프에서 동기 `readPixels`를 호출하지 않는다. 다른 기기와 Lite에서는 WebGL 캔버스에 직접 표시한다.
- UI 변경 후에는 독립 데모 시작, 휴대폰 도형 설정 동기화, 전시 모드 진입·종료와 연결 코드 유지도 확인한다.

### VC4에서 유지할 조건 (2026-12-14)

파이 VC4에서 화면이 비어 있어도 약 41 FPS가 기록된 적이 있다. `--diagnose`의 시작 화면 `canvas` 로그에서 `lit`가 0인지 먼저 보고 실제 화면에 움직이는 도형이 보이는지 확인한다. 그 후 `cadence`를 비교한다. [HANDOFF.md](HANDOFF.md)에 실측 조건이 있다.

- **표시** — VC4 Full의 `#live`는 2D 캔버스다. WebGL 상태는 원본 렌더러에서 확인한다. `preserveDrawingBuffer: true`, `MatterComposite`와 표시용 컨텍스트의 `desynchronized`, `willReadFrequently`를 보존한다. 직접 표시로 되돌리면 깜빡임이 재발할 수 있다.
- **화질** — `smoke36` 시작 화면은 448×448, 굴절 버퍼는 384×384다. 과업은 가변 해상도를 사용한다. 카메라 확대와 CSS 축소를 함께 변경한다. `edgeStep`은 시작 화면에서 원본 텍스처 한 픽셀 폭이다. 변형 도중 위아래가 잘리지 않는지 확인한다.
- **성능** — VC4 Full 시작 화면에서 약 1분씩 두 번 측정한 평균은 31.1 FPS와 39.5 FPS였다. 연기 입자 12개를 한 메시로 그리고 유리에 완전히 감싸진 내부 물체의 중복 그리기를 생략한다. `tmEnclosed` 조건을 변경할 때는 외부 물체, 절단면, 배경과 그림자가 누락되지 않는지 확인한다.

- **물리 재질** — `build/parts/webgl1.js`의 `installTransmissionSampling`은 `lights_physical_fragment`도 수정한다. `GL_OES_standard_derivatives`가 없으면 `dFdx`, `dFdy`를 컴파일하지 않고 `geometryRoughness`만 0으로 둔다. 기본 거칠기, 투과, 굴절은 유지한다. 새 셰이더도 미분 함수가 필요한지 확인한다.
- **연기와 입자** — `prepareSmokeProgram`의 프로그램 재사용과 `preparePlayerScene`의 첫 그리기 전 컴파일을 유지한다. 24³ 연기 텍스처의 RG와 BA는 이웃한 두 단면이다. 텍스처 생성과 샘플링을 함께 수정한다.
- **버퍼** — 기기에서는 단일 색상 타깃과 깊이·스텐실 버퍼를 사용한다. `build/parts/build.py`는 r160 내부 굴절 버퍼에 8비트 선형 필터를 적용하고 밉맵 생성을 끈다. 엔진 변경으로 패턴 검사가 실패하면 해당 코드와 상수를 다시 대조한다.
- **오류 대응** — 기본 모드를 Lite로 자동 전환하지 않는다. 컨텍스트 손실 후 표시된 셰이더 이름만으로 원인을 단정하지 않는다. 먼저 아래 로컬 진단으로 최초 실패와 컨텍스트 상태를 확인한다.

### 수정 위치와 빌드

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

### 검증과 완료 보고

1. 브라우저에서 `build/tests/webgl1.html`을 열고 `?device&vc4&no-half-float`, `?device`, `?device&pi=1` 세 경우를 실행한다. WebGL 2 요청을 차단한 상태에서 모두 **PASS**여야 한다. 첫 경우는 VC4 셰이더를 선택하는 테스트이며 드라이버와 화면 출력은 파이에서 검증한다.
2. `python3 build/device/preview.py` 실행 후 [기본](http://127.0.0.1:8000/play?stats=1)과 [경량](http://127.0.0.1:8000/play?pi=1&compat=1&stats=1)에서 중앙을 누르고 도형 전환과 애니메이션을 확인한다. 이 서버는 테스트 HTML이나 계정 API를 제공하지 않는다.
3. [기기 가이드](build/device/README.md)에 따라 `python3 build/device/preview.py --bind PC_IP --port 8000 --diagnose`로 실행한다. `PC_IP`를 노트북 IPv4로 바꾸고 파이에서 `http://PC_IP:8000/play?stats=1`을 연다. 같은 빌드의 파이 로그를 노트북 로그와 구분한다.
4. `context`에서 GPU를 확인한다. `link`에서 MatterSmokeAtlas, MatterComposite, MatterSmokeSpeck, MatterSurface의 `vs`, `fs`, `link`가 모두 `ok`인지 본다. `frame`에서 Full, `lost=False`, 증가하는 `draws`와 FPS를 확인한다. `draws`는 그리기 호출 수다. 실패하면 `fresh-base`와 `fresh-same`을 비교하고 `creation` 차단 여부도 확인한다.
5. 휴대폰 연결과 `/expo`는 Vercel Preview에서 확인한다. 노트북, 파이 SwiftShader, 파이 VC4 결과를 구분하고 테스트하지 못한 환경과 과업은 미검증으로 남긴다.


## jinpark HANDOFF (latest sections)

### 2026-12-15 · main PR #46 병합과 VC4 과업 전환 (task37)

- `4d130fe`에서 `origin/main`의 `a289e70`까지 병합했다. 전시 모드, 영문 UI, 일반 화면 해상도 변경을 포함한다. 파이는 r160 WebGL 1과 기존 시작 화면 설정을 유지한다.
- 단독 `/play`의 VC4 Full lab 모드에서만 홈 화면과 동시에 다음 데모 하나를 준비한다. Worker는 같은 `matter-core.js`와 `liveFit`을 사용한다. 홈 렌더러는 유지하고 과업은 별도 WebGL 1 컨텍스트에서 그린다. 표시용 2D 캔버스에는 완성된 448×448 프레임만 복사한다. 대기 중에는 첫 프레임만 보관한다. 시작 전에 터치하면 이름을 먼저 표시한다.
- `--diagnose`로 실행하고 파이에서 `/play?stats=1`을 연다. `task-ready`는 준비 시간, `task-present`의 `ready` 또는 `pending`은 준비 여부와 데모 시작 처리부터 첫 복사까지의 시간이다. 터치 센서 및 디스플레이 지연은 포함하지 않는다. 과업 FPS는 `cadence`의 `task`로 판단한다. 메인 컨텍스트의 draws는 Worker 그리기를 포함하지 않는다.
- Worker 생성, VC4 확인, 셰이더, 컨텍스트 오류 또는 준비 30초 초과 시 기존 WebGL 1 경로를 사용한다. 연결 코드로 받은 과업, Lite, 동작 줄이기에는 미리 준비를 적용하지 않는다.
- 노트북 Chrome에서 WebGL 1 회귀 검사 3종 통과, 시작 자세 80개 중 빈 화면과 잘림 모두 0건. 소프트웨어 렌더링 중 과업 30 FPS 미달. 이전 파이 측정값을 이번 빌드의 결과로 인용하지 않는다. 실기기에서 준비 중과 준비 후 각각 한 번 터치하고 과업 60초, 종료 후 홈 복귀, 유리·연기와 깜빡임을 확인해야 한다.

### jinpark 원형 플레이어 (2026-12-14)

Claude로 작업을 이어갈 때는 [CLAUDE.md](CLAUDE.md)의 소스 경로와 검증 순서를 사용하세요. 아래의 이전 인수인계는 당시 상태를 기록한 자료입니다.

`0d73a9f`에서 동료의 `main`(`11cbb4a`, PR #44까지)을 병합했습니다. 전시 모드, 라즈베리파이 화면 버튼, 휴대폰의 도형 설정 동기화, 사이트에서 직접 제공하는 Three.js 모듈과 QR 라이브러리를 반영했습니다. `075a1d6`에서 유리와 연기 표현 및 렌더링 비용을 개선했습니다.

#### VC4 표시 및 성능 (smoke36, 2026-12-14)

Chromium 156, Broadcom VC4 V3D 2.1, WebGL 1 Full, 로컬 `/play?stats=1` 시작 화면에서 측정했습니다. 두 실행 모두 출력 폭은 448px로 유지됐고 네 셰이더가 링크됐습니다. 컨텍스트 손실은 기록되지 않았습니다.

| 실행 | 5초씩 12구간 평균 | 첫 구간 제외 평균 | 첫 구간 제외 80ms 이상 지연 |
| --- | ---: | ---: | ---: |
| 1차 | 31.1 FPS | 31.5 FPS | 1,744회 중 3회 |
| 2차 | 39.5 FPS | 39.8 FPS | 2,196회 중 1회 |

`--diagnose` 로그의 `open`마다 실행을 나누고 같은 기기와 빌드에서 `cadence`의 `name=start`만 집계했습니다. 앱의 렌더 간격이며 LCD의 실제 표시 속도는 별도로 확인해야 합니다. 두 실행의 차이가 생긴 원인은 확인되지 않았습니다.

- 굴절 버퍼가 256px로 내림 처리되던 문제를 수정해 384px로 맞췄습니다. 가장자리와 검은 배경이 만나는 곳에서만 주변 네 픽셀을 섞습니다.
- WebGL 1 원본과 2D 표시 캔버스를 분리해 완성된 프레임을 한 번에 복사합니다. 사용자는 분리 후 깜빡임이 사라진 것을 확인했습니다. 표시 대기 방식 변경 뒤에도 깜빡임이 없다는 피드백을 받았고, 이후 선명도를 높이기 위해 해상도를 올렸습니다. 최종 화질에 대한 사용자 확인은 남아 있습니다.
- 시작 화면의 카메라 확대와 CSS 축소를 역비율로 맞춰 화면상 도형 크기를 유지합니다. 1.34는 80개 표본 중 24개에서 잘렸습니다. 기본값은 1.14이며 표시 픽셀과 일치시킬 수 있으면 1~1.15 범위에서 조정합니다. 최종 테스트에서는 1.1484와 가장자리 필터를 적용한 뒤 노트북 Chrome에서 VC4 셰이더를 선택해 40초 분량 80개 표본을 검사했고 빈 프레임과 잘림은 0개, 최소 여백은 9px였습니다. 실제 VC4 드라이버를 모사하는 검사는 아닙니다.
- 내부가 유리에 완전히 감싸진 경우에만 중복 그리기를 생략합니다. 시작 화면은 프레임당 6회에서 4회로 줄었습니다. 전환 중인 과업은 별도 검증이 필요합니다. 중간 버전에서 한 과업은 약 24 FPS였고 첫 전환 중 6.1초 지연이 있었습니다.
- 노트북 Chrome에서 `build/tests/webgl1.html`에 `?device&vc4&no-half-float`, `?device`, `?device&pi=1`을 각각 붙여 실행했고 모두 PASS였습니다.

#### 이전 VC4 수정 (smoke29, 2026-12-14)

- `MatterSurface`가 링크된 뒤에도 유리 그리기 전후 중앙 행의 구간별 최댓값이 동일한 경우가 있었습니다. 연기만 그려져도 `lit`는 0보다 클 수 있습니다. `--diagnose`의 `/play?stats=1&scan=1`에서 MatterSmokeSpeck, MatterSurface, MatterComposite를 비교하세요.
- VC4는 물리 재질의 굴절을 뷰 공간에서 계산합니다. 선택된 무늬만 컴파일하고 정면의 반사광을 줄입니다. Three.js r160은 clear alpha가 1 미만이면 굴절 버퍼를 흰색으로 지우므로 1을 유지하고 마지막 합성에서만 투명도를 출력합니다.
- 시작 화면은 투영된 구의 지름을 기준으로 배치합니다. VC4 Full은 384px로 고정합니다. 48프레임 검사에서 중앙 행의 밝은 픽셀은 168~197개, 평균 밝기는 73~79였습니다. 안정 구간 약 15~16 FPS입니다. 이 검사는 최종 디스플레이를 측정하지 않습니다.

#### 빈 화면 회귀와 수정 (2026-12-14)

같은 VC4 기기의 로컬 `/play?stats=1`에서 WebGL 1 Full 시작 화면을 약 1분간 측정했습니다. `--diagnose`의 `cadence`는 앱이 그리는 간격을 기록합니다.

- 변경 전 재측정에서 안정 구간은 256px, 약 21 FPS, 프레임당 그리기 28회였습니다. 아래 S14의 순간 표본과 구분하세요.
- 초기 최적화 버전에서 약 41 FPS가 나왔지만 사용자가 빈 화면을 보고했고, 파이 시작 화면 중앙 행에서 `lit=0/384`와 `lit=0/192`를 확인했습니다. GL 오류는 0이었습니다. 이 수치를 정상 렌더링 성능으로 사용하지 마세요.
- `smoke21`에서 화면 버퍼 보존, 기존 굴절 샘플링, 내부 물체 그리기와 `MatterComposite`를 복원했습니다. 구 메시 재사용과 입자 일괄 처리는 유지했습니다. VC4에서 사용자가 도형 전체의 깜빡임을 보고했습니다. 224px 시작 화면에서 연속 48프레임 모두 중앙 행에 밝은 픽셀이 41~55개 있었습니다. 동기 읽기가 포함된 진단이므로 실제 표시까지 보장하지 않습니다. 과업 전환 중 한 번 3.39초 지연이 있었습니다.

#### 이전 파이 실측 (S14, 2026-12-14)

Chromium 156, ANGLE Broadcom VC4 V3D 2.1, OpenGL ES 2.0에서 로컬 `/play?stats=1`의 기본 시작 화면을 확인했습니다. MatterSmokeAtlas, MatterSmokeSpeck, MatterSurface, MatterComposite의 정점·프래그먼트 컴파일과 링크가 모두 성공했습니다. 첫 그리기의 GL 오류 코드는 0이었습니다.

| 진단 표본 | 모드 | 캔버스 폭 | FPS | 누적 그리기 호출 | 컨텍스트 손실 |
| --- | --- | ---: | ---: | ---: | --- |
| 첫 표본 | Full | 192px | 0.2 | 84 | 없음 |
| 두 번째 | Full | 192px | 16.8 | 896 | 없음 |
| 마지막 | Full | 192px | 31.0 | 12,348 | 없음 |

진단 스크립트는 컨텍스트 생성 후 4초, 12초, 25초에 표본을 요청합니다. 초기화가 길어지면 기록이 늦어질 수 있습니다. FPS는 메인 도형의 최근 렌더 루프 속도입니다. 시작 지연, 복잡한 과업의 전환 비용, 장시간 안정성을 별도로 측정하세요.

- S9~S12에서는 컨텍스트 손실과 함께 연기·입자 오류가 나타났습니다. S12에서 동일한 입자 셰이더가 새 컨텍스트에서는 성공했습니다. S13에서 단일 색상 타깃과 깊이·스텐실 설정을 적용한 뒤 컨텍스트가 유지됐고, MatterSurface의 `dFdx`와 `dFdy` 오류를 재현했습니다. 초기 컨텍스트 손실의 단일 원인은 확정하지 못했습니다.
- S14에서 `OES_standard_derivatives`가 없는 기기의 물리 재질은 법선 변화량에 따른 추가 거칠기만 0으로 설정합니다. 원본 재질의 거칠기와 유리 굴절을 유지합니다.
- 연기 텍스처 RG에는 현재 단면, BA에는 다음 단면을 저장합니다. 연기 프로그램은 미리 컴파일하고 재사용합니다. 기기용 입자는 정점에서 빛을 계산합니다. 기기용 굴절 버퍼는 8비트 선형 필터를 씁니다. 기본 모드에서 자동 전환하지 않습니다.
- [로컬 진단](build/device/README.md)을 켜면 파이의 실제 셰이더 로그와 FPS를 노트북에서 확인할 수 있습니다. 아래의 이전 측정값은 S4 이전 노트북 수치입니다.

#### 다음 병합에서 유지할 동작

- `/play`는 WebGL 1 기본 모드로 열립니다. 파이에서도 경량 모드는 명시적으로 선택합니다. 두 모드 모두 Three.js r160을 사용하며 WebGL 2 지원 여부를 묻지 않습니다.
- 기본 모드는 물리 유리 굴절과 2단계 연기 샘플링을 사용합니다. 경량 모드는 변형된 표면을 따라 반사광을 움직이고 연기 텍스처 두 단면을 합성합니다. 실제 굴절, 털, 블러는 생략하고 작은 도형은 첫 렌더를 재사용합니다.
- 시작 화면의 메시 밀도와 작은 입자의 면 수를 줄였습니다. SwiftShader에서는 첫 프레임부터 낮은 해상도로 시작해 부하에 맞춰 조절합니다. 메인 도형의 WebGL 캔버스 직접 출력을 유지하세요.
- [빌드 가이드](build/README.md)에 따라 `build/`의 소스를 수정하고 생성 파일을 함께 커밋하세요. 플레이어의 모듈 경로가 바뀌면 `build/device/preview.py`의 허용 경로도 확인하세요.

#### 검증 결과와 남은 작업

노트북 Chrome의 SwiftShader에서 WebGL 2 요청을 차단하고 `build/tests/webgl1.html?device`와 `?device&pi=1`을 실행해 두 모드가 통과했습니다. 시작 도형을 256×256으로 고정하고 변경 전후를 번갈아 40프레임씩 측정했습니다. 픽셀 읽기 대기를 포함한 프레임 시간의 중앙값입니다.

| 모드 | 변경 전 | 변경 후 |
| --- | ---: | ---: |
| 기본 | 111.4 ms | 89.3 ms |
| 경량 | 7.9 ms | 7.5 ms |

각 행은 별도로 측정했고 노트북 부하에 따른 변동이 컸습니다. 같은 행 안에서만 비교하세요. 경량 모드의 차이는 작아 반복 측정이 필요합니다.

**남은 과제는 첫 로딩과 실제 과업 전환입니다.** 시작 화면 결과를 과업 전체에 적용하지 마세요.

1. 같은 과업에서 목표 폭과 실제 폭, 초기 메시 생성 시간, 프레임 간격 중앙값과 95백분위, 80ms 이상 지연 횟수를 기록하세요. 해상도를 높일 때는 같은 조건에서 긴 프레임이 늘어나는지도 비교하세요.
2. **파이의 복잡한 과업과 장시간 실행 검증이 남았습니다.** [파이 실행 가이드](build/device/README.md)에 따라 같은 기기에서 기본·경량 모드의 시작 화면과 동일한 복잡한 과업을 각각 15초 이상 관찰하세요. FPS, 캔버스 폭, 과업 전환 지연과 첫 셰이더 오류를 기록하세요.
3. Vercel Preview의 새 프로필에서 독립 데모와 `/device` → `/play?k=코드` 연결을 확인하세요. 휴대폰에서 변경한 도형이 반영되는지, `/expo`에 진입하고 나올 때 연결이 유지되는지도 확인하세요.


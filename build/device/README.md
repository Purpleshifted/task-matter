> On main the player loads `matter-core-pi.js` only on a Raspberry Pi, without WebGL 2, or with `?gl1=1` / `?pi=1`; on a laptop add `?gl1=1` to test the WebGL 1 player. Map paths with [build/pi/JINPARK.md](../pi/JINPARK.md).

# 원형 플레이어 배포와 개발

## 주소와 배포

| 경로 | 용도 |
|---|---|
| `/play` | 원형 화면. 연결 코드가 없는 새 프로필에서는 중앙을 누르면 독립 데모 시작 |
| `/device` | 기기 미리보기 설정과 휴대폰 연결 코드 |
| `/play?k=코드` | 코드로 연결한 휴대폰의 과업 플레이어. 링크는 이 브라우저에 저장됨 |
| `/pi` | 기존 파이 키오스크 설치 스크립트 |

Vercel 프로젝트의 Root Directory는 `task-matter-deploy`입니다. `vercel.json`의 `/play`와 `/device`는 빌드된 `device.html`을 엽니다. 독립 데모는 계정이나 링크 API 없이 시작합니다. 휴대폰 연결에는 배포본의 `/api/link`와 데이터베이스 설정이 필요합니다. 기존 프로젝트의 환경 설정을 사용하세요. [Vercel 프로젝트 설정](https://vercel.com/docs/project-configuration/vercel-json)

일반 배포에는 진단용 쿼리가 필요 없습니다. VC4 Full은 WebGL 1로 유리와 입체 연기를 그린 뒤 별도 캔버스에 표시합니다. 시작 화면은 448px로 고정하고 과업에는 가변 해상도를 적용합니다. 사이트의 기존 언어, 화면 설정, 링크 코드 옵션은 유지합니다.

소스와 생성 파일의 관계 및 재빌드 명령은 [빌드 가이드](../README.md)를 참고하세요. 변경된 소스와 생성 파일을 같은 커밋에 담고, Vercel Preview에서 `/play`를 연 뒤 링크 모드까지 확인합니다.

## 파이에서 열기

기존 키오스크 설치 스크립트가 SwiftShader를 기본으로 실행합니다. SwiftShader는 Chromium의 OpenGL ES 드라이버 역할을 하고 CPU로 렌더링합니다. 페이지의 Three.js는 WebGL 1을 사용합니다. 기존 키오스크는 새 설치 스크립트로 갱신하거나 아래 명령으로 시험할 수 있습니다. [Chromium SwiftShader 옵션](https://chromium.googlesource.com/chromium/src/+/main/docs/gpu/swiftshader.md)

파이의 데스크톱 터미널에서 한 줄씩 실행합니다. 예시 URL은 실제 Vercel 배포 주소로 바꿉니다.

```bash
profile=$(mktemp -d /tmp/task-matter-webgl1.XXXXXX)
chromium --user-data-dir="$profile" --use-gl=angle --use-angle=swiftshader 'https://YOUR-PROJECT.vercel.app/play'
```

실행 파일 이름이 `chromium-browser`인 설치에서는 두 번째 줄의 첫 단어를 바꿉니다. 별도 프로필을 지정해야 실행 중인 Chromium 창으로 열기 요청이 넘어가지 않습니다. 드라이버 비교가 필요하면 별도의 일반 Chromium 창에서 같은 주소를 열고 `chrome://gpu`의 렌더러 이름을 확인합니다. 키오스크의 경우 `TM_GPU=hardware tm-kiosk --restart`로 한 번 비교할 수 있습니다.

## 성능 비교

- `/play?stats=1`은 기본 유리 굴절과 내부 효과를 유지합니다.
- `/play?pi=1&compat=1&stats=1`은 경량 모드입니다. 메인 도형의 내부는 같은 연기 텍스처에서 두 단면을 뽑아 움직이고, 변형되는 유리 표면에 반사광을 계산합니다. 실제 털과 굴절, 블러를 생략합니다. 작은 도형은 첫 렌더를 재사용합니다.
- 두 모드 모두 같은 WebGL 1 렌더러를 씁니다. `pi=1`은 메인과 작은 도형에, `compat=1`은 공유 렌더러의 일반 미리보기에도 적용됩니다. 기본 주소에서 자동으로 경량 모드로 전환하지 않습니다.
- 화면의 수치는 메인 도형의 렌더 루프 FPS와 캔버스 픽셀 폭입니다. 같은 과업에서 초기 로딩이 끝나고 15초 이상 지난 뒤 비교하세요. 모션 감소가 켜져 있으면 애니메이션과 수치가 표시되지 않습니다. `stats=1`을 빼면 표시를 끌 수 있습니다.

## 로컬에서 파이로 테스트하기

1. PC와 파이를 같은 신뢰할 수 있는 Wi-Fi나 핫스팟에 연결합니다. PC의 Wi-Fi IPv4 주소를 Windows에서 `ipconfig`로 확인합니다. 네트워크를 바꾸면 주소도 다시 확인합니다.
2. PC에서 [빌드 가이드](../README.md)대로 필요한 파일을 생성하고 저장소 루트에서 아래 명령을 실행합니다. `192.168.1.193`은 작업 당시의 예시입니다. 터미널은 미리보기를 사용하는 동안 열어둡니다.

   ```powershell
   py -3 build/device/preview.py --bind 192.168.1.193 --port 8000
   ```

   `py`가 없는 PC에서는 설치된 Python 3의 `python` 또는 `python3` 명령을 사용합니다. 같은 8000번 포트를 기존 서버가 사용 중이면 그 서버를 실행한 터미널에서 먼저 종료합니다. 개인 PC에서만 볼 때는 `--bind`를 생략하면 서버가 루프백 주소에만 열립니다.
3. 서버가 출력한 `http://PC_IP:8000/play`를 **파이의 SwiftShader Chromium 창**에서 엽니다. 처음부터 새 창을 여는 경우 바로 위 실행 예시의 URL만 바꿉니다. 노트북에서 소스를 수정한 뒤 생성 파일을 새로 만들면 파이에서 새로고침으로 확인할 수 있습니다.

로컬 서버는 `/play`와 렌더러 정적 파일만 제공합니다. 휴대폰 연결과 계정은 Vercel에서 확인합니다. 폰트를 처음 불러올 때는 인터넷 연결이 필요할 수 있습니다. 애니메이션 프레임은 파이에서 계산됩니다.

접속이 막히면 서버 로그에 파이 요청이 들어왔는지 먼저 확인합니다. 로그에 요청이 없으면 노트북에서 `/play`가 열리는지 확인한 뒤 파이 터미널에서 아래처럼 검사합니다.

```bash
ip route get 192.168.1.193
curl --noproxy '*' -I --connect-timeout 4 http://192.168.1.193:8000/play
ip neigh show 192.168.1.193
```

`200 OK`는 파이에서 서버에 도달했다는 뜻입니다. `ERR_ADDRESS_UNREACHABLE`과 curl 연결 실패가 함께 나오고 서버 로그가 비어 있으면, 파이의 활성 Wi-Fi, 두 기기 사이의 통신, 서버의 바인딩 주소를 차례로 확인합니다. `STALE` 상태의 MAC 주소는 이전에 확인한 정보입니다. 양쪽이 공유기에 닿아도 서로 연결되지는 않을 수 있으므로, 같은 휴대폰 핫스팟에 연결해 새 IP로 비교할 수 있습니다.

## 로컬 자동 진단

같은 신뢰할 수 있는 네트워크에서만 `python3 build/device/preview.py --bind PC_IP --port 8000 --diagnose`로 시작합니다. PC_IP는 실제 노트북의 Wi-Fi IPv4 주소로 바꿉니다. 파이에서 `/play?stats=1`을 한 번 열면 생성된 HTML 또는 렌더러 변경 시 페이지가 자동으로 다시 열립니다. 진행 중인 화면이 초기화될 수 있습니다.

진단용 스크립트는 이 옵션을 켠 미리보기에서만 삽입됩니다. GPU, 브라우저 버전, 셰이더 오류, 컨텍스트 상태, 그리기 횟수, 캔버스 폭과 FPS가 같은 서버의 표준 오류 로그에 기록됩니다. 코드와 과업 내용은 보내지 않습니다. 모드가 Full인지, lost가 False인지, 시간에 따라 draws가 증가하는지 확인합니다. WebGL 생성 자체가 차단되면 자동 갱신이 어려울 수 있습니다. 진단이 끝나면 일반 미리보기로 실행하세요.

## WebGL 1 셰이더 작성 규칙

- VC4에서는 `OES_standard_derivatives`가 없을 수 있습니다. 기본 물리 재질에서도 `lights_physical_fragment`의 법선 미분이 컴파일되는지 확인하세요. S14에서 이 부분을 확장 지원 여부에 맞게 분리했습니다.

- Three.js r160을 기준으로 `build/parts/webgl1.js`의 WebGL 1 컨텍스트 생성 경로를 사용합니다. 브라우저가 WebGL 2를 지원해도 플레이어 검증에는 WebGL 1을 사용합니다.
- GLSL ES 1.00 문법으로 작성합니다. `attribute`, `varying`, `texture2D`, `gl_FragColor`를 사용합니다. GLSL 3.00 문법, `sampler3D`, `texelFetch`, WebGL 2 전용 프레임버퍼 기능을 코드에 넣으면 WebGL 1에서 동작하지 않습니다. [Khronos WebGL 1 사양](https://registry.khronos.org/webgl/specs/latest/1.0/)
- `ShaderMaterial`에서는 Three.js가 선택한 정밀도를 사용합니다. `RawShaderMaterial`에서는 양쪽 단계에 같은 정밀도를 선언하고 필요한 attribute, uniform, varying을 직접 선언합니다. 프래그먼트 `highp`와 반정밀도 렌더 타깃은 지원 여부를 확인합니다.
- 반복 횟수는 컴파일 시 정해지는 상수로 두고, 픽셀마다 반복되는 삼각 함수, 노이즈, 행렬 계산을 점검합니다. 모델 좌표계의 카메라 위치는 Three.js에서 구해 uniform으로 전달합니다. 표면 패턴과 유리 굴절 변경은 `tmPatch`, `TM_TRANSMISSION` 및 WebGL 1 굴절 샘플링 패치와 함께 검증합니다.
- 실패 시 GPU 이름과 **첫 셰이더 이름**을 기록합니다. 셰이더 컴파일 실패, 프로그램 링크 실패, 컨텍스트 손실은 서로 다른 상태입니다. 오류가 반복된 뒤 실패한 기본 셰이더만으로 최초 원인을 확정하기 어렵습니다. 브라우저 콘솔에는 vertex/fragment/program 로그가 남습니다.

## 성능과 검증

- VC4 Full에서는 WebGL 1로 그린 뒤 별도 표시 캔버스에 `copy`로 한 번에 교체합니다. 그리기 전에 표시 캔버스를 지우지 마세요. 직접 표시할 때 발생하던 깜빡임을 줄이기 위한 설정입니다. 일반 재생 중에는 동기 픽셀 읽기를 사용하지 않습니다.
- `build/parts/renderer.js`의 기기용 연기는 기동 시 한 번 만든 24³ 밀도·색 필드를 2D 텍스처에 저장합니다. 셰이더는 시간에 따라 좌표를 움직이며 2단계로 샘플링합니다. 원래의 유리 굴절과 연기의 움직임을 유지하면서 픽셀마다 3D 노이즈를 새로 만드는 비용을 줄였습니다. 연기의 세부 무늬는 원본과 조금 다를 수 있습니다.
- 메인 도형은 MSAA를 끕니다. 시작 화면은 구 메시(44×28)를 정점 셰이더로 변형합니다. 과업 화면의 SDF 해상도는 기본 48, 복잡한 과업 40, 경량 28입니다. 시간과 회전만 변할 때는 메시를 재사용합니다.
- `liveLoop`는 14ms 미만 간격을 건너뜁니다. VC4 Full 시작 화면은 448px로 고정하며 내부 버퍼는 384px입니다. 다른 화면에서만 해상도를 조절합니다. `tuneLiveSize`는 각 간격을 최대 120ms로 계산해 약 2초씩 집계합니다. 평균 50ms 이상이면 한 단계 축소하고 평균 36ms 이하가 두 구간 이어지면 한 단계 복구합니다. 하한은 192px이며 CSS 크기와 위치는 유지합니다. `window.__tmLive()`로 `width`, `targetWidth`, `scaleLevel`, `triangles`, `geometryMs`를 확인하세요.
- `--diagnose`는 시작 화면 중앙 행의 밝은 픽셀 수와 픽셀별 최대 색 채널의 평균을 한 번 기록합니다. `/play?stats=1&scan=1`은 48프레임을 연속 검사합니다. 동기 읽기가 성능에 영향을 줄 수 있어 이 구간은 속도 비교에서 제외하세요. 브라우저 합성 이후의 화면은 별도로 확인합니다.
- 배포 전에 노트북과 파이에서 기본 유리 도형, 여러 조각이나 구멍이 있는 과업, 과업 전환, 연결 코드 모드, 창 크기 변경을 확인합니다. 초기 메시 생성 지연과 동작 중 프레임 간격을 따로 기록합니다. `--diagnose`의 `cadence` 기록은 약 5초씩 12회 앱의 렌더 간격을 집계합니다. 화면에 실제 표시된 프레임 수와는 차이가 날 수 있습니다.

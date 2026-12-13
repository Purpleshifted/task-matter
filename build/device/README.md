# 원형 플레이어 배포와 개발

## 주소와 배포

| 경로 | 용도 |
|---|---|
| `/play` | 원형 화면. 연결 코드가 없는 새 프로필에서는 중앙을 누르면 독립 데모 시작 |
| `/device` | 기기 미리보기 설정과 휴대폰 연결 코드 |
| `/play?k=코드` | 코드로 연결한 휴대폰의 과업 플레이어. 링크는 이 브라우저에 저장됨 |
| `/pi` | 기존 파이 키오스크 설치 스크립트 |

Vercel 프로젝트의 Root Directory는 `task-matter-deploy`입니다. `vercel.json`의 `/play`와 `/device`는 빌드된 `device.html`을 엽니다. 독립 데모는 계정이나 링크 API 없이 시작합니다. 휴대폰 연결에는 배포본의 `/api/link`와 데이터베이스 설정이 필요합니다. 기존 프로젝트의 환경 설정을 사용하세요. [Vercel 프로젝트 설정](https://vercel.com/docs/project-configuration/vercel-json)

이전 렌더링 진단용 쿼리는 배포에 사용하지 않습니다. 원형 화면의 메인 도형에 유리 굴절, 텍스처 기반 연기, WebGL 직접 표시, 가변 해상도가 적용됩니다. 사이트의 기존 언어, 화면 설정, 링크 코드처럼 플레이어 기능에 필요한 옵션은 유지됩니다.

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
- `/play?pi=1&compat=1&stats=1`은 경량 모드입니다. 메인 도형의 내부를 표면 색 변화로 표현하고 털과 굴절, 블러를 생략합니다. 작은 도형은 첫 렌더를 재사용합니다.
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

## WebGL 1 셰이더 작성 규칙

- Three.js r160을 기준으로 `build/parts/webgl1.js`의 WebGL 1 컨텍스트 생성 경로를 사용합니다. 브라우저가 WebGL 2를 지원해도 플레이어 검증에는 WebGL 1을 사용합니다.
- GLSL ES 1.00 문법으로 작성합니다. `attribute`, `varying`, `texture2D`, `gl_FragColor`를 사용합니다. GLSL 3.00 문법, `sampler3D`, `texelFetch`, WebGL 2 전용 프레임버퍼 기능을 코드에 넣으면 WebGL 1에서 동작하지 않습니다. [Khronos WebGL 1 사양](https://registry.khronos.org/webgl/specs/latest/1.0/)
- `ShaderMaterial`에서는 Three.js가 선택한 정밀도를 사용합니다. `RawShaderMaterial`에서는 양쪽 단계에 같은 정밀도를 선언하고 필요한 attribute, uniform, varying을 직접 선언합니다. 프래그먼트 `highp`와 반정밀도 렌더 타깃은 지원 여부를 확인합니다.
- 반복 횟수는 컴파일 시 정해지는 상수로 두고, 픽셀마다 반복되는 삼각 함수, 노이즈, 행렬 계산을 점검합니다. 모델 좌표계의 카메라 위치는 Three.js에서 구해 uniform으로 전달합니다. 표면 패턴과 유리 굴절 변경은 `tmPatch`, `TM_TRANSMISSION` 및 WebGL 1 굴절 샘플링 패치와 함께 검증합니다.
- 실패 시 GPU 이름과 **첫 셰이더 이름**을 기록합니다. 셰이더 컴파일 실패, 프로그램 링크 실패, 컨텍스트 손실은 서로 다른 상태입니다. 오류가 반복된 뒤 실패한 기본 셰이더만으로 최초 원인을 확정하기 어렵습니다. 브라우저 콘솔에는 vertex/fragment/program 로그가 남습니다.

## 성능과 검증

- `build/device/device.src.html`의 메인 도형은 표시용 WebGL 캔버스에 직접 그립니다. 프레임 루프에 동기 `readPixels`나 2D 캔버스 복사를 다시 넣으면 프레임 대기 비용이 생길 수 있습니다. 캡처와 화면 밖의 작은 도형 미리보기는 별도 경로입니다.
- `build/parts/renderer.js`의 기기용 연기는 기동 시 한 번 만든 24³ 밀도·색 필드를 2D 텍스처에 저장합니다. 셰이더는 시간에 따라 좌표를 움직이며 14단계로 샘플링합니다. 원래의 유리 굴절과 연기의 움직임을 유지하면서 픽셀마다 3D 노이즈를 새로 만드는 비용을 줄였습니다. 연기의 세부 무늬는 원본과 조금 다를 수 있습니다.
- 메인 도형은 MSAA를 끄고, 일반 형태에서 SDF 격자 해상도 48을 씁니다. 반복 조각이 셋 이상이거나 빈 공간·얽힘이 높으면 40을 사용합니다. 시간과 회전만 변할 때는 이미 만든 메시를 재사용합니다.
- 프레임 간격이 55ms 이상인 상태가 6프레임 이어지면 렌더링 픽셀 폭을 100%, 83%, 67%, 50% 순으로 낮춥니다. 40ms 이하가 90프레임 이어지면 한 단계 복구합니다. 축소 시 일반적인 하한은 224px이며, 도형의 CSS 크기와 위치는 유지됩니다. 콘솔의 `window.__tmLive()`에서 `width`, `targetWidth`, `scaleLevel`, `triangles`, `geometryMs`를 확인할 수 있습니다.
- 배포 전에 노트북과 파이에서 기본 유리 도형, 여러 조각이나 구멍이 있는 과업, 과업 전환, 연결 코드 모드, 창 크기 변경을 확인합니다. 초기 메시 생성 지연과 동작 중 프레임 간격을 따로 기록합니다. LAN에서 파이로 접속이 끊겼던 시점 이후의 최종 가변 해상도 빌드는 노트북에서 검증했으며, 파이의 실제 프레임 속도는 배포본에서 확인해야 합니다.

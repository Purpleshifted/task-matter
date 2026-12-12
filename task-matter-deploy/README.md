# Task Matter

하나의 행동(더 나누지 않는 할일)에 마음의 무게·기하 요소·형태·겉과 속을 입혀 3D로 보는 ADHD 플래너 프로토타입.

- `index.html`과 `matter-core.js` — 실험실과 Three.js r160 기반 공용 WebGL 1 렌더러
- `/play` — 원형 기기의 독립 데모. 휴대폰 연결 설정은 `/device`에서 엽니다. [파이 실행과 개발 인수인계](../build/device/README.md)
- `api/shape.js` — 할일 문장을 읽고 마음·기하·형태·재질 값을 한 번에 제안하는 함수 (입력 후 자동 실행, 되돌리기 가능)
- `api/tasks.js` — 할일 생성 함수. Vercel AI Gateway(`anthropic/claude-haiku-5.5`)를 배포의 OIDC 토큰으로 호출하므로 API 키가 필요 없음
- 연구 근거는 앱 안의 "형태와 감정, 연구에서는" 패널 참고

Vercel 프로젝트 `task-matter`가 이 저장소의 `main`에 연결되어 있어, `main`에 push하면 프로덕션으로 배포된다.

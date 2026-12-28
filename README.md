# 프로젝트 셜록

2~6명이 한자리에 모여 각자 폰으로 접속하는 협동 방탈출 웹게임. 각자 다른 방에 갇혀, 자기 화면에 보이는 단서를 **말로만** 설명해 함께 풉니다. 혼자 하거나 모두 같은 화면을 보며 하는 시나리오도 있습니다.

- 서버 없이 GitHub Pages(화면) + Firebase Realtime Database(실시간 공유)로 동작합니다.
- 설치와 빌드 과정이 없습니다. 저장소의 파일이 그대로 웹페이지입니다.
- 처음 설정: [docs/SETUP.md](docs/SETUP.md) · 시나리오 제작: [docs/SCENARIO_GUIDE.md](docs/SCENARIO_GUIDE.md)

| 위치 | 내용 |
|---|---|
| `js/engine.js` | 게임 규칙(역할 배정, 행동 적용, 힌트, 방 넘겨받기) |
| `js/net.js` | 혼자 체험(기기 저장) / 함께 하기(Firebase) 연결 |
| `js/art.js`, `js/audio.js` | 그림 도구, 합성 효과음 |
| `js/main.js` | 화면 |
| `scenarios/` | 시나리오. `packed/`는 스포일러 방지용으로 변환된 파일 |
| `database.rules.json` | Firebase 보안 규칙 |

## 점검
`npm test` 로 모든 시나리오를 인원별로 끝까지 자동 진행합니다. `tests/multi.e2e.cjs` 는 에뮬레이터에 4명이 동시에 접속하는 점검이고, `tests/duo.e2e.cjs` 는 2인용 시나리오, `tests/roam.e2e.cjs` 는 함께 돌아다니는 시나리오, `tests/same.e2e.cjs` 는 혼자 또는 같은 화면을 함께 보며 하는 시나리오 점검입니다.

`vendor/` 에는 Firebase JS SDK 13.5.1(Apache-2.0)과 qrcode-generator 2.0.4(MIT)가 들어 있습니다.

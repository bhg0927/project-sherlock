# 시나리오 제작 안내 (Claude 작업용)

## 스포일러 규칙 — 가장 중요
저장소 주인은 **플레이어로 참여**한다. 본편의 이야기, 퍼즐, 정답, 등장 장치를 다음 어디에도 적지 않는다.
대화 답변, 작업 설명(도구 설명 포함), 커밋 메시지, 파일명, 문서, `scenarios/index.js` 소개글, 사용자에게 보내는 스크린샷.

- 원본은 스크래치 폴더나 `scenarios/private/`(커밋 제외)에서 작성하고 `node tools/pack.mjs pack <원본> <id>` 로 변환해 `scenarios/packed/<id>.txt` 만 커밋한다.
- 나중에 고칠 때는 `node tools/pack.mjs unpack <id> <스크래치 경로>`.
- 변환은 우연한 노출을 막는 용도이지 암호화가 아니다.
- `scenarios/index.js` 에 `packed: true` 와 스포일러 없는 한 줄 소개를 추가한다. 혼자 체험을 막으려면 `solo: false`.
- 테스트 시나리오 `test-mansion.js` 의 퍼즐을 본편에 재사용하지 않는다. 주인이 이미 푼 것이다.
- 보고는 "3단계까지 완료, 자동 점검 통과" 수준으로만 한다.

## 설계 기준
- 단계마다 서로 다른 2곳 이상의 정보가 있어야 풀린다. 핵심 단서를 가진 자리를 단계마다 바꾼다.
- 모든 자리가 단계마다 할 일(누르기, 닦기, 돌리기, 맞추기)이 하나 이상 있어야 한다.
- 화면을 보여줘도 재미가 남도록 동시 조작이나 실시간 묘사가 필요한 장치를 섞는다.
- 정답은 `init(seed)` 에서 무작위로 만든다. 답이 하나로 정해지는지 확인한다.
- 색만으로 구분하지 않고 이름이나 모양을 함께 준다. 소리만으로 주는 필수 단서는 없어야 한다.
- 단계가 바뀔 때마다 `emit` 으로 전체 알림과 **자리마다 다른 감각**(소리, 물방울, 냄새, 바람)을 준다. 가장 중요한 재미 요소다.
- 5~6인용은 가능하면 전용 자리(station)를 만든다. 겹치면 같은 방을 둘이 쓰게 된다.
- 힌트는 단계마다 3개, 마지막은 풀이에 가깝게.

## 형식
`export default ({ art, rng }) => ({ ... })`. 전체 예시는 `scenarios/test-mansion.js`. packed 파일은 다른 파일을 import 할 수 없다.

| 항목 | 설명 |
|---|---|
| `mood` | `'dark'` / `'bright'` 배경음 |
| `stations`, `layout(n)` | 자리 목록, 인원수별 자리 배분. 모든 자리가 배분돼야 한다 |
| `init(seed)`, `stage(s)`, `stages` | 상태 생성, 현재 단계, 단계 수. 끝나면 `s.done = 1` |
| `act(s, {type, st, data}, {now, emit, load})` | 상태 변경. **순수 함수**여야 한다(여러 번 재실행될 수 있음. `Math.random`, `Date` 금지) |
| `emit({to, text, sfx, fx})` | `to`: 자리 id 또는 `'all'`. `fx`: `shake quake flash black drip`. `sfx`: `js/audio.js` 의 이름 |
| `render(v)` | 390×560 SVG 문자열. 누를 곳은 `art.hot(이름, 그림)`, 끌 곳은 `data-d` |
| `tap`, `drag` | 화면 조작. `api.say / focus / act / sfx / note / later` |
| `dark(s)`, `tint(s)`, `items(v)`, `ambient(v)`, `live(v)` | 손전등 모드, 붉은 조명, 소지품, 가끔 나오는 묘사, 계속 다시 그릴지 |
| `intro`, `ending`, `hints(s)` | 이야기, 단계별 힌트 |
| `walkthrough(s)` | 자동 점검용 정답 경로 |

완료 조건: `npm test` 통과, 모든 방과 확대 화면을 스크린샷으로 직접 확인(사용자에게 보내지 않음), 브라우저에서 끝까지 진행.

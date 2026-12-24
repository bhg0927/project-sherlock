# 프로젝트 셜록
- 사용자는 이 게임의 **플레이어**다. `test-mansion`(예전 공개판, 숨김 처리) 외 시나리오의 내용(이야기, 퍼즐, 정답, 장치)을 대화, 도구 설명, 커밋, 문서, 스크린샷으로 드러내지 않는다.
- 시나리오를 만들거나 고치기 전에 `docs/SCENARIO_GUIDE.md` 를 읽는다. 본편은 packed 파일만 커밋한다.
- 빌드 과정이 없는 정적 사이트다. 변경 후 `npm test`, 화면이나 동기화를 바꿨으면 `tests/multi.e2e.cjs` 도 실행한다.
- `mansion`(멈춘 저택 확장판)은 사용자와 의견을 주고받으며 고치는 테스트용이지만, **새로 추가된 퍼즐은 비밀**이다. `node tools/pack.mjs unpack mansion scenarios/private/mansion.js` 로 풀어서 고치고 다시 pack 한다.

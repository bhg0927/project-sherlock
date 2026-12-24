# 처음 한 번만 하는 설정

콘솔 메뉴 이름은 바뀔 수 있습니다. 다르게 보이면 화면을 알려주세요.

## 1. 웹페이지 켜기 (GitHub Pages)
1. 저장소 → **Settings** → **Pages**
2. Source: **Deploy from a branch**, 브랜치 선택, 폴더 **/ (root)** → **Save**
3. 1~2분 뒤 `https://bhg0927.github.io/project-sherlock/` 접속. 이 단계만으로 **혼자 체험**이 됩니다.

## 2. 함께 하기 켜기 (Firebase)
1. https://console.firebase.google.com → **프로젝트 추가** (이름 자유, Google 애널리틱스는 끔)
2. **Realtime Database** → **데이터베이스 만들기** → 위치 **싱가포르(asia-southeast1)** → **잠금 모드**로 시작
3. **규칙** 탭의 내용을 모두 지우고 `database.rules.json` 전체를 붙여넣기 → **게시**
4. 프로젝트 설정(톱니바퀴) → **내 앱** → 웹(`</>`) → 앱 등록(호스팅은 체크하지 않음)
5. 화면에 나오는 `firebaseConfig = { ... }` 를 `js/config.js` 의 `null` 자리에 넣기. `databaseURL` 항목이 꼭 있어야 합니다. (없으면 Realtime Database 화면 상단의 주소를 추가)

## 알아둘 점
- `firebaseConfig` 는 비밀번호가 아니며 공개돼도 되는 식별자입니다.
- 방 코드를 아는 사람은 그 방의 내용을 읽고 바꿀 수 있습니다. 저장되는 것은 닉네임과 게임 진행 상황뿐이니 닉네임에 개인정보를 쓰지 마세요.
- 결제 수단을 등록하지 않은 무료 요금제(Spark)로 사용하세요.
- 끝난 방은 자동 삭제되지 않습니다. 가끔 콘솔에서 `rooms` 를 지우면 됩니다. `records`(클리어 기록)는 남겨 두세요.
- 클리어 기록(닉네임, 날짜, 소요 시간)은 사이트 주소를 아는 누구나 볼 수 있습니다. 한 번 저장되면 앱에서는 고치거나 지울 수 없고, 콘솔의 `records` 에서만 지울 수 있습니다.
- `database.rules.json` 이 바뀌면 콘솔의 **규칙** 탭에 다시 붙여넣고 **게시**해야 적용됩니다.

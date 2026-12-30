// level: 난이도 1~5 (멈춘 저택이 기준 3). 첫 화면에 별표로 나온다.
// 시나리오 목록. 여기 적는 글은 모두에게 보이므로 스포일러를 넣지 않습니다.
export const scenarios = [
  { id: 'mansion', level: 3, packed: true, title: '멈춘 저택', mood: 'dark', minutes: '30~40분', players: [1, 6], solo: true,
    blurb: '시계가 멈춘 밤, 네 개의 방에 한 명씩 갇혔다.' },
  { id: 'cage', level: 4, packed: true, title: '철창', mood: 'dark', minutes: '20~30분', players: [2, 6], solo: false,
    blurb: '지하실의 철창 네 개. 서로 목소리만 들린다.' },
  { id: 'century', level: 3, packed: true, title: '백 년의 방', mood: 'dark', minutes: '20~30분', players: [2, 2], solo: false,
    blurb: '같은 방, 1926년과 2026년. 서로 목소리만 들린다.' },
  { id: 'magic', level: 3, packed: true, title: '마법학교', mood: 'mystic', minutes: '20~30분', players: [2, 6], solo: false,
    blurb: '입학 첫날 밤, 학교의 마법이 하나씩 꺼진다.' },
  { id: 'bakery', level: 2, packed: true, title: '과자 공방', mood: 'bright', minutes: '20~30분', players: [2, 6], solo: false,
    blurb: '축제 전날 밤, 비법 레시피가 사라졌다.' },
  { id: 'train', level: 3, packed: true, title: '야간열차', mood: 'train', minutes: '20~30분', players: [2, 6], solo: false,
    blurb: '종점 없는 밤 기차. 역을 지날 때마다 승객이 한 명씩 사라진다.' },
  { id: 'funpark', level: 4, packed: true, title: '폐관한 유원지', mood: 'park', minutes: '20~30분', players: [2, 6], solo: false,
    blurb: '오래전에 문 닫은 유원지에 밤마다 불이 켜진다. 모두 함께 돌아다닌다.' },
  { id: 'heist', level: 4, packed: true, share: true, title: '괴도의 금고', mood: 'caper', minutes: '20~40분', players: [1, 6], solo: true,
    blurb: '은퇴한 괴도가 후계자를 찾는다. 하룻밤 안에 금고 다섯 개를 열어라.' },
  { id: 'club', level: 5, packed: true, share: true, title: '가면 클럽', mood: 'masque', minutes: '30~50분', players: [1, 6], solo: true,
    blurb: '검은 초대장을 받고 들어간 비밀 클럽. 가면 쓴 회원들을 이겨야 나갈 수 있다.' },
  { id: 'test-mansion', level: 2, title: '멈춘 저택', mood: 'dark', hidden: true, minutes: '10~15분', players: [1, 6], solo: true,
    blurb: '시계가 멈춘 밤, 네 개의 방에 한 명씩 갇혔다.' },
];

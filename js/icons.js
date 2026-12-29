// 블로그 캐릭터(말랑이들)와 작은 아이콘을 SVG로 그립니다.
// 모두 이 블로그를 위해 새로 만든 그림이며, 색은 style.css의 변수(fill-*)로 정합니다.

// ---------------------------------------------------------
// 얼굴
// ---------------------------------------------------------
const MOUTHS = {
  smile: '<path class="ink-line" d="M55 6 Q60 12 65 6"/>',
  open: '<path class="fill-mouth ink-line" d="M54 5 Q60 7 66 5 Q66 15 60 15 Q54 15 54 5Z"/>',
  wobble: '<path class="ink-line" d="M53 10 Q56.5 5 60 9 Q63.5 13 67 8"/>',
  small: '<ellipse class="fill-ink" cx="60" cy="8" rx="2.6" ry="3.2"/>',
};

const TEARS = `
  <path class="fill-tear ink-thin" d="M40 6 Q34 15 40 17 Q46 15 40 6Z"/>
  <path class="fill-tear ink-thin" d="M80 6 Q74 15 80 17 Q86 15 80 6Z"/>`;

// 눈 높이를 0으로 두고 그린 뒤 y만큼 내려서 배치합니다.
function face(y, mouth, crying) {
  return `
    <g transform="translate(0 ${y})">
      <g class="eyes">
        <ellipse class="fill-ink" cx="45" cy="0" rx="3.6" ry="4.4"/>
        <ellipse class="fill-ink" cx="75" cy="0" rx="3.6" ry="4.4"/>
        <circle class="fill-shine" cx="46.2" cy="-1.6" r="1.3"/>
        <circle class="fill-shine" cx="76.2" cy="-1.6" r="1.3"/>
      </g>
      <ellipse class="fill-cheek" cx="36" cy="8" rx="6" ry="3.8"/>
      <ellipse class="fill-cheek" cx="84" cy="8" rx="6" ry="3.8"/>
      ${MOUTHS[mouth]}
      ${crying ? TEARS : ''}
    </g>`;
}

// ---------------------------------------------------------
// 몸
// ---------------------------------------------------------
const BODIES = {
  pudding: (look) => `
    <path class="ink-line" d="M60 20 Q62 10 71 8"/>
    <circle class="fill-cherry ink-line" cx="59" cy="25" r="8"/>
    <path class="fill-butter ink-line" d="M35 106 Q20 106 24 90 L33 50 Q36 36 60 36 Q84 36 87 50 L96 90 Q100 106 85 106Z"/>
    <path class="fill-caramel ink-line" d="M33 50 Q36 36 60 36 Q84 36 87 50 L89 58 Q84 67 78 59 Q72 53 67 62 Q61 70 55 61 Q49 53 43 60 Q36 67 31 58Z"/>
    ${face(78, look.mouth || 'smile', look.crying)}`,

  rice: (look) => `
    <path class="fill-milk ink-line" d="M60 20 Q72 20 79 33 L103 82 Q111 106 88 106 L32 106 Q9 106 17 82 L41 33 Q48 20 60 20Z"/>
    <path class="fill-nori ink-line" d="M44 82 Q60 85 76 82 L78 106 L42 106Z"/>
    ${face(58, look.mouth || 'open', look.crying)}`,

  cloud: (look) => `
    <path class="fill-sky ink-line" d="M32 106 Q10 106 12 87 Q13 71 29 69 Q28 45 51 43 Q64 30 80 40 Q94 48 92 66 Q110 69 109 87 Q107 106 88 106Z"/>
    ${face(78, look.mouth || 'small', look.crying)}`,

  bean: (look) => `
    <path class="ink-line" d="M60 46 Q58 36 60 28"/>
    <path class="fill-leaf ink-line" d="M60 29 Q42 32 36 16 Q54 10 60 29Z"/>
    <path class="fill-leaf ink-line" d="M60 29 Q66 8 86 14 Q80 32 60 29Z"/>
    <path class="fill-sprout ink-line" d="M60 45 Q99 45 99 78 Q99 106 60 106 Q21 106 21 78 Q21 45 60 45Z"/>
    ${face(74, look.mouth || 'wobble', look.crying)}`,
};

export const FRIENDS = [
  {
    id: 'pudding',
    name: '푸딩이',
    lines: ['어서 와! 오늘은 뭐 읽을까?', '말랑… 말랑…', '읽다가 배고프면 어떡하지?'],
  },
  {
    id: 'cloud',
    name: '뭉게',
    lines: ['둥실둥실~ 천천히 봐도 돼.', '…졸려.', '오늘 하늘 봤어?'],
  },
  {
    id: 'rice',
    name: '주먹이',
    lines: ['밥은 먹었어?!', '나 방금 엄청 높이 뛰었지!', '한 편만 더 읽고 가자!'],
  },
  {
    id: 'bean',
    name: '새싹콩',
    lines: ['조, 조금씩 자라는 중이야.', '글이 하나씩 늘고 있어…!', '와 줘서 고마워.'],
  },
];

// 장식용 그림이므로 화면 낭독기에는 숨깁니다. 이름이 필요하면 감싸는 버튼에 붙입니다.
export function friendSvg(id, look = {}) {
  return `
    <svg class="friend" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <ellipse class="friend-shadow" cx="60" cy="110" rx="36" ry="5"/>
      <g class="friend-body">${BODIES[id](look)}</g>
    </svg>`;
}

// ---------------------------------------------------------
// 작은 아이콘 (32×32)
// ---------------------------------------------------------
const ICONS = {
  home: `
    <path class="fill-strawberry ink-line" d="M4 16 Q14 5 16 5 Q18 5 28 16 Q28 18 25 18 L7 18 Q4 18 4 16Z"/>
    <path class="fill-milk ink-line" d="M7 18 L25 18 L25 25 Q25 28 22 28 L10 28 Q7 28 7 25Z"/>
    <path class="fill-butter ink-line" d="M13 28 L13 24 Q13 21 16 21 Q19 21 19 24 L19 28Z"/>`,
  calendar: `
    <rect class="fill-milk ink-line" x="4" y="7" width="24" height="21" rx="5"/>
    <path class="fill-strawberry ink-line" d="M4 14 L4 12 Q4 7 9 7 L23 7 Q28 7 28 12 L28 14Z"/>
    <path class="ink-line" d="M11 4 L11 9 M21 4 L21 9"/>
    <path class="fill-cherry" d="M16 25 Q10 21 12.500 18.500 Q14.500 17 16 19.500 Q17.500 17 19.500 18.500 Q22 21 16 25Z"/>`,
  book: `
    <path class="fill-sky ink-line" d="M16 9 Q10 5 4 7 L4 25 Q10 23 16 27 Q22 23 28 25 L28 7 Q22 5 16 9Z"/>
    <path class="ink-line" d="M16 9 L16 27"/>
    <path class="ink-thin" d="M8 12 L12 13 M8 17 L12 18 M20 13 L24 12 M20 18 L24 17"/>`,
  back: `
    <circle class="fill-butter ink-line" cx="16" cy="16" r="12"/>
    <path class="ink-line" d="M21 16 L11 16 M15 11.500 L10.500 16 L15 20.500"/>`,
  star: `
    <path class="fill-butter ink-line" d="M16 4 Q17.500 4 20 11 Q28 11 28.500 13 Q28.500 15 22.500 19 Q25.500 26.500 24 27.500 Q22.500 28.500 16 23.500 Q9.500 28.500 8 27.500 Q6.500 26.500 9.500 19 Q3.500 15 3.500 13 Q4 11 12 11 Q14.500 4 16 4Z"/>
    <circle class="fill-ink" cx="13" cy="16" r="1.300"/><circle class="fill-ink" cx="19" cy="16" r="1.300"/>`,
  moon: `
    <path class="fill-butter ink-line" d="M20 4 Q8 4 6 15 Q5 27 17 28 Q25 28 28 21 Q17 23 16 14 Q16 8 20 4Z"/>
    <circle class="fill-ink" cx="10" cy="17" r="1.300"/><circle class="fill-ink" cx="15" cy="20" r="1.300"/>`,
  sun: `
    <path class="ink-line" d="M16 2.500 L16 5 M16 27 L16 29.500 M2.500 16 L5 16 M27 16 L29.500 16 M6.500 6.500 L8 8 M24 24 L25.500 25.500 M6.500 25.500 L8 24 M24 8 L25.500 6.500"/>
    <circle class="fill-butter ink-line" cx="16" cy="16" r="8"/>
    <circle class="fill-ink" cx="13" cy="15" r="1.300"/><circle class="fill-ink" cx="19" cy="15" r="1.300"/>
    <path class="ink-thin" d="M14 18 Q16 20 18 18"/>`,
};

export function iconSvg(id, className = '') {
  return `<svg class="icon ${className}" viewBox="0 0 32 32" aria-hidden="true" focusable="false">${ICONS[id]}</svg>`;
}

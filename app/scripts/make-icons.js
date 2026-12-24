// 앱 아이콘·시작 화면·알림 아이콘을 다시 만들어요. 그림을 고치고 싶으면 아래 숫자와 색을 바꾸고
//   node app/scripts/make-icons.js      (Playwright가 필요해요)
// 를 실행하면 app/assets 의 PNG가 모두 새로 만들어져요.
// 그림은 꿀색 바탕의 분홍 돼지 저금통과 동전이에요 (index.html의 그림 calm 과 같은 모양, 96칸 기준)
const { chromium } = require('playwright');
const path = require('path');
const OUT = path.resolve(__dirname, '../assets');

const g = (id, a, b) => `<linearGradient id="${id}" x1=".2" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const defs = `<defs>${g('P', '#ffd0da', '#f58fa8')}${g('Y', '#fff0b0', '#f8b02a')}${g('BG', '#ffd673', '#f3b02c')}
 <radialGradient id="S"><stop offset="0" stop-color="#7a4a00" stop-opacity=".35"/><stop offset="1" stop-color="#7a4a00" stop-opacity="0"/></radialGradient></defs>`;
const bg = `<rect x="-200" y="-200" width="500" height="500" fill="url(#BG)"/><circle cx="48" cy="50" r="40" fill="#fff" opacity=".28"/>`;
const pig = `<g transform="translate(1.5 2.5)"><ellipse cx="47" cy="86" rx="27" ry="4.5" fill="url(#S)"/>
 <path d="M31 72v10M62 72v10" stroke="#e0708d" stroke-width="11" stroke-linecap="round"/><path d="M80 48c9-1 8-9 2-8" fill="none" stroke="#f08aa3" stroke-width="4" stroke-linecap="round"/>
 <ellipse cx="47" cy="54" rx="34" ry="26" fill="url(#P)"/><path d="M29 31L25 17 42 26Z" fill="url(#P)" stroke="url(#P)" stroke-width="6" stroke-linejoin="round"/>
 <ellipse cx="20" cy="56" rx="10" ry="9" fill="#e8809b"/><ellipse cx="20" cy="55" rx="10" ry="9" fill="#ffc0ce"/><ellipse cx="17" cy="55" rx="2" ry="3" fill="#c05673"/><ellipse cx="23.5" cy="55" rx="2" ry="3" fill="#c05673"/>
 <ellipse cx="31" cy="45" rx="2.9" ry="3.3" fill="#3b2a22"/><circle cx="31.9" cy="43.7" r="1.1" fill="#fff"/><ellipse cx="35" cy="54" rx="4.5" ry="3" fill="#ff9fb4"/>
 <path d="M46 34h15" stroke="#c05673" stroke-width="4.5" stroke-linecap="round"/><ellipse cx="62" cy="41" rx="9" ry="3.5" fill="#fff" opacity=".5" transform="rotate(18 62 41)"/>
 <circle cx="54" cy="17.4" r="11" fill="#d98a12"/><circle cx="54" cy="16" r="11" fill="url(#Y)"/><circle cx="54" cy="16" r="7.4" fill="none" stroke="#e79a1c" stroke-width="1.5"/><ellipse cx="50" cy="11.4" rx="2.8" ry="1.7" fill="#fff" opacity=".8" transform="rotate(-40 50 11.4)"/></g>`;
// 한 가지 색: 알림·테마 아이콘 (눈과 동전 구멍은 비워요)
const mono = `<mask id="M"><rect x="-200" y="-200" width="500" height="500" fill="#fff"/><circle cx="32" cy="45" r="4"/><path d="M46 35h15" stroke="#000" stroke-width="4.5" stroke-linecap="round"/></mask><g fill="#fff" stroke="#fff" mask="url(#M)"><path d="M31 72v10M62 72v10" stroke-width="12" stroke-linecap="round"/><path d="M80 48c9-1 8-9 2-8" fill="none" stroke-width="5" stroke-linecap="round"/><ellipse cx="47" cy="54" rx="34" ry="26"/><path d="M29 31L25 17 42 26Z" stroke-width="6" stroke-linejoin="round"/><ellipse cx="19" cy="55" rx="11" ry="9"/><circle cx="54" cy="14" r="9"/></g>`;
const round = `<circle cx="48" cy="50" r="50" fill="url(#BG)"/><circle cx="48" cy="50" r="42" fill="#fff" opacity=".28"/>`;

const svg = (body, view) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" width="100%" height="100%">${defs}${body}</svg>`;
// 안드로이드 아이콘은 가운데 2/3만 보여서 그림을 그만큼 넓게 잡아요 (안전한 원: 지름 66/108)
const ICON = '-14 -12 124 124', WIDE = '-41 -39 178 178';
const JOBS = [
  ['icon.png', 1024, svg(bg + pig, ICON), true],
  ['android-icon-background.png', 1024, svg(bg, WIDE), true],
  ['android-icon-foreground.png', 1024, svg(pig, WIDE), false],
  ['android-icon-monochrome.png', 1024, svg(mono, WIDE), false],
  ['splash-icon.png', 1024, svg(round + pig, '-4 -2 104 104'), false],
  ['notification-icon.png', 96, svg(mono, '2 0 92 92'), false],
  ['favicon.png', 48, svg(bg + pig, ICON), true],
];
(async () => {
  const b = await chromium.launch();
  for (const [name, size, body, opaque] of JOBS) {
    const p = await b.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    await p.setContent(`<body style="margin:0;background:transparent;width:${size}px;height:${size}px;overflow:hidden">${body}</body>`);
    await p.screenshot({ path: path.join(OUT, name), omitBackground: !opaque });
    await p.close();
    console.log(name, size);
  }
  await b.close();
})();

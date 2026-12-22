// 앱 아이콘·시작 화면·알림 아이콘을 다시 만들어요. 그림을 고치고 싶으면 아래 숫자와 색을 바꾸고
//   node app/scripts/make-icons.js      (Playwright가 필요해요)
// 를 실행하면 app/assets 의 PNG가 모두 새로 만들어져요.
const { chromium } = require('playwright');
const path = require('path');
const OUT = path.resolve(__dirname, '../assets');

// 색 (index.html의 기본 화면색 '새벽'과 같아요)
const C = { sky: ['#2b2747', '#54467e', '#b0728a', '#f2a481', '#ffd0a0'], sun: '#fff1dc', far: '#8a6590', mid: '#5d4a80', hillL: '#3a3068', hillR: '#8371c4', hillD: '#241d47' };
const TRAIL = 'M190 752L372 556L508 624L712 356'; // 주가 그래프처럼 꺾이며 올라가는 산길

const defs = `<defs>
 <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.sky[0]}"/><stop offset=".3" stop-color="${C.sky[1]}"/><stop offset=".45" stop-color="${C.sky[2]}"/><stop offset=".54" stop-color="${C.sky[3]}"/><stop offset=".62" stop-color="${C.sky[4]}"/></linearGradient>
 <radialGradient id="glow"><stop offset="0" stop-color="${C.sun}" stop-opacity=".95"/><stop offset=".3" stop-color="#ffc79a" stop-opacity=".6"/><stop offset="1" stop-color="#f2a481" stop-opacity="0"/></radialGradient>
 <linearGradient id="hl" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a59ac"/><stop offset="1" stop-color="${C.hillL}"/></linearGradient>
 <linearGradient id="hr" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#a18fe2"/><stop offset="1" stop-color="#4a3b86"/></linearGradient>
 <linearGradient id="road" gradientUnits="userSpaceOnUse" x1="720" y1="330" x2="190" y2="780"><stop offset="0" stop-color="#fff3e4"/><stop offset=".5" stop-color="#ffd9b3"/><stop offset="1" stop-color="#f5ab79"/></linearGradient>
 <linearGradient id="cloth" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffa18e"/><stop offset=".5" stop-color="#ff6f59"/><stop offset="1" stop-color="#d8432e"/></linearGradient>
 <linearGradient id="pole" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d9b594"/><stop offset=".5" stop-color="#fff6ea"/><stop offset="1" stop-color="#c89a75"/></linearGradient>
 <filter id="soft" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="16"/></filter>
</defs>`;
const sky = `<rect x="-600" y="-600" width="2224" height="2224" fill="url(#sky)"/><circle cx="318" cy="352" r="330" fill="url(#glow)"/><circle cx="318" cy="352" r="82" fill="${C.sun}"/>`;
const far = `<path fill="${C.far}" opacity=".75" d="M-600 760L-60 690L70 610L150 650L262 560L380 660L520 600L700 690L860 560L960 640L1090 590L1624 700V1624H-600Z"/>`;
// 산: 왼쪽은 그늘, 오른쪽은 볕
const hill = `<path fill="url(#hl)" d="M-600 1624V1010L40 880L190 752L372 556L508 624L712 356L760 520L700 1624Z"/><path fill="url(#hr)" d="M712 356L824 500L884 486L1010 650L1090 664L1624 1010V1624H560L620 980L560 800L660 620Z"/><path fill="${C.hillD}" opacity=".28" d="M508 624L560 720L470 900L520 1624H250L330 960L280 800L372 556Z"/><path fill="${C.hillD}" opacity=".2" d="M824 500L812 640L930 800L960 1000L1100 1624H860L800 1010L740 820L760 640Z"/>`;
const trail = `<path d="${TRAIL}" transform="translate(8 46)" fill="none" stroke="#1a1238" stroke-opacity=".5" stroke-width="104" stroke-linecap="round" stroke-linejoin="round" filter="url(#soft)"/><path d="${TRAIL}" transform="translate(0 26)" fill="none" stroke="#b8683f" stroke-width="100" stroke-linecap="round" stroke-linejoin="round"/><path d="${TRAIL}" fill="none" stroke="url(#road)" stroke-width="100" stroke-linecap="round" stroke-linejoin="round"/><path d="${TRAIL}" transform="translate(-9 -25)" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>`;
const flag = `<path d="M712 372V176" stroke="#1a1238" stroke-opacity=".35" stroke-width="40" stroke-linecap="round" transform="translate(10 12)" filter="url(#soft)"/><rect x="695" y="158" width="34" height="216" rx="17" fill="url(#pole)"/><path fill="#a83320" d="M727 186C770 178 800 214 880 240C806 262 770 268 727 306Z"/><path fill="url(#cloth)" d="M727 172C770 164 800 200 880 226C806 248 770 254 727 292Z"/><path fill="#fff" opacity=".22" d="M727 172C770 164 800 200 880 226C810 222 770 210 727 214Z"/>`;
const mono = c => `<path d="${TRAIL}" fill="none" stroke="${c}" stroke-width="96" stroke-linecap="round" stroke-linejoin="round"/><path d="M712 356V176" stroke="${c}" stroke-width="40" stroke-linecap="round"/><path fill="${c}" d="M728 172L880 230L728 290Z" stroke="${c}" stroke-width="14" stroke-linejoin="round"/>`;
// 시작 화면: 새벽 산을 동그란 창으로
const round = body => `<clipPath id="rd"><circle cx="512" cy="512" r="640"/></clipPath><circle cx="512" cy="512" r="652" fill="#fff1dc" opacity=".16"/><g clip-path="url(#rd)">${body}</g>`;

const svg = (body, view = '0 0 1024 1024') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" width="100%" height="100%">${defs}${body}</svg>`;
// 안드로이드 아이콘은 가운데 2/3만 보여서 그림을 그만큼 넓게 잡아요 (안전한 원: 지름 66/108)
const WIDE = '-256 -256 1536 1536';
const JOBS = [
  ['icon.png', 1024, svg(sky + far + hill + trail + flag), true],
  ['android-icon-background.png', 1024, svg(sky + far, WIDE), true],
  ['android-icon-foreground.png', 1024, svg(hill + trail + flag, WIDE), false],
  ['android-icon-monochrome.png', 1024, svg(mono('#fff'), WIDE), false],
  ['splash-icon.png', 1024, svg(round(sky + far + hill + trail + flag), '-160 -160 1344 1344'), false],
  ['notification-icon.png', 96, svg(mono('#fff'), '80 60 880 880'), false],
  ['favicon.png', 48, svg(sky + far + hill + trail + flag), true],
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

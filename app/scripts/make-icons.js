// 앱 아이콘·시작 화면·알림 아이콘을 다시 만들어요. 그림을 고치고 싶으면 아래 숫자와 색을 바꾸고
//   node app/scripts/make-icons.js      (Playwright가 필요해요)
// 를 실행하면 app/assets 의 PNG가 모두 새로 만들어져요.
// 그림은 같은 폴더의 icon-compass.webp (GPT로 만든 나침반과 캔들을 잘라 합친 것)이에요
// 알림·테마 아이콘은 한 가지 색이어야 해서 아래에서 따로 그려요 (96칸 기준)
const { chromium } = require('playwright');
const path = require('path');
const OUT = path.resolve(__dirname, '../assets');

const IMG = 'data:image/webp;base64,' + require('fs').readFileSync(path.join(__dirname, 'icon-compass.webp')).toString('base64');
const NAVY = '<div style="position:absolute;inset:0;background:linear-gradient(#2e4670,#1b2a4a)"></div>';
const compass = h => `<img src="${IMG}" style="position:absolute;left:50%;top:50%;height:${h}%;transform:translate(-50%,-50%);filter:drop-shadow(1vw 2vw 1.6vw rgba(5,8,20,.45))">`;
// 한 가지 색: 알림·테마 아이콘
const mono = '<g fill="none" stroke="#fff" stroke-linecap="round"><circle cx="34" cy="60" r="23" stroke-width="7"/><circle cx="34" cy="27" r="6" stroke-width="4"/><path d="M62 36v34M75 22v34M88 8v34" stroke-width="3"/></g><g fill="#fff"><path d="M47 47L37 65 27 55ZM21 73L31 55 41 65Z"/><rect x="57" y="43" width="10" height="20" rx="2"/><rect x="70" y="29" width="10" height="20" rx="2"/><rect x="83" y="15" width="10" height="20" rx="2"/></g>';
const svg = (body, view) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" width="100%" height="100%">${body}</svg>`;
// 안드로이드 아이콘은 가운데 2/3만 보여서 그림을 그만큼 넓게 잡아요 (안전한 원: 지름 66/108)
const WIDE = '-41 -39 178 178';
const JOBS = [
  ['icon.png', 1024, NAVY + compass(72), true],
  ['android-icon-background.png', 1024, NAVY, true],
  // 안드로이드는 가운데 원(지름 66/108)만 확실히 보여서 나침반을 그 안에 넣어요
  ['android-icon-foreground.png', 1024, compass(46), false],
  ['android-icon-monochrome.png', 1024, svg(mono, '-30 -34 160 160'), false],
  ['splash-icon.png', 1024, compass(78), false],
  ['notification-icon.png', 96, svg(mono, '4 -4 94 94'), false],
  ['favicon.png', 48, NAVY + compass(76), true],
];
(async () => {
  const b = await chromium.launch();
  for (const [name, size, body, opaque] of JOBS) {
    const p = await b.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    await p.setContent(`<body style="margin:0;background:transparent;width:${size}px;height:${size}px;overflow:hidden;position:relative">${body}</body>`);
    await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(OUT, name), omitBackground: !opaque });
    await p.close();
    console.log(name, size);
  }
  await b.close();
})();

// 앱 아이콘·시작 화면·알림 아이콘을 다시 만들어요. 그림을 고치고 싶으면 아래 숫자와 색을 바꾸고
//   node app/scripts/make-icons.js      (Playwright가 필요해요)
// 를 실행하면 app/assets 의 PNG가 모두 새로 만들어져요.
// 그림은 같은 폴더의 icon-pig.webp (GPT로 만든 돼지 저금통)예요. 다른 그림으로 바꾸려면 1024×1024로 덮어써요.
// 알림·테마 아이콘은 한 가지 색이어야 해서 아래에서 따로 그려요 (96칸 기준)
const { chromium } = require('playwright');
const path = require('path');
const OUT = path.resolve(__dirname, '../assets');

const PIG = 'data:image/webp;base64,' + require('fs').readFileSync(path.join(__dirname, 'icon-pig.webp')).toString('base64');
// 넓은 그림: 바탕을 가장자리 색으로 이어서, 안드로이드가 동그랗게 잘라도 돼지가 다 보이게 해요
const wide = z => `<div style="position:absolute;inset:0;background:url(${PIG}) 50% 50%/${z * 3}%;filter:blur(60px);transform:scale(1.3)"></div><div style="position:absolute;inset:0;background:linear-gradient(#feb70d,#fdc03c)"></div><img src="${PIG}" style="position:absolute;left:${(100 - z) / 2}%;top:${(100 - z) / 2}%;width:${z}%;-webkit-mask:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent),linear-gradient(transparent,#000 10%,#000 87%,transparent);-webkit-mask-composite:source-in">`;
const full = `<img src="${PIG}" style="width:100%;display:block">`;
// 한 가지 색: 알림·테마 아이콘 (눈과 동전 구멍은 비워요)
const mono = `<mask id="M"><rect x="-200" y="-200" width="500" height="500" fill="#fff"/><circle cx="32" cy="45" r="4"/><path d="M46 35h15" stroke="#000" stroke-width="4.5" stroke-linecap="round"/></mask><g fill="#fff" stroke="#fff" mask="url(#M)"><path d="M31 72v10M62 72v10" stroke-width="12" stroke-linecap="round"/><path d="M80 48c9-1 8-9 2-8" fill="none" stroke-width="5" stroke-linecap="round"/><ellipse cx="47" cy="54" rx="34" ry="26"/><path d="M29 31L25 17 42 26Z" stroke-width="6" stroke-linejoin="round"/><ellipse cx="19" cy="55" rx="11" ry="9"/><circle cx="54" cy="14" r="9"/></g>`;

const svg = (body, view) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" width="100%" height="100%">${body}</svg>`;
// 안드로이드 아이콘은 가운데 2/3만 보여서 그림을 그만큼 넓게 잡아요 (안전한 원: 지름 66/108)
const WIDE = '-41 -39 178 178';
const JOBS = [
  ['icon.png', 1024, full, true],
  ['android-icon-background.png', 1024, wide(72), true],
  ['android-icon-foreground.png', 1024, '', false], // 돼지는 바탕 그림에 들어 있어서 비워 둬요
  ['android-icon-monochrome.png', 1024, svg(mono, WIDE), false],
  ['splash-icon.png', 1024, `<div style="width:100%;height:100%;border-radius:50%;overflow:hidden;position:relative">${wide(86)}</div>`, false],
  ['notification-icon.png', 96, svg(mono, '2 0 92 92'), false],
  ['favicon.png', 48, full, true],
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

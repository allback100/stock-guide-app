// 속도: 휴대폰처럼 CPU를 4배 느리게 하고, 화면을 다시 그리는 데 걸리는 시간을 재요
const {chromium}=require('playwright');const {open}=require('./_seed');
(async()=>{const b=await chromium.launch();const p=await open(b,[]);const cdp=await p.context().newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
const t=async(label,sel,lim)=>{await p.waitForTimeout(60);const ms=await p.evaluate(s=>{const e=document.querySelector(s);const t0=performance.now();e.click();return performance.now()-t0},sel);R.push([label,ms,lim]);};const R=[];
await t('홈 → 시장지표 탭','.tabs [data-tab=market]',150);
await t('코스피 열기 (일주일)','.item[data-act=inst][data-id=kospi]',300);
await t('1년 캔들 250개','#ixwrap [data-act=iper][data-p="1Y"]',300);
await t('기간 한 칸 이동','#ixwrap [data-act=wmove][data-d="-1"]',300);
await t('당일','#ixwrap [data-act=iper][data-p="1D"]',300);
await t('1분 (막대 390개)','#ixwrap [data-act=dint][data-m="1"]',400);
await t('홈으로','.tabs [data-tab=home]',150);
await t('종목 검색 열기','[data-act=search]',150);
await p.keyboard.press('Escape');await t('계산기 메뉴','[data-act=calcmenu]',150);
await t('환율 계산기','.cm[data-act=fxopen]',200);
const bad=R.filter(([,ms,l])=>ms>l);
R.forEach(([l,ms,lim])=>console.log(`${ms>lim?'느림':'OK  '} ${l}: ${ms.toFixed(0)}ms (기준 ${lim}ms, CPU 4배 느리게)`));
console.log('에러',p.errs.length?p.errs:'없음');await b.close();process.exit(bad.length||p.errs.length?1:0)})();

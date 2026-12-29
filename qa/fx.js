// 환율 계산기: 계산·쉼표 입력·맞바꾸기·통화 고르기·자주 쓰는 금액·은행 환전·저장, 폭 390/360/320
const {chromium}=require('playwright');const URLX='file://'+require('path').resolve(__dirname,'../index.html');
(async()=>{const b=await chromium.launch();const errs=[],R=[];const ok=(c,m)=>R.push((c?'OK  ':'BAD ')+m);
for(const [w,theme,pal] of [[390,'light','honey'],[360,'dark','grape'],[320,'light','sky']]){
const ctx=await b.newContext({viewport:{width:w,height:844},deviceScaleFactor:2});
await ctx.addInitScript(([t,p])=>localStorage.setItem('jusik-gilljabi-v1',JSON.stringify({theme:t,pal:p,sim:false})),[theme,pal]);
const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.goto(URLX);await p.waitForTimeout(200);
if(w===390){
 await p.click('.quick [data-act=calcmenu]');await p.click('.cm[data-act=fxopen]');ok((await p.textContent('#sheet-t'))==='계산기'&&await p.getAttribute('.cm[data-act=fxopen]','aria-pressed')==='true','opens from home');
 ok((await p.inputValue('#fx-amt'))==='100','default 100');
 ok((await p.textContent('#fx-out'))==='134,250','100 USD = 134,250 '+(await p.textContent('#fx-out')));
 ok((await p.textContent('#fx-read-to'))==='13만 4,250원','korean reading '+(await p.textContent('#fx-read-to')));
 await p.fill('#fx-amt','');await p.type('#fx-amt','2500.5');ok((await p.inputValue('#fx-amt'))==='2,500.5','live commas '+(await p.inputValue('#fx-amt')));
 ok((await p.textContent('#fx-out'))==='3,356,921','2500.5 USD '+(await p.textContent('#fx-out')));
 await p.click('[data-act=fxswap]');ok((await p.textContent('[data-act=fxpick][data-w=from] b'))?.startsWith('KRW'),'swap');
 await p.click('.fxclr');ok((await p.inputValue('#fx-amt'))===''&&(await p.textContent('#fx-out'))==='0','clear');
 await p.click('[data-act=fxq][data-v="100000"]');await p.click('[data-act=fxq][data-v="100000"]');await p.click('[data-act=fxq][data-v="10000"]');ok((await p.inputValue('#fx-amt'))==='210,000','accumulate 10만+10만+1만 '+(await p.inputValue('#fx-amt')));
 await p.click('.fxclr');await p.click('[data-act=fxq][data-v="1000000"]');ok((await p.textContent('#fx-out'))==='744.88','1,000,000 KRW = 744.88 USD '+(await p.textContent('#fx-out')));
 ok((await p.textContent('#fx-bank')).includes('달러를 사면'),'bank buy line');
 await p.click('[data-act=fxpref][data-v="0.9"]');ok((await p.textContent('#fx-bank')).includes('1,344.85'),'pref 90% buy rate '+(await p.textContent('.fxbk')).replace(/\s+/g,' '));
 await p.click('[data-act=fxpref][data-v="0"]');
 await p.click('[data-act=fxpick][data-w=to]');ok(await p.locator('.fxopt').count()===6,'picker 6');
 await p.click('.fxopt[data-c=JPY]');ok((await p.textContent('[data-act=fxpick][data-w=to] b')).startsWith('JPY'),'pick JPY');
 ok((await p.textContent('#fx-out'))==='110,461','1,000,000 KRW = 110,461 JPY '+(await p.textContent('#fx-out')));
 const saved=await p.evaluate(()=>localStorage.getItem('jusik-gilljabi-v1'));const p2=await b.newPage();await p2.goto(URLX);await p2.evaluate(v=>localStorage.setItem('jusik-gilljabi-v1',v),saved);await p2.reload();await p2.click('.quick [data-act=calcmenu]');await p2.click('.cm[data-act=fxopen]');ok((await p2.inputValue('#fx-amt'))==='1,000,000'&&(await p2.textContent('[data-act=fxpick][data-w=to] b')).startsWith('JPY'),'persisted after reload');await p2.close();
 // 여러 통화
 await p.click('[data-act=fxmode][data-v=multi]');await p.click('[data-act=fxclr][data-w=kamt]');
 await p.click('[data-act=fxqk][data-v="1000000"]');ok((await p.inputValue('#fx-kamt'))==='1,000,000','multi 100만');
 ok((await p.textContent('#fx-m-USD'))==='744.88'&&(await p.textContent('#fx-m-JPY'))==='110,461','multi values');
 await p.click('[data-act=fxpref][data-v="0.5"]');ok((await p.textContent('#fx-mb-USD')).includes('우대 50% 받으면 738.42'),'multi pref50 '+(await p.textContent('#fx-mb-USD')));
 await p.fill('#fx-kamt','');await p.type('#fx-kamt','2000000');ok((await p.textContent('#fx-m-USD'))==='1,489.76','multi live typing '+(await p.textContent('#fx-m-USD')));
 await p.click('.fxrow[data-c=EUR]');ok((await p.textContent('[data-act=fxpick][data-w=to] b')).startsWith('EUR')&&(await p.inputValue('#fx-amt'))==='2,000,000','row -> two currency EUR');
 // 미국 주식
 await p.click('[data-act=fxmode][data-v=us]');await p.click('[data-act=fxsc][data-c=NWTK]');await p.click('[data-act=fxclr][data-w=qty]');
 await p.click('[data-act=fxqq][data-v="10"]');await p.click('[data-act=fxqq][data-v="1"]');ok((await p.inputValue('#fx-qty'))==='11','qty accumulate 11');
 ok((await p.textContent('#fx-s-usd'))==='$4,535.30','usd 11 x 412.30 '+(await p.textContent('#fx-s-usd')));
 ok((await p.textContent('#fx-s-base'))==='6,088,640원','base krw '+(await p.textContent('#fx-s-base')));
 ok((await p.textContent('#fx-s-cost'))==='6,119,083원','cost pref50 '+(await p.textContent('#fx-s-cost')));
 await p.click('[data-act=fxtostock]');ok(await p.evaluate(()=>document.getElementById('sheet').hidden)&&(await p.textContent('h1')).includes('Northwind'),'go to stock');
}
await p.click('.tabs [data-act=tab][data-tab=market]');await p.screenshot({path:`/tmp/sg-shots/fx-mkt-${w}.png`});
await p.click('.fxentry');await p.waitForTimeout(100);await p.screenshot({path:`/tmp/sg-shots/fx-${w}-${theme}.png`});
const ov=await p.evaluate(()=>[document.documentElement.scrollWidth>innerWidth,[...document.querySelectorAll('#sheet *')].filter(e=>{if(e.closest('.chips'))return false;const r=e.getBoundingClientRect();return r.width&&(r.right>innerWidth+1||r.left<-1)}).length]);ok(!ov[0]&&!ov[1],w+' no overflow '+ov);
await ctx.close()}
console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('BAD')).length,'BAD','errors',errs.length?errs:'none');await b.close();process.exit(R.some(x=>x.startsWith('BAD'))||errs.length?1:0)})();

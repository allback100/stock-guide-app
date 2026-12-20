// 환율 계산기: 계산·쉼표 입력·맞바꾸기·통화 고르기·자주 쓰는 금액·은행 환전·저장, 폭 390/360/320
const {chromium}=require('playwright');const URLX='file://'+require('path').resolve(__dirname,'../index.html');
(async()=>{const b=await chromium.launch();const errs=[],R=[];const ok=(c,m)=>R.push((c?'OK  ':'BAD ')+m);
for(const [w,theme,pal] of [[390,'light','forest'],[360,'dark','forest'],[320,'light','navy']]){
const ctx=await b.newContext({viewport:{width:w,height:844},deviceScaleFactor:2});
await ctx.addInitScript(([t,p])=>localStorage.setItem('jusik-gilljabi-v1',JSON.stringify({theme:t,pal:p})),[theme,pal]);
const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.goto(URLX);await p.waitForTimeout(200);
if(w===390){
 await p.click('.hero [data-act=fxopen]');ok((await p.textContent('#sheet-t'))==='환율 계산기','opens from home');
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
 await p.click('[data-act=fxpick][data-w=to]');ok(await p.locator('.fxopt').count()===6,'picker 6');
 await p.click('.fxopt[data-c=JPY]');ok((await p.textContent('[data-act=fxpick][data-w=to] b')).startsWith('JPY'),'pick JPY');
 ok((await p.textContent('#fx-out'))==='110,461','1,000,000 KRW = 110,461 JPY '+(await p.textContent('#fx-out')));
 const saved=await p.evaluate(()=>localStorage.getItem('jusik-gilljabi-v1'));const p2=await b.newPage();await p2.goto(URLX);await p2.evaluate(v=>localStorage.setItem('jusik-gilljabi-v1',v),saved);await p2.reload();await p2.click('.hero [data-act=fxopen]');ok((await p2.inputValue('#fx-amt'))==='1,000,000'&&(await p2.textContent('[data-act=fxpick][data-w=to] b')).startsWith('JPY'),'persisted after reload');await p2.close();
 await p.click('[data-act=close]');
}
await p.click('.tabs [data-act=tab][data-tab=market]');await p.screenshot({path:`/tmp/sg-shots/fx-mkt-${w}.png`});
await p.click('.fxentry');await p.waitForTimeout(100);await p.screenshot({path:`/tmp/sg-shots/fx-${w}-${theme}.png`});
const ov=await p.evaluate(()=>[document.documentElement.scrollWidth>innerWidth,[...document.querySelectorAll('#sheet *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>innerWidth+1||r.left<-1)}).length]);ok(!ov[0]&&!ov[1],w+' no overflow '+ov);
await ctx.close()}
console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('BAD')).length,'BAD','errors',errs.length?errs:'none');await b.close();process.exit(R.some(x=>x.startsWith('BAD'))||errs.length?1:0)})();

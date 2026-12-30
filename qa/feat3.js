// 개선: 휴장일 추가, 정보 창 위치, 눈금 글자 크기, 홈에 보일 것, 백업 알림
const {chromium}=require('playwright');const URL='file://'+require('path').resolve(__dirname,'../index.html');
(async()=>{const b=await chromium.launch();const errs=[],R=[];const ok=(c,m)=>R.push((c?'OK  ':'BAD ')+m);
const mk=async(store,now,w=390)=>{const ctx=await b.newContext({viewport:{width:w,height:844}});await ctx.addInitScript(n=>{if(n)window.__NOW=n},now);const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(URL);
 await p.evaluate(v=>localStorage.setItem('jusik-gilljabi-v1',v),JSON.stringify(Object.assign({sim:false,onb:true},store||{})));await p.reload();await p.waitForTimeout(300);return p};
// 1) 휴장일
for(const [iso,want] of [['2027-05-05T01:00:00Z','한국 오늘 휴장 (어린이날)'],['2027-09-15T01:00:00Z','한국 오늘 휴장 (추석)'],['2027-08-16T01:00:00Z','한국 오늘 휴장 (광복절 대체공휴일)'],['2027-05-06T01:00:00Z','한국 장 열림']]){
 const p=await mk(null,iso);const t=(await p.textContent('.mstat')).replace(/\s+/g,' ');ok(t.includes(want),iso+' → '+t);await p.context().close()}
let p=await mk(null,'2027-11-25T03:00:00Z');ok((await p.textContent('.mstat')).includes('11/26(금) 밤 23:30'),'US Thanksgiving skipped: '+(await p.textContent('.mstat')).replace(/\s+/g,' '));
await p.click('.mstat');ok((await p.textContent('#sheet')).includes('추수감사절'),'hours sheet lists extra holiday');await p.context().close();
// 2) 정보 창: 손가락 반대쪽
p=await mk();await p.click('.tabs [data-act=tab][data-tab=market]');await p.evaluate(()=>{if(document.querySelector('[data-act=mopen][data-id=kospi]').getAttribute('aria-expanded')!=='true')document.querySelector('[data-act=mopen][data-id=kospi]').click()});await p.click('.mdet [data-act=inst][data-id=kospi]');await p.click('[data-act=itab][data-v=chart]');
const cb=await (await p.$('#ixwrap .chart.dchart')).boundingBox();
await p.mouse.move(cb.x+cb.width*.9,cb.y+60);let tb=await (await p.$('#ixwrap .tip')).boundingBox();ok(tb.x+tb.width<cb.x+cb.width*.9,'finger right → tip does not cover finger');
await p.mouse.move(cb.x+cb.width*.1,cb.y+60);tb=await (await p.$('#ixwrap .tip')).boundingBox();ok(tb.x>cb.x+cb.width*.1,'finger left → tip does not cover finger');
// 3) 눈금 글자 12px 이상 (가장 작은 글자 크기 설정에서)
await p.context().close();p=await mk({font:0},null,360);await p.click('.tabs [data-act=tab][data-tab=market]');await p.evaluate(()=>{if(document.querySelector('[data-act=mopen][data-id=kospi]').getAttribute('aria-expanded')!=='true')document.querySelector('[data-act=mopen][data-id=kospi]').click()});await p.click('.mdet [data-act=inst][data-id=kospi]');await p.click('[data-act=itab][data-v=chart]');
const fsz=await p.$$eval('#ixwrap .yl, #ixwrap .pl, #ixwrap .dates',x=>Math.min(...x.map(e=>parseFloat(getComputedStyle(e).fontSize))));ok(fsz>=12,'axis text ≥12px: '+fsz);
await p.context().close();
// 4) 홈에 보일 것
p=await mk();await p.click('[data-act=settings]');await p.click('[data-k=homep] summary');await p.click('[data-act=homep][data-k=brief]');await p.click('[data-act=homep][data-k=mkt]');await p.click('[data-act=close]');
ok(!(await p.$('.mstat'))&&!(await p.$('.hband'))&&!!(await p.$('.sx4')),'brief + market status hidden');
await p.reload();await p.waitForTimeout(200);ok(!(await p.$('.mstat')),'hide persists');
await p.click('[data-act=settings]');await p.click('[data-k=homep] summary');await p.click('[data-act=homep][data-k=mkt]');await p.click('[data-act=close]');ok(!!(await p.$('.mstat')),'show again');
await p.context().close();
// 5) 백업 알림
p=await mk({port:[{id:'a',c:'000010',q:1,p:70000,fx:null}]},'2026-12-21T01:00:00Z');ok(!!(await p.$('.bknudge')),'nudge when never backed up');
await p.click('[data-act=hseg][data-v=todo]');await p.click('[data-act=bksnooze]');ok(!(await p.$('.bknudge')),'snooze hides');await p.context().close();
p=await mk({port:[{id:'a',c:'000010',q:1,p:70000,fx:null}],bkAt:'2026-12-01T00:00:00Z'},'2026-12-21T01:00:00Z');ok(!(await p.$('.bknudge')),'recent backup → no nudge');await p.context().close();
p=await mk({port:[{id:'a',c:'000010',q:1,p:70000,fx:null}],bkAt:'2026-10-01T00:00:00Z'},'2026-12-21T01:00:00Z');ok((await p.textContent('.bknudge')).includes('30일이 지났어요'),'old backup nudge');await p.context().close();
p=await mk({},'2026-12-21T01:00:00Z');ok(!(await p.$('.bknudge')),'no records → no nudge');await p.context().close();
console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('BAD')).length,'BAD','errors',errs.length?errs:'none');await b.close();process.exit(R.some(x=>x.startsWith('BAD'))||errs.length?1:0)})();

// 장 열림 표시 · 종목 검색 · 내 주식 장부 · 투자 계산기
const {chromium}=require('playwright');const URL='file://'+require('path').resolve(__dirname,'../index.html');
(async()=>{const b=await chromium.launch();const errs=[],R=[];const ok=(c,m)=>R.push((c?'OK  ':'BAD ')+m);
const page=async(now,store)=>{const ctx=await b.newContext({viewport:{width:390,height:844}});await ctx.addInitScript(n=>{if(n)window.__NOW=n},now);const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(URL);await p.evaluate(s=>localStorage.setItem('jusik-gilljabi-v1',JSON.stringify(s)),store||{sim:false});await p.reload();await p.waitForTimeout(150);return p};
const badge=async p=>(await p.textContent('.mstat')).replace(/\s+/g,' ').trim();
// 1) 장 열림
for(const [iso,kr,us] of [
 ['2026-12-21T01:00:00Z','한국 장 열림 · 마감까지 5시간 30분','미국 장 · 오늘 밤 23:30 열려요'],
 ['2026-12-25T02:00:00Z','한국 오늘 휴장 (성탄절)','미국 장 · 12/28(월) 밤 23:30 열려요'],
 ['2026-12-21T15:30:00Z','한국 장 열리기 전','미국 장 열림 · 마감까지 5시간 30분'],
 ['2027-01-04T00:30:00Z','한국 곧 열려요 · 10:00',''],
 ['2027-03-15T14:00:00Z','한국 장 마감','미국 장 열림 · 마감까지 6시간'],
 ['2026-12-21T06:25:00Z','한국 마감 동시호가 · 15:30 마감','']]){
 const p=await page(iso);const t=await badge(p);ok(t.includes(kr)&&t.includes(us),`${iso} → ${t}`);
 if(iso.startsWith('2026-12-25')){await p.click('.mstat');const s=await p.textContent('#sheet');ok(s.includes('다음 개장 12/28(월) 09:00')&&s.includes('서머타임이 아니에요'),'hours sheet');}
 if(iso.startsWith('2027-03-15')){await p.click('.mstat');ok((await p.textContent('#sheet')).includes('22:30~05:00'),'DST US hours 22:30~05:00')}
 await p.context().close()}
// 2) 검색
let p=await page();
await p.click('.hero [data-act=search]');await p.type('#sq','ㅎㅂ');
let names=await p.$$eval('#sres .srow .wl b',x=>x.map(y=>y.textContent));ok(names.length===1&&names[0]==='한빛반도체','초성 ㅎㅂ → '+names.join(','));
await p.fill('#sq','');await p.type('#sq','000020');ok((await p.textContent('#sres')).includes('대양로직스'),'code search');
await p.fill('#sq','');await p.type('#sq','north');ok((await p.textContent('#sres .srow b')).includes('Northwind'),'english search');
await p.fill('#sq','');await p.type('#sq','달러');ok((await p.textContent('#sres')).includes('원/달러'),'indicator search');
await p.fill('#sq','');await p.type('#sq','zzz');ok((await p.textContent('#sres')).includes('맞는 종목이 없어요'),'no result');
await p.fill('#sq','');await p.type('#sq','바다');await p.click('#sres .srow');ok((await p.textContent('h1')).includes('바다조선'),'go to stock');
await p.click('.tabs [data-tab=home]');await p.click('.hero [data-act=search]');ok((await p.textContent('#sres')).includes('최근 본 종목')&&(await p.textContent('#sres .machips')).includes('바다조선'),'recent');
await p.click('[data-act=close]');
// 3) 장부
await p.click('.pfcard');ok((await p.textContent('main')).includes('아직 기록이 없어요'),'empty port');
const add=async(c,q,pr,fx)=>{await p.click('[data-act=pfnew]');await p.selectOption('#pf-c',c);await p.fill('#pf-q',q);await p.fill('#pf-p',pr);if(fx)await p.fill('#pf-fx',fx);await p.click('[data-act=pfsave]')};
await p.click('[data-act=pfnew]');await p.fill('#pf-q','0');await p.click('[data-act=pfsave]');ok((await p.textContent('#pf-msg')).includes('1주 이상'),'validation');await p.click('[data-act=pfcancel]');
await add('000010','10','74000');await add('000020','20','47000');await add('NWTK','3','390','1320');
let hero=(await p.textContent('.pfhero')).replace(/\s+/g,' ');ok(hero.includes('3,347,538원')&&hero.includes('+123,138원 (+3.82%)')&&hero.includes('3,224,400원'),'totals '+hero);
await add('000010','10','82800');await p.click('.pfrow[aria-label^="한빛반도체"]');ok(await p.inputValue('#pf-q')==='20'&&await p.inputValue('#pf-p')==='78,400','merge avg 78,400');await p.click('[data-act=pfcancel]');
await p.click('.pfrow >> nth=1');await p.click('[data-act=pfavg]');ok((await p.textContent('#sheet-t'))==='계산기'&&(await p.inputValue('#ic-q1'))==='20','port → avg calc prefill');
await p.click('[data-act=close]');await p.reload();await p.waitForTimeout(150);
ok((await p.textContent('.pfcard')).replace(/\s+/g,' ').includes('3종목'),'persist + home card');
p.on('dialog',d=>d.accept());await p.click('.pfcard');await p.click('.pfrow >> nth=1');await p.click('[data-act=pfdel]');ok(await p.locator('.pfrow').count()===2,'delete');await p.click('.tabs [data-tab=home]');
// 종목 화면에서 기록
await p.click('.hero [data-act=search]');await p.type('#sq','청솔');await p.click('#sres .srow');await p.click('[data-act=pfadd]');ok((await p.inputValue('#pf-p'))==='112,000','add from stock page prefill price');await p.click('[data-act=pfcancel]');
// 4) 계산기
await p.click('.tabs [data-tab=home]');await p.click('.quick [data-act=calcmenu]');ok(await p.locator('.cm').count()===4,'calc menu 4');
await p.click('.cm[data-act=icavg]');await p.fill('#ic-q1','');await p.type('#ic-q1','10');await p.fill('#ic-p1','');await p.type('#ic-p1','80000');await p.fill('#ic-q2','');await p.type('#ic-q2','5');await p.fill('#ic-p2','');await p.type('#ic-p2','70000');await p.fill('#ic-now','');await p.type('#ic-now','70000');
let res=((await p.textContent('#ic-res'))+(await p.textContent('#ic-more'))).replace(/\s+/g,' ');ok(res.includes('76,667원')&&res.includes('4.17% 낮아져요')&&res.includes('본전까지 필요한 상승+9.52%'),'avg '+res.slice(0,120));
await p.evaluate(()=>document.activeElement.blur());await p.waitForTimeout(260);await p.click('.cm[data-act=icret]');await p.fill('#ic-rb','70,000');await p.type('#ic-rb','');await p.fill('#ic-rq','');await p.type('#ic-rq','10');await p.fill('#ic-rs','');await p.type('#ic-rs','77000');
res=((await p.textContent('#ic-res'))+(await p.textContent('#ic-more'))).replace(/\s+/g,' ');ok(res.includes('+70,000원')&&res.includes('+10.00%')&&res.includes('91,000원'),'ret + target table');
await p.evaluate(()=>document.activeElement.blur());await p.waitForTimeout(260);await p.click('.cm[data-act=ictaxo]');await p.click('[data-act=ictm][data-v=kr]');await p.click('[data-act=icfee][data-v="0.015"]');await p.click('[data-act=ictax][data-v="0.20"]');
for(const [k,v] of [['tb','70000'],['ts','77000'],['tq','10']]){await p.fill('#ic-'+k,'');await p.type('#ic-'+k,v)}
res=((await p.textContent('#ic-res'))+(await p.textContent('#ic-more'))).replace(/\s+/g,' ');ok(res.includes('+68,240원')&&res.includes('1,540원'),'tax kr '+res.slice(0,90));
await p.click('[data-act=ictm][data-v=us]');for(const [k,v] of [['tb','100'],['ts','150'],['tq','10']]){await p.fill('#ic-'+k,'');await p.type('#ic-'+k,v)}
res=((await p.textContent('#ic-res'))+(await p.textContent('#ic-more'))).replace(/\s+/g,' ');ok(res.includes('+668,901원')&&res.includes('양도세'),'tax us '+res.slice(0,90));
console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('BAD')).length,'BAD','errors',errs.length?errs:'none');await b.close();process.exit(R.some(x=>x.startsWith('BAD'))||errs.length?1:0)})();

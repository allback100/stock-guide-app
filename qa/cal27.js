// 1년치 일정·오류 기록·새로워진 점 (약 20초). 날짜는 앱과 따로 적은 정답표(기관 발표·보도)와 비교해요
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');const F=path.resolve(__dirname,'../index.html'),PORT=8200+process.pid%700,URL=`http://localhost:${PORT}/`;/* 파일로 바로 열면 크롬이 새로 고침 때 저장 값을 잃을 때가 있어서, 앱처럼 웹 주소로 열어요 */
const SV=require('http').createServer((q,r)=>{r.setHeader('content-type','text/html;charset=utf-8');r.end(fs.readFileSync(F))}).listen(PORT);
const src=fs.readFileSync(F,'utf8'),code=src.slice(src.indexOf('const SRC={bls'),src.indexOf('const EVI='));
const {EV,HOLX}=new Function(code+';return {EV,HOLX}')();
const R=[],ok=(c,m)=>R.push((c?'OK  ':'BAD ')+m);
const ds=(re,from='2027-03-01')=>EV.filter(e=>re.test(e.name)&&e.d>=from).map(e=>e.d+(e.t?' '+e.t:'')).join(',');
const W={
 '미국 고용':[/미국 고용/,'2027-03-05 22:30,2027-04-02 21:30,2027-05-07 21:30,2027-06-04 21:30,2027-07-02 21:30,2027-08-06 21:30,2027-09-03 21:30,2027-10-08 21:30,2027-11-05 21:30,2027-12-03 22:30'],
 'CPI':[/미국 소비자물가/,'2027-03-10 22:30,2027-04-13 21:30,2027-05-12 21:30,2027-06-10 21:30,2027-07-14 21:30,2027-08-11 21:30,2027-09-14 21:30,2027-10-14 21:30,2027-11-10 22:30,2027-12-10 22:30'],
 'FOMC':[/FOMC 금리/,'2027-03-18 03:00,2027-04-29 03:00,2027-06-10 03:00,2027-07-29 03:00,2027-09-16 03:00,2027-11-18 04:00,2028-01-27 04:00'],
 '한국은행':[/한국은행/,'2027-04-09 10:00,2027-05-27 10:00,2027-07-15 10:00,2027-08-26 10:00,2027-10-15 10:00,2027-11-25 10:00'],
 '일본은행':[/일본은행/,'2027-03-18 12:00,2027-04-28 12:00,2027-06-11 12:00,2027-07-22 12:00,2027-09-22 12:00,2027-10-29 12:00,2027-12-17 12:00'],
 '한국 GDP':[/한국 .분기 GDP/,'2027-04-22 08:00,2027-07-22 08:00,2027-10-26 08:00'],
 '한국 마녀':[/네 마녀.*한국/,'2027-03-11 15:20,2027-06-10 15:20,2027-09-09 15:20,2027-12-09 15:20,2028-03-09 15:20'],
 '미국 마녀':[/네 마녀.*미국/,'2027-03-19 22:30,2027-06-17 22:30,2027-09-17 22:30,2027-12-17 23:30,2028-03-17 22:30']};
for(const k in W){const g=ds(W[k][0]);ok(g===W[k][1],k+' 날짜 '+g.split(',').length+'개'+(g===W[k][1]?'':' → '+g))}
/* 서머타임: 뉴욕 시각으로 되돌리면 늘 같은 시각이어야 해요 */
const ny=e=>new Date(e.d+'T'+e.t+':00+09:00').toLocaleTimeString('en-GB',{timeZone:'America/New_York',hour:'2-digit',minute:'2-digit'});
for(const [re,t] of [[/미국 (고용|소비자|생산자|소매|PCE|GDP)/,'08:30'],[/^미국 FOMC|의사록/,'14:00'],[/ISM/,'10:00']]){const b=EV.filter(e=>re.test(e.name)&&ny(e)!==t);ok(!b.length,'뉴욕 시각 '+t+' '+b.map(e=>e.id+' '+ny(e)).join())}
ok(new Set(EV.map(e=>e.id)).size===EV.length,'이름표 겹침 없음 '+EV.length+'개');
ok(!EV.some(e=>e.src!=='sample'&&e.d>='2027-02-18'&&(e.est||e.prev)),'먼 일정에 지어 낸 예상치 없음');
const hol=c=>new Set(EV.filter(e=>e.c===c&&e.cat==='휴장'&&!/거래일/.test(e.name)).map(e=>e.d));
const we=EV.filter(e=>[0,6].includes(new Date(e.d+'T12:00:00Z').getUTCDay())&&!/수출입동향|CES/.test(e.name));ok(!we.length,'주말에 잡힌 일정 없음 '+we.map(e=>e.id+' '+e.d));
const cl=EV.filter(e=>e.c==='kr'&&/마녀|MSCI|한국은행|거래일|배당|GDP/.test(e.name)&&hol('kr').has(e.d));ok(!cl.length,'한국 휴장일과 겹침 없음 '+cl.map(e=>e.id));
ok(['2027-05-03','2027-07-19','2028-01-26','2028-01-27','2028-01-28','2028-03-01'].every(d=>hol('kr').has(d))&&!hol('kr').has('2027-07-16'),'한국 휴장일');
ok(EV.every(e=>e.src),'모든 일정에 출처');
(async()=>{const b=await chromium.launch(),errs=[];
 const mk=async(now,w=360,store={})=>{const c=await b.newContext({viewport:{width:w,height:800},locale:'ko-KR',timezoneId:'Asia/Seoul',permissions:['clipboard-read','clipboard-write']});await c.clock.setFixedTime(new Date(now));await c.addInitScript(s=>{if(!localStorage.getItem('jusik-gilljabi-v1'))localStorage.setItem('jusik-gilljabi-v1',JSON.stringify({onb:true,...s}))},store);const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(URL);return p};
 const cal=async p=>{await p.click('.tabs [data-tab=market]');await p.click('main [data-act=tab][data-tab=cal]');await p.click('[data-act=calf]')};
 for(const [now,m,n] of [['2026-12-29T10:00:00+09:00','2026-12',16],['2027-06-10T10:00:00+09:00','2027-06',11],['2028-01-05T10:00:00+09:00','2028-01',4],['2028-05-01T10:00:00+09:00','2028-03',1]])for(const w of [280,360,412,820]){
  const p=await mk(now,w,w===280?{font:3}:{});await cal(p);const r=await p.evaluate(()=>{const a=document.querySelector('.mons [aria-pressed=true]'),q=a.getBoundingClientRect(),v=a.parentNode.getBoundingClientRect();return {m:a.dataset.m,n:document.querySelectorAll('.mons button').length,vis:q.left>=v.left-1&&q.right<=v.right+1,over:document.documentElement.scrollWidth>innerWidth}});
  ok(r.m===m&&r.n===n&&r.vis&&!r.over,`달 고르기 ${now.slice(0,10)} 폭 ${w}: ${JSON.stringify(r)}`);await p.context().close()}
 let p=await mk('2026-12-29T10:00:00+09:00');await cal(p);let sum=0;for(const m of await p.$$eval('.mons button',x=>x.map(e=>e.dataset.m))){await p.click(`.mons [data-m="${m}"]`);const past=await p.$('[data-act=calpast]');if(past)await past.click();const n=await p.locator('.ev').count();sum+=n;if(!n)ok(false,m+' 일정이 비어 있음')}ok(sum===EV.length,`모든 달을 열어 센 일정 ${sum}/${EV.length}`);
 await p.click('.mons [data-m="2027-07"]');await p.click('[data-act=calv][data-v=grid]');await p.click('[data-act=cald][data-d="2027-07-19"]');ok((await p.innerText('#main')).includes('한국 증시 휴장 · 제헌절 대체공휴일'),'달력에서 제헌절 대체공휴일');await p.context().close();
 for(const [t,w] of [['2027-05-03T10:30:00+09:00','휴장 (노동절 대체공휴일)'],['2027-07-19T10:30:00+09:00','휴장 (제헌절 대체공휴일)'],['2028-01-03T09:40:00+09:00','10:00'],['2028-01-27T10:30:00+09:00','휴장 (설날)'],['2028-02-01T10:30:00+09:00','장 열림']]){p=await mk(t);const x=await p.innerText('.mstat');ok(x.includes(w),t.slice(0,10)+' '+x.split('\n')[0]);await p.context().close()}
 /* 오류 기록 */
 p=await mk('2026-12-29T10:00:00+09:00',360,{port:[{id:'a',c:'000010',q:7,p:71234,fx:null}]});await p.click('[data-act=settings]');ok((await p.innerText('#sheet [data-act=newsv]')).includes('새 소식'),'새 소식 표시');
 await p.click('[data-act=newsv]');const nv=await p.innerText('#sheet');ok(nv.includes('1.8.0')&&nv.includes('1.7.0')&&nv.includes('1.6.0')&&nv.includes('1.5.0')&&nv.includes('지금 버전'),'새로워진 점 화면');await p.click('#sheet .back');ok(!(await p.innerText('#sheet [data-act=newsv]')).includes('새 소식'),'본 뒤에는 표시가 사라짐');
 await p.reload();await p.click('[data-act=settings]');ok(!(await p.innerText('#sheet [data-act=newsv]')).includes('새 소식'),'다시 켜도 기억');
 await p.click('[data-act=diag]');ok((await p.innerText('#sheet')).includes('기록된 오류가 없어요'),'처음에는 오류 없음');await p.click('[data-act=close]');const real=errs.length;
 await p.evaluate(()=>{for(let i=0;i<2;i++){const q=document.createElement('script');q.textContent="throw new Error('검사용 오류 <img src=x onerror=__x=1>')";document.body.append(q)}Promise.reject(new Error('검사용 약속 오류'))});await p.waitForTimeout(200);errs.length=real;
 await p.reload();await p.click('[data-act=settings]');await p.click('[data-act=diag]');let d=await p.inputValue('#diag');ok(d.includes('오류 2개')&&d.includes('검사용 오류 <img')&&d.includes('검사용 약속 오류')&&d.includes('[home]'),'오류 기록·겹침 합치기·다시 켜도 남음');ok(!(await p.evaluate(()=>window.__x)),'오류 글자는 실행되지 않음');ok(!/71234|71,234|한빛/.test(d),'진단에 내 주식 기록 없음');
 await p.click('[data-act=diagcopy]');await p.waitForTimeout(100);ok((await p.evaluate(()=>navigator.clipboard.readText()))===d,'복사한 내용이 같음');await p.click('[data-act=diagclear]');ok((await p.innerText('#sheet')).includes('기록된 오류가 없어요'),'지우기');
 ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('jusik-gilljabi-v1')).port[0].q)===7,'오류 기록을 지워도 내 주식은 그대로');
 await p.evaluate(()=>{for(let i=0;i<30;i++)dispatchEvent(new ErrorEvent('error',{message:'많은 오류 '+i}))});errs.length=real;ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('jusik-gilljabi-err')).length)===20,'최근 20개까지만');
 for(const bad of ['{','"x"','[1,null,{"m":5}]']){await p.evaluate(v=>localStorage.setItem('jusik-gilljabi-err',v),bad);await p.reload();await p.click('[data-act=settings]');await p.click('[data-act=diag]');ok((await p.innerText('#sheet')).includes('기록된 오류가 없어요'),'깨진 기록도 열림 '+bad)}
 await b.close();SV.close();console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('BAD')).length+' BAD · 확인 '+R.length+'개 · errors',errs.length?errs:'none');process.exit(R.some(x=>x.startsWith('BAD'))||errs.length?1:0)})();

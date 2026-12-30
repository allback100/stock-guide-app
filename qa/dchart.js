// 자세한 차트: 샘플 데이터 검산 + 버튼 동작 + 저장 + 미국 종목
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
(async()=>{const b=await chromium.launch();const errs=[];let bad=0;const ok=(c,m)=>{if(!c){bad++;console.log('BAD',m)}};
let h=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8');
h=h.replace('function start(d){','window.__T={STOCKS,SER,STOCK,detailData,smaAt,N,XP,MAS,DATESX,DATES};function start(d){');
const p=await b.newPage({viewport:{width:390,height:844}});p.on('pageerror',e=>errs.push(e.message));
await p.setContent(h,{waitUntil:'load'});await p.waitForTimeout(200);
// 1) 데이터
const r=await p.evaluate(()=>{const T=window.__T,out=[];
 for(const s of T.STOCKS){const d=T.detailData(s.c),a=T.SER['s:'+s.c],M=d.M,e=[];
  if(M!==T.N+T.XP)e.push('len');
  for(let i=0;i<T.N;i++)if(d.C[T.XP+i]!==a[i]){e.push('close mismatch '+i);break}
  for(let i=0;i<M;i++){if(!(d.C[i]>0&&d.L[i]>0))e.push('nonpos '+i);if(d.H[i]<Math.max(d.O[i],d.C[i])-1e-9||d.L[i]>Math.min(d.O[i],d.C[i])+1e-9)e.push('ohlc '+i);if(!(d.V[i]>0))e.push('vol '+i);if(e.length)break}
  let t=0;for(let i=M-21;i<M-1;i++)t+=d.C[i]*d.V[i];const vr=d.C[M-1]*d.V[M-1]/(t/20)*100;if(Math.abs(vr-s.vr)/s.vr>.01)e.push('vr '+vr.toFixed(1)+'/'+s.vr);
  if(!Number.isFinite(T.smaAt(d.C,240,M-250)))e.push('ma240 1y');
  if(T.DATESX.length!==M||+T.DATESX[M-1]!==+T.DATES[T.N-1]||T.DATESX.some(x=>!x.getDay()||x.getDay()===6))e.push('dates');
  if(s.m==='kr'){for(let i=0;i<M;i++)if(d.F[i]+d.G[i]+d.P[i]!==0){e.push('sum '+i);break}
   const st=(A,k)=>{for(let j=0;j<k;j++)if(!(A[M-1-j]>0))return false;return A[M-1-k]<0};
   if(!st(d.F,s.fs))e.push('fs '+s.fs);if(!st(d.G,s.is))e.push('is '+s.is);
   if(d.FH.some(x=>x<0||x>d.sh))e.push('fh range');
  }else if(d.F!==null)e.push('us has flows');
  out.push({c:s.c,n:s.n,e})}
 return out});
for(const x of r){ok(!x.e.length,x.n+' '+x.e.join(','))}
console.log('data: stocks',r.length,'bad',r.filter(x=>x.e.length).length);
// 2) 화면 동작 (한국 종목)
const go=async c=>{await p.click('.tabs [data-act=tab][data-tab=find]');await p.evaluate(c=>{const x=document.createElement('button');x.dataset.act='stock';x.dataset.c=c;document.body.append(x);x.click();x.remove()},c);await p.click('[data-act=stab][data-v=chart]');await p.click('[data-act=dchart]')};
await go('000010');
const q=sel=>p.$$eval('#sheet '+sel,e=>e.length);
ok(await q('.chart.dchart')===2,'kr 2 charts');
ok(await q('.dchart svg.pp polyline')===4,'default 4 MA lines');
for(const m of [10,240])await p.click(`[data-act=dma][data-m="${m}"]`);
ok(await q('.dchart svg.pp polyline')===6,'6 MA lines');
ok(await p.evaluate(()=>document.activeElement&&document.activeElement.dataset.m==='240'),'focus kept on chip');
await p.click('[data-act=dper][data-p="1Y"]');
ok(await q('.dchart svg.pp rect')===250+12,'1Y 250 candles + 12 profile bars');
ok(await q('.dchart svg.vv rect')===250,'1Y 250 volume bars');
await p.click('[data-act=dprof]');ok(await q('.dchart svg.pp rect')===250,'profile off');ok(!(await p.$('.term[data-id=vprofile]')),'profile section hidden');
await p.click('[data-act=dprof]');
await p.evaluate(()=>{const s=document.querySelector('#sheet .sheet');s.scrollTop=s.scrollHeight});const before=await p.evaluate(()=>document.querySelector('#sheet .sheet').scrollTop);
await p.evaluate(()=>document.querySelector('[data-act=dinv][data-v=hold]').click());ok(await q('.dchart svg.ii polyline')===1,'hold 1 line');
const after=await p.evaluate(()=>document.querySelector('#sheet .sheet').scrollTop);ok(Math.abs(after-before)<5,'scroll kept '+before+'/'+after);
await p.click('[data-act=dinv][data-v=net]');ok(await q('.dchart svg.ii polyline')===3,'net 3 lines');
await p.evaluate(()=>{document.querySelector('#sheet .sheet').scrollTop=0});const bb=await (await p.$('#sheet .chart.dchart')).boundingBox();await p.mouse.move(bb.x+bb.width-.5,bb.y+40);
const tip=await p.$eval('#sheet .chart.dchart .tip',t=>t.textContent).catch(()=>'');ok(tip.startsWith('2026.12.18')&&tip.includes('240일선')&&tip.includes('외국인'),'tooltip last day: '+tip.split('\n')[0]);
await p.mouse.move(bb.x+1,bb.y+40);const tip0=await p.$eval('#sheet .chart.dchart .tip',t=>t.textContent).catch(()=>'');ok(/^2026\.1\.5\n/.test(tip0),'tooltip first day 1Y: '+tip0.split('\n')[0]);
for(const t of ['vprofile','align','fhold','cumnet']){const n=await p.$$eval(`.term[data-id=${t}]`,e=>e.length);if(t!=='fhold')ok(n>=1,'term button '+t)}
await p.click('.term[data-id=cumnet]');ok((await p.textContent('#sheet-t')).includes('누적 순매수'),'term sheet opens');
// 저장: 이동평균선 선택이 다시 열어도 남는지
const URL='file://'+path.resolve(__dirname,'../index.html');const p3=await b.newPage();p3.on('pageerror',e=>errs.push(e.message));await p3.goto(URL);
await p3.click('.tabs [data-act=tab][data-tab=find]');await p3.evaluate(()=>{const x=document.createElement('button');x.dataset.act='stock';x.dataset.c='000010';document.body.append(x);x.click();x.remove()});await p3.click('[data-act=stab][data-v=chart]');await p3.click('[data-act=dchart]');
await p3.click('[data-act=dma][data-m="10"]');await p3.reload();
const saved=await p3.evaluate(()=>JSON.parse(localStorage.getItem('jusik-gilljabi-v1')).dma);ok(JSON.stringify(saved)==='[5,10,20,60,120]','dma saved after reload '+JSON.stringify(saved));
// 잘못된 저장값
const p2=await b.newPage();p2.on('pageerror',e=>errs.push(e.message));await p2.addInitScript(()=>localStorage.setItem('jusik-gilljabi-v1',JSON.stringify({dma:[7,'x',240,5,5]})));await p2.goto(URL);
await p2.click('.tabs [data-act=tab][data-tab=find]');await p2.evaluate(()=>{const x=document.createElement('button');x.dataset.act='stock';x.dataset.c='000030';document.body.append(x);x.click();x.remove()});await p2.click('[data-act=stab][data-v=chart]');await p2.click('[data-act=dchart]');
ok(await p2.$$eval('#sheet .dchart svg.pp polyline',e=>e.length)===2,'bad saved dma filtered to [5,240]');
// 미국 종목
await p.click('[data-act=close]');await p.click('[data-act=close]').catch(()=>{});
await go('NWTK');ok(await q('.chart.dchart')===1,'us 1 chart');ok((await p.textContent('#sheet .sheet')).includes('미국 종목은'),'us note');
await p.mouse.move(bb.x+bb.width/2,bb.y+40);const tu=await p.$eval('#sheet .chart.dchart .tip',t=>t.textContent).catch(()=>'');ok(tu&&!tu.includes('외국인'),'us tooltip without flows');
// 3) 시장지표 자세한 차트
const p4=await b.newPage({viewport:{width:390,height:844}});p4.on('pageerror',e=>errs.push(e.message));await p4.goto(URL);
await p4.click('.tabs [data-act=tab][data-tab=market]');await p4.evaluate(()=>{if(document.querySelector('[data-act=mopen][data-id=kospi]').getAttribute('aria-expanded')!=='true')document.querySelector('[data-act=mopen][data-id=kospi]').click()});await p4.click('.mdet [data-act=inst][data-id=kospi]');await p4.click('[data-act=itab][data-v=chart]');
const q4=sel=>p4.$$eval(sel,e=>e.length);
const tab=v=>p4.click(`[data-act=itab][data-v=${v}]`);ok(await q4('.chart.dchart[data-ix=kospi]')===1,'inst chart');await tab('nums');ok(await q4('.chart.dchart[data-ix=kospi] svg.ii')===1,'investor chart');await tab('chart');
ok(await p4.$eval('[data-act=iper][aria-pressed=true]',e=>e.dataset.p)==='1W','default period 1W');
ok(+(await p4.$eval('.chart.dchart',e=>e.dataset.n))===5,'1W = 5 candles window');
await p4.click('[data-act=iper][data-p="3M"]');
ok(await q4('.chart.dchart svg.pp polyline')===4,'inst candle mode: 4 MA lines');
ok(await q4('.chart.dchart svg.pp rect')===66,'inst 3M 66 candles');
ok(await q4('.chart.dchart svg.vv rect')===66,'kospi volume bars');
ok(await q4('.chart.dchart svg.rr polyline')===1,'rsi panel');
await tab('nums');ok(await q4('.rtab tbody tr')===10,'recent 10 rows');ok(await q4('.nums>div')>=9,'period numbers + MA');await tab('chart');
ok(await q4('.pz .evm')>=1,'event markers '+(await q4('.pz .evm')));
await p4.click('[data-act=itog][data-k=candle]');ok(await q4('.chart.dchart svg.pp polyline')===5,'line mode: price + 4 MA');
await p4.click('[data-act=itog][data-k=candle]');
await p4.click('[data-act=itog][data-k=bb]');ok(await q4('.chart.dchart svg.pp polygon')===1,'bollinger on');await tab('nums');ok(!!(await p4.$('.term[data-id=bband]')),'bollinger numbers');await tab('chart');
await p4.click('[data-act=itog][data-k=rsi]');ok(await q4('.chart.dchart svg.rr')===0,'rsi off');
await p4.click('[data-act=itog][data-k=ev]');ok(await q4('.pz .evm')===0,'events off');
await p4.click('[data-act=itog][data-k=ev]');await p4.click('[data-act=itog][data-k=rsi]');
await p4.click('[data-act=ima][data-m="240"]');ok(await q4('.chart.dchart svg.pp polyline')===5+2,'inst 240 on (+2 band lines)');
ok(await p4.evaluate(()=>document.activeElement&&document.activeElement.dataset.m==='240'),'inst focus kept');
await p4.click('[data-act=iper][data-p="1Y"]');ok(await p4.$eval('.chart.dchart',e=>e.dataset.n)==='250','inst 1Y n=250');
ok(await q4('.ixl')===2,'high/low labels');
const hl=await p4.$$eval('.ixl',e=>e.map(x=>x.textContent));ok(hl[0].startsWith('최고')&&hl[1].startsWith('최저'),'labels '+hl.join('|'));
const ib=await (await p4.$('.chart.dchart')).boundingBox();await p4.mouse.move(ib.x+ib.width-.5,ib.y+60);
const it=await p4.$eval('.chart.dchart .tip',t=>t.textContent).catch(()=>'');ok(it.startsWith('2026.12.18')&&['240일선','시가','외국인','밴드 상단','RSI'].every(w=>it.includes(w)),'inst tooltip '+it.split('\n')[0]);
// 값 검산: 지금 값, 기간 수익률
const chk=await p4.evaluate(()=>{const t=document.querySelector('.chart.dchart').getAttribute('aria-label');return t});ok(/기간 [+-]?[\d.]+%/.test(chk),'aria '+chk);
await p4.click('[data-act=instback]');await p4.evaluate(()=>{if(document.querySelector('[data-act=mopen][data-id=usd]').getAttribute('aria-expanded')!=='true')document.querySelector('[data-act=mopen][data-id=usd]').click()});await p4.click('.mdet [data-act=inst][data-id=usd]');await p4.click('[data-act=itab][data-v=chart]');
ok(await q4('.chart.dchart svg.vv')===0,'usd no volume');await tab('nums');ok(await q4('.rtab thead th')===3&&await q4('svg.ii')===0,'usd no investor');
// 4) 기간 끌기·벌리기·당일
await p4.click('[data-act=instback]');await p4.evaluate(()=>{if(document.querySelector('[data-act=mopen][data-id=kospi]').getAttribute('aria-expanded')!=='true')document.querySelector('[data-act=mopen][data-id=kospi]').click()});await p4.click('.mdet [data-act=inst][data-id=kospi]');await p4.click('[data-act=itab][data-v=chart]');await p4.click('[data-act=iper][data-p="1M"]');
await p4.evaluate(()=>document.querySelector('#ixwrap .navb').scrollIntoView({block:'center'}));
const wst=()=>p4.$eval('#ixwrap .chart.dchart',c=>({n:+c.dataset.n,end:+c.dataset.end}));
let w0=await wst(),bx=await (await p4.$('#ixwrap .navw')).boundingBox();
await p4.mouse.move(bx.x+bx.width/2,bx.y+bx.height/2);await p4.mouse.down();await p4.mouse.move(bx.x+bx.width/2-100,bx.y+bx.height/2,{steps:5});await p4.mouse.up();await p4.waitForTimeout(80);
let w1=await wst();ok(w1.n===w0.n&&w1.end<w0.end,'nav move '+JSON.stringify(w1));
ok(!(await p4.$('#ixwrap [data-act=iper][aria-pressed=true]')),'custom period: no button pressed');
bx=await (await p4.$('#ixwrap .navw')).boundingBox();
await p4.mouse.move(bx.x+bx.width-3,bx.y+bx.height/2);await p4.mouse.down();await p4.mouse.move(bx.x+bx.width+57,bx.y+bx.height/2,{steps:5});await p4.mouse.up();await p4.waitForTimeout(80);
let w2=await wst();ok(w2.n>w1.n&&w2.end>w1.end,'nav stretch right '+JSON.stringify(w2));
await p4.evaluate(async()=>{const c=document.querySelector('#ixwrap .chart.dchart'),r=c.getBoundingClientRect(),y=r.top+60,cx=r.left+r.width/2;
  c.dispatchEvent(new PointerEvent('pointerdown',{pointerId:21,clientX:cx-20,clientY:y,bubbles:true}));c.dispatchEvent(new PointerEvent('pointerdown',{pointerId:22,clientX:cx+20,clientY:y,bubbles:true}));
  for(let k=1;k<=5;k++){document.dispatchEvent(new PointerEvent('pointermove',{pointerId:21,clientX:cx-20+k*3,clientY:y,bubbles:true}));document.dispatchEvent(new PointerEvent('pointermove',{pointerId:22,clientX:cx+20-k*3,clientY:y,bubbles:true}));await new Promise(r=>requestAnimationFrame(r))}
  document.dispatchEvent(new PointerEvent('pointerup',{pointerId:21,bubbles:true}));document.dispatchEvent(new PointerEvent('pointerup',{pointerId:22,bubbles:true}))});
await p4.waitForTimeout(80);let w3=await wst();ok(w3.n>w2.n,'pinch in -> more days '+JSON.stringify(w3));
await p4.click('#ixwrap [data-act=wzoom][data-z=".5"]');let w4=await wst();ok(Math.abs(w4.n-Math.max(5,w3.n/2))<=1,'좁게 '+JSON.stringify(w4));
await p4.click('#ixwrap [data-act=wmove][data-d="-1"]');let w5=await wst();ok(w5.end<w4.end,'◀ '+JSON.stringify(w5));
for(let k=0;k<6;k++)await p4.click('#ixwrap [data-act=wzoom][data-z="2"]');let w6=await wst();ok(w6.n===250,'max 250 '+JSON.stringify(w6));
await p4.click('#ixwrap [data-act=iper][data-p="1D"]');
ok(!!(await p4.$('#ixwrap .chart.dchart[data-dd="i:kospi"]'))&&!(await p4.$('#ixwrap .navb')),'1D: intraday, no range bar');
const dd=await p4.evaluate(()=>{const c=document.querySelector('#ixwrap .chart.dchart[data-dd]');return c.getAttribute('aria-label')});ok(/전일보다 [+-]?[\d.]+%/.test(dd),'1D aria '+dd);
console.log('ui+data bad',bad,'errors',errs.length?errs:'none');await b.close();process.exit(bad||errs.length?1:0)})();

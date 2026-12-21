// 관심 종목 시세 · 처음 시작 안내 · 내 기록 옮기기 · 종목 비교
const {chromium}=require('playwright');const URL='file://'+require('path').resolve(__dirname,'../index.html');const fs=require('fs');
(async()=>{const b=await chromium.launch();const errs=[],R=[];const ok=(c,m)=>R.push((c?'OK  ':'BAD ')+m);
const mk=async(store,onb)=>{const ctx=await b.newContext({viewport:{width:390,height:844},acceptDownloads:true});await ctx.grantPermissions(['clipboard-read','clipboard-write']);
 await ctx.addInitScript(o=>{if(o)window.__ONB=true},onb);
 const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());await p.goto(URL);
 if(store){await p.evaluate(v=>localStorage.setItem('jusik-gilljabi-v1',v),JSON.stringify(store));await p.reload()}await p.waitForTimeout(600);return p};
// 1) 관심 종목
let p=await mk({sim:false,onb:true,watch:['000010','BPKS','000030','NWTK','000060']});
ok(await p.locator('.card',{hasText:'관심 종목'}).locator('.wrow').count()===4,'home shows 4 watch rows');
const sig=await p.$eval('.wrow >> nth=2',e=>e.textContent);ok(sig.includes('청솔화학')&&/RSI 2\d · 침체/.test(sig),'signal 청솔 RSI 침체: '+sig.replace(/\s+/g,' '));
ok((await p.textContent('[data-act=watchlist].btn.sm >> nth=1')).includes('1개 더 보기'),'more button');
await p.click('[data-act=wseg][data-v=news]');ok(await p.locator('.card',{hasText:'관심 종목'}).locator('.iss').count()>=1,'news tab');
await p.click('[data-act=wseg][data-v=price]');await p.click('.card [data-act=watchlist] >> nth=0');
ok(await p.locator('#sheet .wrow').count()===5,'sheet 5');await p.click('[data-act=wmk][data-v=us]');ok(await p.locator('#sheet .wrow').count()===2,'us filter 2');
await p.click('[data-act=wedit]');await p.click('[data-act=wmv][data-c=BPKS][data-d="-1"]');
ok((await p.$$eval('#sheet .wrow .wn b',x=>x.map(y=>y.textContent)))[0]==='Bluepeak Semis','move up');
await p.click('[data-act=wdel][data-c="000030"]');ok(await p.locator('#sheet .wrow').count()===4,'delete');
await p.click('[data-act=wedit]');await p.click('#sheet .wrow >> nth=0');ok((await p.textContent('h1')).includes('Bluepeak'),'row → stock');
await p.context().close();
// 2) 처음 안내
p=await mk(null,true);ok((await p.textContent('#sheet-t'))==='시작하기','onboarding shows on first run');
await p.click('[data-act=onbgo][data-s="2"]');await p.click('[data-act=onbpick][data-k=divi]');await p.click('[data-act=onbpick][data-k=us]');await p.click('[data-act=onbgo][data-s="3"]');
await p.click('[data-act=onbfont][data-f="2"]');ok(await p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--fs').trim())==='1.125','font applied live');
await p.click('[data-act=onbdone]:not([data-skip])');await p.waitForTimeout(100);
let st=await p.evaluate(()=>JSON.parse(localStorage.getItem('jusik-gilljabi-v1')));
ok(st.onb===true&&['000060','000100','NWTK','BPKS'].every(c=>st.watch.includes(c))&&JSON.stringify(st.conds)===JSON.stringify([['div',1],['debt',1],['cap',1]]),'picks applied '+JSON.stringify(st.watch)+' '+JSON.stringify(st.conds));
await p.reload();await p.waitForTimeout(600);ok(await p.evaluate(()=>document.getElementById('sheet').hidden),'not shown again');
await p.context().close();
p=await mk(null,true);await p.click('[data-act=close]');await p.reload();await p.waitForTimeout(600);ok(await p.evaluate(()=>document.getElementById('sheet').hidden),'closing marks done');await p.context().close();
// 3) 기록 옮기기
const port=[{id:'a',c:'000010',q:10,p:74000,fx:null},{id:'c',c:'NWTK',q:3,p:390,fx:1320}];
p=await mk({sim:false,onb:true,watch:['000010','BPKS'],port,alerts:[{id:'x',t:'usd',dir:'up',v:1400,on:true}]});
await p.click('[data-act=settings]');await p.click('#sheet [data-act=backup]');ok((await p.textContent('#sheet')).includes('아직 없어요'),'no backup yet');
const [dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-act=bksave]')]);const fpath='/tmp/sg-shots/bk.json';await dl.saveAs(fpath);
ok(JSON.parse(fs.readFileSync(fpath,'utf8')).data.port.length===2,'file export (내용 확인)');
await p.click('[data-act=bkcopy]');await p.waitForTimeout(100);const code=await p.evaluate(async()=>{const t=document.getElementById('bk-out');return t&&!t.hidden?t.value:await navigator.clipboard.readText()});
ok(code.startsWith('JGB1:'),'code copy');await p.context().close();
// 다른 휴대폰: 합치기
p=await mk({sim:false,onb:true,watch:['000080'],port:[{id:'z',c:'000020',q:5,p:45000,fx:null}]});
await p.click('[data-act=settings]');await p.click('#sheet [data-act=backup]');await p.fill('#bk-code','엉터리');await p.click('[data-act=bkpaste]');ok((await p.textContent('#bk-msg')).includes('맞지 않아요'),'bad code message');
await p.fill('#bk-code',code);await p.click('[data-act=bkpaste]');ok((await p.textContent('#sheet')).includes('내 주식 2종목'),'incoming counts');
await Promise.all([p.waitForEvent('load'),p.click('[data-act=bkapply][data-m=merge]')]);await p.waitForTimeout(300);
st=await p.evaluate(()=>JSON.parse(localStorage.getItem('jusik-gilljabi-v1')));
ok(st.port.length===3&&st.watch.includes('000080')&&st.watch.includes('BPKS')&&st.alerts.length===1,'merge port3 watch∪ alerts1');
// 파일로 불러와서 바꾸기
await p.click('[data-act=settings]');await p.click('#sheet [data-act=backup]');await p.setInputFiles('#bk-file',fpath);await p.waitForTimeout(150);ok((await p.textContent('#sheet')).includes('불러올 기록'),'file import');
await Promise.all([p.waitForEvent('load'),p.click('[data-act=bkapply][data-m=replace]')]);await p.waitForTimeout(300);st=await p.evaluate(()=>JSON.parse(localStorage.getItem('jusik-gilljabi-v1')));
ok(st.port.length===2&&!st.watch.includes('000080'),'replace '+JSON.stringify({port:st.port&&st.port.length,watch:st.watch}));ok(await p.locator('.pfcard').textContent().then(t=>t.includes('2종목')),'home reflects import');
await p.context().close();
// 4) 비교
p=await mk({sim:false,onb:true});
await p.click('.tabs [data-act=tab][data-tab=find]');await p.evaluate(()=>{const x=document.createElement('button');x.dataset.act='stock';x.dataset.c='000010';document.body.append(x);x.click();x.remove()});
await p.click('[data-act=cmp]');ok(await p.inputValue('#cmp-b')==='BPKS','default same sector BPKS');ok(await p.locator('.cmr').count()===9,'9 rows');
await p.selectOption('#cmp-b','000120');const per=await p.$eval('.cmr >> nth=0',e=>e.textContent.replace(/\s+/g,' '));ok(per.startsWith('8.4배')&&per.includes('28.0배'),'PER row '+per);
ok(await p.$eval('.cmr >> nth=0',e=>e.querySelector('b').classList.contains('cw')),'left wins PER');
const sum=(await p.textContent('#sheet')).replace(/\s+/g,' ');ok(/한빛반도체 \d개/.test(sum)&&sum.includes('우주항공기술'),'summary');
await p.click('[data-act=cmpper][data-v="1Y"]');ok(await p.locator('svg.cmc polyline').count()===2,'overlay 2 lines');
await p.selectOption('#cmp-a','000120');ok(await p.inputValue('#cmp-b')!=='000120','same pick avoided');
console.log(R.join('\n'));console.log(R.filter(x=>x.startsWith('BAD')).length,'BAD','errors',errs.length?errs:'none');await b.close();process.exit(R.some(x=>x.startsWith('BAD'))||errs.length?1:0)})();

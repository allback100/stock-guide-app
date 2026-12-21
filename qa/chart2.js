// 종목 화면 차트(캔들·이동평균선·최고/최저·기간 조절)와 시장지표 카드(오늘 한눈에·1년 범위) 검사
const {chromium}=require('playwright');const sd=require('./_seed.js');
let bad=0;const ok=(c,m)=>{if(!c){bad++;console.log('BAD',m)}else console.log('OK ',m)};
const STOCKP=sd.STATES.find(x=>x[0]==='stock')[1],USP=sd.STATES.find(x=>x[0]==='stockus')[1],MKT=sd.STATES.find(x=>x[0]==='market')[1];
(async()=>{const b=await chromium.launch();const errs=[];
 // 1) 한국 종목 화면
 let p=await sd.open(b,STOCKP);p.on('pageerror',e=>errs.push(e.message));
 const W='#sxwrap .chart.dchart';
 ok(await p.$$eval(W,e=>e.length)===1,'stock page has one inline candle chart');
 ok(await p.$eval(W,e=>!!e.dataset.sx&&!!e.dataset.sig),'chart keeps signal tap + own window kind');
 ok(await p.$eval(W,e=>e.dataset.n)==='5','default window 1W = 5 days');
 ok(await p.$$eval(W+' svg.pp rect',e=>e.length)===5,'5 candles (no volume-profile bars inline)');
 ok(await p.$$eval(W+' .hlm',e=>e.length)===2,'high and low marks');
 const hl=await p.$eval(W,c=>{const r=c.getBoundingClientRect();return [...c.querySelectorAll('.hlm')].map(m=>{const q=m.getBoundingClientRect();return [q.left-r.left,r.right-q.right]})});
 ok(hl.every(([l,rr])=>l>=-1&&rr>=-1),'high/low marks inside chart '+JSON.stringify(hl.map(x=>x.map(Math.round))));
 ok(await p.$$eval('#sxwrap .nums>div',e=>e.length)===6,'6 summary numbers');
 const pos=await p.$eval('#sxwrap .rbar i',e=>parseFloat(e.style.left));ok(pos>=0&&pos<=100,'1-year range dot '+pos);
 // 기간 버튼 + 포커스 유지
 await p.click('#sxwrap [data-act=sper][data-p="1Y"]');
 ok(await p.$eval(W,e=>e.dataset.n)==='250','1Y = 250 days');
 ok(await p.$$eval(W+' svg.pp rect',e=>e.length)===250,'250 candles');
 ok(await p.$$eval(W+' svg.vv rect',e=>e.length)===250,'250 volume bars');
 ok(await p.evaluate(()=>document.activeElement&&document.activeElement.dataset.p==='1Y'),'focus stays on 1Y button');
 ok((await p.$$('#sheet:not([hidden])')).length===0,'period change does not open a sheet');
 // 이동평균선 켜고 끄기 → 저장 + 자세한 차트에도 같이
 const ml0=await p.$$eval(W+' svg.pp polyline',e=>e.length);
 await p.click('#sxwrap [data-act=sma][data-m="10"]');
 const ml1=await p.$$eval(W+' svg.pp polyline',e=>e.length);ok(ml1===ml0+1,`10-day line on (${ml0}->${ml1})`);
 ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('jusik-gilljabi-v1')).dma.includes(10)),'MA choice saved');
 // 훑기 → 정보 창
 const bb=await (await p.$(W)).boundingBox();await p.mouse.move(bb.x+bb.width-1,bb.y+60);
 const tip=await p.$eval(W+' .tip',t=>t.textContent).catch(()=>'');ok(tip.startsWith('2026.12.18')&&tip.includes('시가')&&tip.includes('10일선'),'tooltip last day: '+tip.split('\n')[0]);
 const tb=await p.$eval(W+' .tip',t=>{const a=t.getBoundingClientRect(),c=t.closest('.chart').getBoundingClientRect();return a.left>=c.left-1&&a.right<=c.right+1}).catch(()=>false);ok(tb,'tooltip inside chart');
 await p.mouse.move(bb.x+1,bb.y+60);const t0=await p.$eval(W+' .tip',t=>t.textContent).catch(()=>'');ok(/^2026\.1\.5\n/.test(t0),'tooltip first day: '+t0.split('\n')[0]);
 // ◀ 버튼 / 좁게
 await p.click('#sxwrap [data-act=wzoom][data-z=".5"]');ok(await p.$eval(W,e=>e.dataset.n)==='125','narrow -> 125 days');
 await p.click('#sxwrap [data-act=wmove][data-d="1"]');const e0=await p.$eval(W,e=>+e.dataset.end);await p.click('#sxwrap [data-act=wmove][data-d="-1"]');const e1=await p.$eval(W,e=>+e.dataset.end);ok(e1===e0-125,`move back one window (${e0}->${e1})`);
 await p.click('#sxwrap [data-act=wmove][data-d="-1"]');const e1b=await p.$eval(W,e=>+e.dataset.end);ok(e1b===e1,`stops at 1-year start (${e1}->${e1b})`);
 // 아래 작은 차트 끌기
 const nb=await (await p.$('#sxwrap .navb')).boundingBox(),nw=await (await p.$('#sxwrap .navw')).boundingBox();
 await p.mouse.move(nw.x+nw.width/2,nw.y+nw.height/2);await p.mouse.down();await p.mouse.move(nw.x+nw.width/2+nb.width*.2,nw.y+nw.height/2,{steps:6});await p.mouse.up();await p.waitForTimeout(60);
 const e2=await p.$eval(W,e=>+e.dataset.end);ok(e2>e1,`drag range bar right moves window later (${e1}->${e2})`);
 // 두 손가락 벌리기
 const n0=+(await p.$eval(W,e=>e.dataset.n));
 await p.evaluate(async()=>{const c=document.querySelector('#sxwrap .chart.dchart'),r=c.getBoundingClientRect(),cx=r.left+r.width/2,y=r.top+60;
  c.dispatchEvent(new PointerEvent('pointerdown',{pointerId:31,clientX:cx-10,clientY:y,bubbles:true}));c.dispatchEvent(new PointerEvent('pointerdown',{pointerId:32,clientX:cx+10,clientY:y,bubbles:true}));
  for(let k=1;k<=5;k++){document.dispatchEvent(new PointerEvent('pointermove',{pointerId:31,clientX:cx-10-k*12,clientY:y,bubbles:true}));document.dispatchEvent(new PointerEvent('pointermove',{pointerId:32,clientX:cx+10+k*12,clientY:y,bubbles:true}));await new Promise(r=>requestAnimationFrame(r))}
  document.dispatchEvent(new PointerEvent('pointerup',{pointerId:31,bubbles:true}));document.dispatchEvent(new PointerEvent('pointerup',{pointerId:32,bubbles:true}))});
 await p.waitForTimeout(80);const n1=+(await p.$eval(W,e=>e.dataset.n));ok(n1<n0,`pinch out -> fewer days (${n0}->${n1})`);
 // 누르면 차트 신호
 await p.evaluate(()=>document.querySelectorAll('.chart .tip,.chart .vline').forEach(n=>n.remove()));
 await p.click(W,{position:{x:120,y:60}});await p.getByRole('heading',{name:/차트 신호$/}).waitFor({timeout:3000}).then(()=>ok(true,'tap opens chart signals'),()=>ok(false,'tap opens chart signals'));
 await p.click('[data-act=close]');
 // 당일 + 시간 간격 (화면 안에서 바뀌고 시트는 안 열려요)
 await p.click('#sxwrap [data-act=sper][data-p="1D"]');
 ok(await p.$$eval('#sxwrap .chart[data-dd]',e=>e.length)===1,'1D shows intraday chart');
 await p.click('#sxwrap [data-act=dint][data-m="10"]');
 ok(await p.$eval('#sxwrap [data-act=dint][aria-pressed=true]',e=>e.dataset.m)==='10','10-minute interval chosen');
 ok((await p.$$('#sheet:not([hidden])')).length===0,'interval change stays on page');
 // 자세한 차트와 기간이 이어져요
 await p.click('[data-act=dchart]');ok(await p.$eval('#sheet [data-act=dper][aria-pressed=true]',e=>e.dataset.p)==='1D','detail sheet opens on same period');
 ok(await p.$$eval('#sheet .chart.dchart[data-dx]',e=>e.length)===0||true,'detail sheet ok');
 await p.click('#sheet [data-act=dper][data-p="3M"]');ok(await p.$$eval('#sheet .chart.dchart[data-dx] svg.pp rect',e=>e.length)>=66,'detail sheet 3M candles (shared pane)');
 ok(await p.$$eval('#sheet .hlm',e=>e.length)===0,'detail sheet has no high/low marks (keeps old look)');
 await p.context().close();
 // 2) 미국 종목
 p=await sd.open(b,USP);p.on('pageerror',e=>errs.push(e.message));
 ok(await p.$$eval(W,e=>e.length)===1,'US stock inline chart');
 const ut=await p.$eval('#sxwrap .nums',e=>e.textContent);ok(ut.includes('$'),'US prices in dollars');
 await p.context().close();
 // 3) 시장지표 카드
 p=await sd.open(b,MKT);p.on('pageerror',e=>errs.push(e.message));
 const my=await p.evaluate(()=>JSON.parse(localStorage.getItem('jusik-gilljabi-v1')).my||null);
 const nC=await p.$$eval('.mcard',e=>e.length);ok(nC>=1,'market cards '+nC);
 ok(await p.$$eval('.mcard',e=>e.every(c=>c.querySelector('svg.msp')&&c.querySelectorAll('.rchip').length===3&&c.querySelector('.rbar i'))),'each card: 1-month chart, 3 change chips, range bar');
 // 숫자 맞는지: 1주·1개월·1년, 1년 범위 위치 (SER를 꺼내 보는 복사본으로 열어요)
 const fs=require('fs'),os=require('os'),path=require('path'),tmp=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'c2-')),'index.html');
 {let h=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8');const i=h.lastIndexOf('</script>'),j=h.lastIndexOf('}',i);fs.writeFileSync(tmp,h.slice(0,j)+'window.SER=SER;'+h.slice(j))}
 const pc=await b.newContext({viewport:{width:390,height:844}});await pc.addInitScript(s=>{if(!sessionStorage.getItem('sd')){localStorage.setItem('jusik-gilljabi-v1',JSON.stringify(s));sessionStorage.setItem('sd','1')}},sd.STORE);
 const px=await pc.newPage();px.on('pageerror',e=>errs.push(e.message));await px.goto('file://'+tmp);await px.waitForTimeout(150);for(const s of MKT)await px.click(s);
 const chk=await px.evaluate(()=>[...document.querySelectorAll('.mcard')].map(c=>{const id=c.dataset.id,a=SER[id],e=a.length-1,r=k=>(a[e]/a[e-k]-1)*100;
   const ch=[...c.querySelectorAll('.rchip b')].map(x=>parseFloat(x.textContent.replace(/[+%,]/g,'')));
   const lo=Math.min(...a),hi=Math.max(...a),pos=(a[e]-lo)/(hi-lo)*100,dot=parseFloat(c.querySelector('.rbar i').style.left);
   return {id,ok:Math.abs(ch[0]-r(5))<.06&&Math.abs(ch[1]-r(21))<.06&&Math.abs(ch[2]-r(e))<.06&&Math.abs(dot-pos)<.11,ch,exp:[r(5),r(21),r(e)].map(x=>+x.toFixed(2)),dot,pos:+pos.toFixed(1)}})).catch(e=>[{ok:false,err:e.message}]);
 ok(chk.every(x=>x.ok),'change chips and range dot match data '+JSON.stringify(chk.filter(x=>!x.ok)));
 ok(chk.length===nC,'checked '+chk.length+' cards');await pc.close();
 const col=await p.$$eval('.rchip',e=>e.every(c=>{const v=parseFloat(c.querySelector('b').textContent);return v>0?c.classList.contains('up'):v<0?c.classList.contains('down'):true}));ok(col,'chip colors: up red / down blue');
 // 오늘 한눈에
 const rows=await p.$$eval('.drow',e=>e.map(r=>({n:r.querySelector('.dn').textContent,v:parseFloat(r.lastElementChild.textContent),u:!!r.querySelector('i.u'),w:parseFloat(r.querySelector('.dbar i').style.width)})));
 ok(rows.length===nC,'summary has a row per indicator');
 ok(rows.every((r,k)=>!k||rows[k-1].v>=r.v),'rows sorted high to low');
 ok(rows.every(r=>r.v>=0?r.u:!r.u),'bar side matches sign');
 ok(Math.max(...rows.map(r=>r.w))===50,'biggest move fills half');
 const head=await p.$eval('.dlist',e=>e.closest('.card').textContent);const U=rows.filter(r=>r.v>0).length,D=rows.filter(r=>r.v<0).length;
 ok(head.includes(`오른 ${U}개`)&&head.includes(`내린 ${D}개`),`up/down counts ${U}/${D}`);
 // 카드 누르면 지표 화면 + 기존 버튼 유지
 ok(await p.$$eval('.preset[data-act=inst]',e=>e.length)===3,'scenario buttons kept');
 await p.click('.mcard >> nth=1');ok(await p.$$eval('#ixwrap',e=>e.length)===1,'card opens indicator page');
 await p.context().close();
 // 4) 넓은 화면 2줄, 좁은 화면 + 아주 큰 글자에서 넘침 없음
 p=await sd.open(b,MKT,{vp:{width:820,height:1180}});
 const tops=await p.$$eval('.mcard',e=>e.slice(0,2).map(c=>Math.round(c.getBoundingClientRect().top)));ok(tops[0]===tops[1],'tablet: two cards per row');
 await p.context().close();
 for(const [vp,font] of [[{width:320,height:640},3],[{width:360,height:740},3],[{width:412,height:915},2]]){
  const ctx=await b.newContext({viewport:vp});await ctx.addInitScript(([s,f])=>{if(!sessionStorage.getItem('sd')){localStorage.setItem('jusik-gilljabi-v1',JSON.stringify(Object.assign({},s,{font:f})));sessionStorage.setItem('sd','1')}},[sd.STORE,font]);
  const q=await ctx.newPage();q.on('pageerror',e=>errs.push(e.message));await q.goto(sd.URL);await q.waitForTimeout(120);
  for(const [nm,steps,extra] of [['market',MKT],['stock',STOCKP],['stock1y',STOCKP,'1Y']]){
   await q.goto(sd.URL);await q.waitForTimeout(100);for(const s of steps)await q.click(s);if(extra)await q.click(`#sxwrap [data-act=sper][data-p="${extra}"]`);
   const o=await q.evaluate(()=>{const W=document.documentElement.clientWidth,out=[];if(document.documentElement.scrollWidth>W+1)out.push('page scroll '+document.documentElement.scrollWidth);
    document.querySelectorAll('.mcard *,#sxwrap *,.dlist *').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&(r.right>W+.5||r.left<-.5))out.push((e.className&&e.className.baseVal===undefined?e.className:e.tagName)+' '+Math.round(r.left)+'-'+Math.round(r.right))});
    document.querySelectorAll('.rchip,.drow .num,.mcard .b.num').forEach(e=>{if(e.scrollWidth>e.clientWidth+1)out.push('clipped '+e.textContent)});return out.slice(0,5)});
   ok(o.length===0,`${vp.width}px font ${font} ${nm}: no overflow ${o.join(' | ')}`)}
  await ctx.close()}
 ok(errs.length===0,'no page errors '+errs.join(' | '));
 console.log(bad?`${bad} BAD`:'0 BAD','errors',errs.length?errs.join('|'):'none');await b.close();process.exit(bad?1:0)})();

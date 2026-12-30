// 경제 캘린더 달력 보기 + 맨 위 '주식 길잡이' 홈 버튼 검사
const {chromium}=require('playwright');const sd=require('./_seed.js');const fs=require('fs'),os=require('os'),path=require('path');
let bad=0;const ok=(c,m)=>{if(!c){bad++;console.log('BAD',m)}else console.log('OK ',m)};
(async()=>{const b=await chromium.launch();const errs=[];
 // EV·MHOL을 꺼내 보는 복사본으로 열어요
 const tmp=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'cg-')),'index.html');
 {let h=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8');const i=h.lastIndexOf('</script>'),j=h.lastIndexOf('}',i);fs.writeFileSync(tmp,h.slice(0,j)+'window.__T={EV,MHOL};'+h.slice(j))}
 /* file:// 에서는 '한 번만 넣기'가 새로고침 때 다시 넣어질 수 있어서, 처음에 직접 넣고 새로고침해요 */
 const ctx=await b.newContext({viewport:{width:390,height:844}});
 const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto('file://'+tmp);await p.evaluate(s=>localStorage.setItem('jusik-gilljabi-v1',JSON.stringify(s)),sd.STORE);await p.reload();await p.waitForTimeout(150);
 await p.click('.tabs [data-tab=market]');await p.click('main [data-act=tab][data-tab=cal]');
 ok(await p.$eval('[data-act=calv][aria-pressed=true]',e=>e.dataset.v)==='list','default is list view');
 await p.click('[data-act=calv][data-v=grid]');
 ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('jusik-gilljabi-v1')).calv)==='grid','grid view saved');
 await p.click('[data-act=calf]');
 const months=await p.$$eval('.mons [data-act=calm]',e=>e.map(x=>x.dataset.m));
 for(const m of months){
  await p.click(`[data-act=calm][data-m="${m}"]`);
  const r=await p.evaluate(m=>{const [y,mo]=m.split('-').map(Number),nd=new Date(y,mo,0).getDate(),first=new Date(y,mo-1,1).getDay();
   const cells=[...document.querySelectorAll('.cgg .cgc:not(.empty)')],blanks=document.querySelectorAll('.cgg .cgc.empty').length;
   const {EV,MHOL}=window.__T,hk=MHOL('kr'),hu=MHOL('us'),out=[];
   cells.forEach((c,k)=>{const d=`${m}-${String(k+1).padStart(2,'0')}`;if(c.dataset.d!==d)out.push('date '+c.dataset.d+'≠'+d);
    const L=EV.filter(e=>e.d===d&&e.cat!=='휴장'),dots=c.querySelectorAll('.cgd i.k,.cgd i.u').length,star=!!c.querySelector('.cgd i.s');
    const kr=L.filter(e=>e.c==='kr').length,us=L.length-kr;if(dots!==(kr?1:0)+(us?1:0))out.push(d+' dots '+dots);
    if(star!==L.some(e=>e.imp===3))out.push(d+' star');if(!!c.querySelector('.cgh')!==!!(hk[d]||hu[d]))out.push(d+' holiday');
    const w=new Date(d+'T12:00:00').getDay();if((w===0)!==c.classList.contains('sun')||(w===6)!==c.classList.contains('sat'))out.push(d+' weekend');
    if(c.classList.contains('has')!==L.length>0)out.push(d+' has');
    const lab=c.getAttribute('aria-label');if(!lab.startsWith(`${mo}월 ${k+1}일`)||(L.length&&!lab.includes(`일정 ${L.length}개`)))out.push(d+' label '+lab)});
   return {n:cells.length,nd,blanks,first,out:out.slice(0,6)}},m);
  ok(r.n===r.nd&&r.blanks===r.first,`${m}: ${r.n} days, ${r.blanks} blanks before day 1`);
  ok(r.out.length===0,`${m}: dots, stars, holidays, weekends, labels match data ${r.out.join(' | ')}`);
  // 일정 있는 날 모두 눌러서 아래 목록 개수 확인
  const days=await p.$$eval('.cgg .cgc.has',e=>e.map(x=>x.dataset.d));let mis=[];
  for(const d of days){await p.click(`.cgc[data-d="${d}"]`);
   const got=await p.evaluate(d=>({sel:document.querySelector('.cgc[aria-pressed=true]').dataset.d,n:document.querySelectorAll('#day-'+d+' ~ .list .ev').length,exp:window.__T.EV.filter(e=>e.d===d&&e.cat!=='휴장').length,foc:document.activeElement&&document.activeElement.dataset.d}),d);
   if(got.sel!==d||got.n!==got.exp||got.foc!==d)mis.push(d+' '+JSON.stringify(got))}
  ok(mis.length===0,`${m}: tapping each of ${days.length} event days lists its events, focus kept ${mis.join(' | ')}`);
 }
 // 빈 날, 휴장 안내
 await p.click('[data-act=calm][data-m="2026-12"]');await p.click('.cgc[data-d="2026-12-25"]');
 ok((await p.textContent('main')).includes('이 날은 일정이 없어요')&&(await p.textContent('main')).includes('휴장 ·'),'holiday with no events: empty note + holiday line');
 // 필터: 국내만, 중요만
 await p.click('[data-act=calc][data-c=kr]');ok(await p.$$eval('.cgd i.u',e=>e.length)===0,'국내 filter hides overseas dots');
 await p.click('[data-act=calc][data-c=all]');await p.click('[data-act=calimp]');
 ok(await p.$$eval('.cgg .cgc.has',e=>e.every(c=>c.querySelector('.cgd i.s'))),'중요만 keeps only days with ★');await p.click('[data-act=calimp]');
 // 일정 누르면 시트
 await p.click('.cgc[data-d="2026-12-10"]');await p.click('.ev >> nth=0');ok(await p.isVisible('#sheet'),'event opens detail sheet');await p.click('[data-act=close]');
 // 다시 열어도 달력 보기
 const cv0=await p.evaluate(()=>JSON.parse(localStorage.getItem('jusik-gilljabi-v1')).calv);await p.reload();await p.waitForTimeout(150);const cv1=await p.evaluate(()=>JSON.parse(localStorage.getItem('jusik-gilljabi-v1')).calv);await p.click('.tabs [data-tab=market]');await p.click('main [data-act=tab][data-tab=cal]');ok(await p.$$eval('.cgg',e=>e.length)===1,'grid view remembered after reload (saved '+cv0+' → '+cv1+', tab '+(await p.$eval('.tabs [aria-current=page]',e=>e.dataset.tab))+', sheet '+(await p.isVisible('#sheet'))+')');
 // 목록으로 돌아가기 (기존 화면 그대로)
 await p.click('[data-act=calv][data-v=list]');if(!await p.locator('.calfp').count())await p.click('[data-act=calf]');ok(await p.$$eval('.cgg',e=>e.length)===0&&await p.$$eval('.daychip',e=>e.length)>0,'list view back with day chips');
 // 잘못 저장된 값
 await p.evaluate(()=>{const d=JSON.parse(localStorage.getItem('jusik-gilljabi-v1'));d.calv='weird';localStorage.setItem('jusik-gilljabi-v1',JSON.stringify(d))});await p.reload();await p.waitForTimeout(150);await p.click('.tabs [data-tab=market]');await p.click('main [data-act=tab][data-tab=cal]');
 ok(await p.$eval('[data-act=calv][aria-pressed=true]',e=>e.dataset.v)==='list','bad saved view falls back to list');
 // 홈 버튼
 for(const t of ['find','mine','market','more']){await p.click(`.tabs [data-tab=${t}]`);await p.evaluate(()=>scrollTo(0,400));
  const has=await p.$$eval('.topbar [data-act=home]',e=>e.length);await p.click('.topbar [data-act=home]');
  ok(has===1&&await p.$eval('.tabs [aria-current=page]',e=>e.dataset.tab)==='home'&&await p.evaluate(()=>scrollY)===0,`${t}: top-left name goes home`)}
 ok(await p.$$eval('.topbar',e=>e.length)===0&&await p.$$eval('.hero .brandmark[data-act=home]',e=>e.length)===1,'home: no extra bar, hero name is a button');
 await ctx.close();
 // 넓은 화면·좁은 화면 넘침
 for(const [vp,font] of [[{width:320,height:640},3],[{width:360,height:740},2],[{width:820,height:1180},3],[{width:1280,height:800},1]]){
  const c2=await b.newContext({viewport:vp});await c2.addInitScript(([s,f])=>{if(!sessionStorage.getItem('sd')){localStorage.setItem('jusik-gilljabi-v1',JSON.stringify(Object.assign({},s,{font:f,calv:'grid'})));sessionStorage.setItem('sd','1')}},[sd.STORE,font]);
  const q=await c2.newPage();q.on('pageerror',e=>errs.push(e.message));await q.goto(sd.URL);await q.waitForTimeout(120);await q.click('.tabs [data-tab=market]');await q.click('main [data-act=tab][data-tab=cal]');await q.click('[data-act=calf]');
  for(const m of ['2026-12','2027-01']){await q.click(`[data-act=calm][data-m="${m}"]`);
   const o=await q.evaluate(()=>{const W=document.documentElement.clientWidth,out=[];if(document.documentElement.scrollWidth>W+1)out.push('page scroll');
    document.querySelectorAll('.cgg .cgc:not(.empty)').forEach(c=>{const r=c.getBoundingClientRect();if(r.width<32||r.height<32)out.push('small '+c.dataset.d+' '+Math.round(r.width)+'x'+Math.round(r.height));
     const n=c.querySelector('.cgn').getBoundingClientRect();if(n.right>r.right+.5||n.left<r.left-.5)out.push('num out '+c.dataset.d)});
    const g=document.querySelector('.cgg').getBoundingClientRect();if(g.right>W)out.push('grid out');return out.slice(0,4)});
   ok(o.length===0,`${vp.width}px font ${font} ${m}: grid fits, cells ≥32px ${o.join(' | ')}`)}
  await c2.close()}
 ok(errs.length===0,'no page errors '+errs.join(' | '));
 console.log(bad?`${bad} BAD`:'0 BAD','errors',errs.length?errs.join('|'):'none');await b.close();process.exit(bad?1:0)})();

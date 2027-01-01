const {chromium,devices:D}=require('playwright');
const GROUP=+process.argv[2];
const URL='file://'+require('path').resolve(__dirname,'../index.html');
(async()=>{
 const b=require('./_seed.js').at(await chromium.launch());let total=0,bad=[];const errs=[];
 const screens=[
  ['home',async p=>{}],
  ['find',async p=>{await p.click('.tabs [data-act=tab][data-tab=find]')}],
  ['addmenu',async p=>{await p.click('.tabs [data-act=tab][data-tab=find]');await p.click('[data-act=addc]')}],
  ['results',async p=>{await p.click('.tabs [data-act=tab][data-tab=find]');await p.click('[data-act=results]');await p.click('[data-act=partial]')}],
  ['detail',async p=>{await p.click('.tabs [data-act=tab][data-tab=find]');await p.click('[data-act=results]');await p.click('[data-act=partial]');await p.click('.item[data-act=stock] >> nth=0')}],
  ['dchart1',async p=>{await p.click('.tabs [data-act=tab][data-tab=find]');await p.click('[data-act=results]');await p.click('[data-act=partial]');await p.click('.item[data-act=stock] >> nth=0');await p.click('[data-act=stab][data-v=chart]')}],
  ['dinfo',async p=>{await p.click('.tabs [data-act=tab][data-tab=find]');await p.click('[data-act=results]');await p.click('[data-act=partial]');await p.click('.item[data-act=stock] >> nth=0');await p.click('[data-act=stab][data-v=info]')}],
  ['detail1y',async p=>{await p.click('.tabs [data-act=tab][data-tab=find]');await p.click('[data-act=results]');await p.click('[data-act=partial]');await p.click('.item[data-act=stock] >> nth=0');await p.click('[data-act=stab][data-v=chart]');await p.click('[data-act=sper][data-p="1Y"]')}],
  ['detailday',async p=>{await p.click('.tabs [data-act=tab][data-tab=find]');await p.click('[data-act=results]');await p.click('[data-act=partial]');await p.click('.item[data-act=stock] >> nth=0');await p.click('[data-act=stab][data-v=chart]');await p.click('[data-act=sper][data-p="1D"]')}],
  ['calgrid',async p=>{await p.click('.tabs [data-tab=market]');await p.click('main [data-act=tab][data-tab=cal]');await p.click('[data-act=calv][data-v=grid]')}],
  ['calgridjan',async p=>{await p.click('.tabs [data-tab=market]');await p.click('main [data-act=tab][data-tab=cal]');await p.click('[data-act=calm][data-m="2027-01"]');await p.click('[data-act=calv][data-v=grid]')}],
  ['mine',async p=>{await p.click('.tabs [data-tab=mine]')}],
  ['hold2',async p=>{await p.click('.tabs [data-act=tab][data-tab=mine]');await p.click('[data-k=health] summary');await p.click('[data-k=crs] summary');await p.click('[data-k=sold] summary')}],
  ['ruleop',async p=>{await p.click('.tabs [data-act=tab][data-tab=mine]');await p.click('[data-act=mseg][data-v=rule]');await p.click('[data-act=rop][data-k=max]');await p.click('[data-k=cap] summary')}],
  ['noteop',async p=>{await p.click('.tabs [data-act=tab][data-tab=mine]');await p.click('[data-act=mseg][data-v=note]');await p.evaluate(()=>document.querySelectorAll('.note').forEach(e=>e.open=true))}],
  ['setop',async p=>{await p.click('.tabs [data-act=tab][data-tab=home]');await p.click('[data-act=settings]');await p.click('[data-k=homep] summary')}],
  ['note',async p=>{await p.click('.tabs [data-tab=mine]');await p.click('[data-act=mseg][data-v=note]')}],
  ['rule',async p=>{await p.click('.tabs [data-tab=mine]');await p.click('[data-act=mseg][data-v=rule]')}],
  ['more',async p=>{await p.click('.tabs [data-tab=more]')}],
  ['cc1',async p=>{await p.click('.quick [data-act=ccnew]');await p.fill('#cc-q','1,234')}],
  ['cc2',async p=>{await p.click('.quick [data-act=ccnew]');await p.fill('#cc-q','1,234');await p.click('[data-act=ccstep][data-s="2"]');await p.click('[data-act=ccq][data-w=stop][data-v="-10"]');await p.click('[data-act=ccq][data-w=tgt][data-v="20"]')}],
  ['cc3',async p=>{await p.click('.quick [data-act=ccnew]');await p.fill('#cc-q','1,234');await p.click('[data-act=ccstep][data-s="2"]');await p.click('[data-act=ccstep][data-s="3"]')}],
  ['sell',async p=>{await p.click('.tabs [data-tab=mine]');await p.click('.pfrow >> nth=0');await p.click('[data-act=sellopen]')}],
  ['review',async p=>{await p.click('.tabs [data-tab=mine]');await p.click('[data-act=mseg][data-v=note]');await p.click('.note:has([data-act=revopen]) summary >> nth=0');await p.click('[data-act=revopen] >> nth=0')}],
  ['market',async p=>{await p.click('.tabs [data-act=tab][data-tab=market]')}],
  ['inst',async p=>{await p.click('.tabs [data-act=tab][data-tab=market]');await p.click('[data-act=mopen] >> nth=3');await p.click('.mdet:not([hidden]) [data-act=inst]')}],
  ['ichart',async p=>{await p.click('.tabs [data-act=tab][data-tab=market]');await p.click('[data-act=mopen] >> nth=3');await p.click('.mdet:not([hidden]) [data-act=inst]');await p.click('[data-act=itab][data-v=chart]')}],
  ['inums',async p=>{await p.click('.tabs [data-act=tab][data-tab=market]');await p.click('[data-act=mopen] >> nth=3');await p.click('.mdet:not([hidden]) [data-act=inst]');await p.click('[data-act=itab][data-v=nums]')}],
  ['market1',async p=>{await p.click('.tabs [data-act=tab][data-tab=market]');await p.click('[data-act=mopen] >> nth=1')}],
  ['pickinst',async p=>{await p.click('.tabs [data-act=tab][data-tab=market]');await p.click('[data-act=pickinst]')}],
  ['addopen',async p=>{await p.click('.tabs [data-act=tab][data-tab=find]');await p.click('[data-act=addc]');await p.click('.adq[data-q="3"] summary')}],
  ['alertsheet',async p=>{await p.click('.tabs [data-tab=more]');await p.click('main [data-act=tab][data-tab=alert]');await p.click('[data-act=newalert]')}],
  ['words',async p=>{await p.click('.tabs [data-tab=more]');await p.click('main [data-act=tab][data-tab=words]')}],
  ['wcat',async p=>{await p.click('.tabs [data-tab=more]');await p.click('main [data-act=tab][data-tab=words]');await p.click('.yt [data-c=재무]')}],
  ['cal',async p=>{await p.click('.tabs [data-tab=market]');await p.click('main [data-act=tab][data-tab=cal]');await p.click('[data-act=calpast]')}],
  ['calsheet',async p=>{await p.click('.tabs [data-tab=market]');await p.click('main [data-act=tab][data-tab=cal]');await p.click('[data-act=calm][data-m="2027-01"]');await p.click('.ev[data-id=us-cpi-2612]')}],
  ['hometodo',async p=>{const x=p.locator('[data-act=hseg][data-v=todo]');if(await x.isVisible())await x.click()}],
  ['briefall',async p=>{await p.click('[data-act=briefall]')}],
  ['briefsheet',async p=>{await p.click('[data-act=briefall]');await p.click('#sheet .brow >> nth=0')}],
  ['alertnews',async p=>{await p.click('.tabs [data-tab=more]');await p.click('main [data-act=tab][data-tab=alert]');await p.click('[data-act=aseg][data-s=news]')}],
  ['alertbrief',async p=>{await p.click('.tabs [data-tab=more]');await p.click('main [data-act=tab][data-tab=alert]');await p.click('[data-act=aseg][data-s=brief]')}],
  ['isssheet',async p=>{await p.click('[data-act=tonews]');await p.click('.iss >> nth=0')}],
  ['settings',async p=>{await p.click('[data-act=settings]')}],
  ['sigsheet',async p=>{await p.click('.tabs [data-act=tab][data-tab=find]');await p.click('[data-act=results]');await p.click('[data-act=partial]');await p.click('.item[data-act=stock][data-c="000010"]');await p.click('[data-act=sig]')}],
  ['dchart',async p=>{await p.click('.tabs [data-act=tab][data-tab=find]');await p.click('[data-act=results]');await p.click('[data-act=partial]');await p.click('.item[data-act=stock] >> nth=0');await p.click('[data-act=stab][data-v=chart]');await p.click('[data-act=dchart]')}],
  ['fxsheet',async p=>{await p.click('.tabs [data-act=tab][data-tab=market]');await p.click('.fxentry');await p.click('[data-act=fxmode][data-v=two]');await p.click('[data-act=fxpick][data-w=to]')}],
  ['fxpad',async p=>{await p.click('.quick [data-act=calcmenu]');await p.click('.cm[data-act=fxopen]');await p.click('#fx-amt')}],
  ['icpad',async p=>{await p.click('.quick [data-act=calcmenu]');await p.click('.cm[data-act=icavg]');await p.click('#ic-q2')}],
  ['icret',async p=>{await p.click('.quick [data-act=calcmenu]');await p.click('.cm[data-act=icret]')}],
  ['fxmulti',async p=>{await p.click('.tabs [data-act=tab][data-tab=market]');await p.click('.fxentry');await p.click('[data-act=fxmode][data-v=multi]')}],
  ['fxus',async p=>{await p.click('.tabs [data-act=tab][data-tab=market]');await p.click('.fxentry');await p.click('[data-act=fxmode][data-v=us]')}],
  ['search',async p=>{await p.click('.hero [data-act=search]');await p.type('#sq','ㅎ')}],
  ['port',async p=>{await p.click('.pfcard')}],
  ['portform',async p=>{await p.click('.pfcard');await p.click('.pfrow >> nth=2')}],
  ['calcmenu',async p=>{await p.click('.quick [data-act=calcmenu]')}],
  ['icavg',async p=>{await p.click('.quick [data-act=calcmenu]');await p.click('.cm[data-act=icavg]')}],
  ['ictax',async p=>{await p.click('.quick [data-act=calcmenu]');await p.click('.cm[data-act=ictaxo]')}],
  ['mkthours',async p=>{await p.click('.mstat')}],
  ['watchlist',async p=>{await p.click('[data-act=watchlist]')}],
  ['watchedit',async p=>{await p.click('[data-act=watchlist]');await p.click('[data-act=wedit]')}],
  ['onb2',async p=>{await p.click('[data-act=settings]');await p.click('[data-act=onbagain]');await p.click('[data-act=onbgo][data-s="2"]')}],
  ['backup',async p=>{await p.click('[data-act=settings]');await p.click('#sheet [data-act=backup]')}],
  ['compare',async p=>{await p.click('.tabs [data-act=tab][data-tab=find]');await p.click('[data-act=results]');await p.click('[data-act=partial]');await p.click('.item[data-act=stock] >> nth=0');await p.click('[data-act=cmp]')}],
  ['alertcond',async p=>{await p.click('.tabs [data-tab=more]');await p.click('main [data-act=tab][data-tab=alert]');await p.click('[data-act=aseg][data-s=cond]')}],
  ['casheet',async p=>{await p.click('.tabs [data-act=tab][data-tab=find]');await p.click('.preset >> nth=1');await p.click('[data-act=newca]')}],
  ['whylist',async p=>{await p.click('.quick [data-act=whylist]')}],
  ['why',async p=>{await p.click('.quick [data-act=whylist]');await p.click('#sheet .wrow[data-act=why][data-c="000010"]');await p.evaluate(()=>document.querySelectorAll('#sheet details').forEach(e=>e.open=true))}],
  ['whymid',async p=>{await p.click('.quick [data-act=whylist]');await p.click('#sheet .wrow[data-act=why][data-c="000130"]');await p.click('#sheet .chip[data-act=wyj] >> nth=1')}],
  ['whyus',async p=>{await p.click('.quick [data-act=whylist]');await p.click('#sheet .wrow[data-act=why][data-c="LMNM"]');await p.click('#sheet .chip[data-act=wyj] >> nth=1')}],
  ['whyform',async p=>{await p.click('.quick [data-act=whylist]');await p.click('#sheet [data-act=whyman]');await p.fill('#wm-n','한화에어로스페이스');await p.fill('#wm-p0','1234000');await p.fill('#wm-p','1301000');await p.click('[data-act=wmset][data-k=nw][data-v="1"]');await p.click('#sheet details summary')}],
  ['whyres',async p=>{await p.evaluate(()=>{window.__NOW='2026-12-22T10:12:00+09:00'});await p.click('.quick [data-act=whylist]');await p.click('#sheet [data-act=whyman]');await p.fill('#wm-n','한화에어로스페이스');await p.fill('#wm-p0','1234000');await p.fill('#wm-p','1261000');await p.fill('#wm-ix','0.5');await p.click('[data-act=wmgo]');await p.evaluate(()=>{window.__NOW='2026-12-22T13:42:00+09:00'});await p.click('#sheet .back');await p.fill('#wm-p','1301000');await p.click('[data-act=wmset][data-k=nw][data-v="1"]');await p.fill('#wm-nt','대규모 해외 수주 계약 체결 공시');await p.click('[data-act=wmset][data-k=nq][data-v="1"]');await p.click('[data-act=wmgo]')}],
  ['termback',async p=>{await p.click('.quick [data-act=whylist]');await p.click('#sheet .wrow[data-act=why] >> nth=0');await p.click('.wyhow summary');await p.click('.wyhow [data-act=term] >> nth=1')}],
  ['watchpicker',async p=>{await p.click('.tabs [data-tab=more]');await p.click('main [data-act=tab][data-tab=alert]');await p.click('[data-act=aseg][data-s=news]');await p.click('[data-act=watchpick]')}],
 ,...require('./_news.js').SCREENS].filter(([n])=>!process.env.SCREENS||process.env.SCREENS.split(',').includes(n));
 const DEV=[['플립6 커버',D['Galaxy Z Flip 6 Cover']],['플립7 커버',D['Galaxy Z Flip 7 Cover']],['플립7',D['Galaxy Z Flip 7']],['플립6 가로',D['Galaxy Z Flip 6 landscape']],['폴드7 커버',D['Galaxy Z Fold 7 Cover']],
  ['폴드6 커버',D['Galaxy Z Fold 6 Cover']],['폴드7 펼침',D['Galaxy Z Fold 7']],['폴드6 펼침 가로',D['Galaxy Z Fold 6 landscape']],['S24',D['Galaxy S24']],
  ['S 울트라(S20 Ultra 크기)',{viewport:{width:412,height:915},deviceScaleFactor:3.5,isMobile:true,hasTouch:true}],['A55',D['Galaxy A55']],['탭 S9 세로',D['Galaxy Tab S9']],['탭 S9 가로',D['Galaxy Tab S9 landscape']],['탭 S4 세로',D['Galaxy Tab S4']],
  ['탭 울트라 가로(추정)',{viewport:{width:1232,height:770},deviceScaleFactor:2.4,isMobile:true,hasTouch:true}]].filter((_,i)=>i%3===GROUP);
 let minFont=99,minWhere='';
 for(const [dn,dev] of DEV)for(const f of [0,1,3]){
  const w=dn;const ctx=await b.newContext({...dev});
  await ctx.addInitScript(f=>{localStorage.removeItem('jusik-gilljabi-keep-v1');/* 앞 화면에서 바꾼 것이 되살아나지 않게 */localStorage.setItem('jusik-gilljabi-v1',JSON.stringify({font:f,sim:false,conds:[['cap',1],['per',1],['roe',1],['foreign',1],['div',1]],alerts:[{id:'x',t:'usd',dir:'up',v:1400,on:true},{id:'y',t:'s:000010',dir:'down',v:70000,on:true}],sim:false,notes:[{"id":"n1","c":"000010","at":"2026-12-10T01:00:00Z","q":10,"p":74000,"fx":null,"stop":70300,"tgt":88800,"why":["earn","cheap"],"memo":"다음 실적까지 갖고 있기","bad":[],"n":9,"st":"buy","due":null,"rev":null},{"id":"n2","c":"000130","at":"2026-11-10T01:00:00Z","q":5,"p":171000,"fx":null,"stop":null,"tgt":null,"why":["tip"],"memo":"","bad":["stop","fomo"],"n":8,"st":"skip","due":null,"rev":null},{"id":"n3","c":"NWTK","at":"2026-12-01T01:00:00Z","q":3,"p":430,"fx":1320,"stop":null,"tgt":null,"why":["up"],"memo":"뉴스 보고 급하게 샀어요. 다음엔 하루 기다리기","bad":["stop","fomo","rsi","max"],"n":8,"st":"buy","due":null,"rev":{"at":"2026-12-15T01:00:00Z","ok":false,"txt":"급하게 사지 말 걸"}},{"id":"n4","c":"000080","at":"2026-12-19T01:00:00Z","q":4,"p":98600,"fx":null,"stop":90000,"tgt":120000,"why":["earn"],"memo":"","bad":["rsi"],"n":9,"st":"wait","due":"2026-12-20T01:00:00Z","rev":null}],sold:[{"id":"s1","c":"000100","at":"2026-12-05T01:00:00Z","q":10,"p":33800,"b":32000,"pl":18000,"r":5.6}],port:[{id:'a',c:'000010',q:10,p:74000,fx:null},{id:'b',c:'000020',q:20,p:47000,fx:null},{id:'c',c:'NWTK',q:3,p:390,fx:1320}],calerts:[{id:'c1',name:'싸고 돈 잘 버는 회사',mkt:'all',conds:[['per',1],['roe',1],['pbr',1]],on:true,out:true,last:['000010','000020'],hist:[{at:'12/18 16:30',add:['000010','000020','000030','000040'],out:['000130']}]}]}))},f);
  for(const [name,fn] of screens){
   const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
   await p.goto(URL);await fn(p);await p.waitForTimeout(150);
   const r=await p.evaluate(()=>{const W=innerWidth,out=[];
     if(document.documentElement.scrollWidth>W)out.push('page scrollWidth '+document.documentElement.scrollWidth);
     for(const el of document.querySelectorAll('body *')){if(el.closest('.hscroll,.chips,svg'))continue;const r=el.getBoundingClientRect();if(!r.width)continue;
       if(r.right>W+1||r.left<-1)out.push((el.className||el.tagName)+' '+Math.round(r.left)+'..'+Math.round(r.right));
       const cs=getComputedStyle(el);if(el.matches('button,.tag,.pill')&&el.scrollWidth>el.clientWidth+1&&cs.overflow!=='visible')out.push('clipped '+el.textContent.trim().slice(0,20));}
     for(const el of document.querySelectorAll('.tabs button,.seg button,.chip,.btn,.pill,.tag')){const er=el.getBoundingClientRect();if(!er.width)continue;const rg=document.createRange();rg.selectNodeContents(el);const cr=rg.getBoundingClientRect();if(cr.width&&(cr.left<er.left-1||cr.right>er.right+1))out.push('text overflow '+el.textContent.trim().slice(0,12)+' '+Math.round(cr.width)+'>'+Math.round(er.width))}
     // small touch targets
     for(const el of document.querySelectorAll('button:not(.term)')){const r=el.getBoundingClientRect();if(r.width&&(r.height<32||r.width<32)&&!el.closest('.hscroll'))out.push('small target '+(el.getAttribute('aria-label')||el.textContent.trim().slice(0,15))+' '+Math.round(r.width)+'x'+Math.round(r.height))}
     // 탭이 내용을 가리는지
     if(document.querySelector('#sheet').hidden){const tb=document.querySelector('.tabs').getBoundingClientRect(),m=document.querySelector('#main');
       if(tb.height>innerHeight/2){if(m.getBoundingClientRect().left<tb.right-1)out.push('rail covers main')}
       else{scrollTo(0,1e7);const l=m.lastElementChild.getBoundingClientRect();if(!m.lastElementChild.classList.contains('cta')&&l.bottom>tb.top+1)out.push('tabs cover last '+Math.round(l.bottom)+'>'+Math.round(tb.top));scrollTo(0,0)}}
     // 버튼 글자 줄바꿈
     for(const el of document.querySelectorAll('.tabs button,.seg button,.btn,.chip:not(.daychip),.pill,.tag,.imp')){const r=el.getBoundingClientRect();if(!r.width||el.closest('.hscroll'))continue;const fs=parseFloat(getComputedStyle(el).fontSize);const tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n,ys=[];while(n=tw.nextNode()){if(!n.textContent.trim()||n.parentElement.closest('svg'))continue;const rg=document.createRange();rg.selectNodeContents(n);for(const x of rg.getClientRects())ys.push((x.top+x.bottom)/2)}ys.sort((a,b)=>a-b);let lines=ys.length?1:0;for(let i=1;i<ys.length;i++)if(ys[i]-ys[i-1]>fs*.6)lines++;if(lines>1)out.push('wrapped '+el.textContent.trim().slice(0,14))}
     let mf=99;for(const el of document.querySelectorAll('main *,.tabs *,.sheet *')){if(el.closest('svg'))continue;if(!el.childNodes.length||![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;const r=el.getBoundingClientRect();if(!r.width)continue;mf=Math.min(mf,parseFloat(getComputedStyle(el).fontSize))}
     return {o:[...new Set(out)].slice(0,6),mf}});
   if(r.mf<minFont){minFont=r.mf;minWhere=`${w} f${f} ${name}`}
   total++;if(r.o.length)bad.push(`${w} f${f} ${name}: ${r.o.join(' | ')}`);
   await p.close();
  }
  await ctx.close();
 }
 console.log('group',GROUP,DEV.map(x=>x[0]+' '+x[1].viewport.width+'x'+x[1].viewport.height).join(', '));console.log('smallest text',minFont.toFixed(1)+'px at',minWhere);console.log('checked',total,'combos; problems',bad.length);bad.slice(0,40).forEach(x=>console.log(' ',x));console.log('errors',errs.length?[...new Set(errs)]:'none');await b.close();process.exit(bad.length||errs.length||!total?1:0);
})();

// 접근성: 버튼·입력 칸에 이름이 있는지, 같은 id가 두 번 있는지, 이미지 대체 글, 터치 영역 32px
const {chromium}=require('playwright');const {STATES,open}=require('./_seed');
const EXTRA=[['search',['[data-act=search]']],['calc',['[data-act=calcmenu]','.cm[data-act=fxopen]']],['icavg',['[data-act=calcmenu]','.cm[data-act=icavg]']],['port',['.pfcard']],['portform',['.pfcard','[data-act=pfnew]']],['settings',['[data-act=settings]']],['backup',['[data-act=settings]','#sheet [data-act=backup]']],['onb',['[data-act=settings]','[data-act=onbagain]']],['watch',['[data-act=watchlist] >> nth=0']],['hours',['.mstat']],['dchart',['.tabs [data-tab=find]','[data-act=results]','[data-act=partial]','.item[data-act=stock] >> nth=0','[data-act=stab][data-v=chart]','[data-act=dchart]']],['compare',['.tabs [data-tab=find]','[data-act=results]','[data-act=partial]','.item[data-act=stock] >> nth=0','[data-act=cmp]']]];
(async()=>{const b=await chromium.launch();let n=0,bad=[];
/* 대조 확인: 일부러 문제를 넣었을 때 잡는지 먼저 봐요 */
const CTRL=process.env.CTRL;
for(const [name,steps] of [...(CTRL?[['대조',[]]]:[]),...STATES,...EXTRA]){const p=await open(b,steps,{nopush:true});n++;
 if(name==='대조')await p.evaluate(()=>{document.getElementById('main').insertAdjacentHTML('afterbegin','<button style="width:40px;height:40px"></button><i id="tabs"></i><img src="x">')});
 const r=await p.evaluate(()=>{const o=[];const nm=e=>(e.getAttribute('aria-label')||e.textContent||'').trim()||(e.title||'');
  const vis=e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&!e.closest('[hidden]')};
  for(const e of document.querySelectorAll('button,[role=button],[role=switch],a[href]'))if(vis(e)&&!nm(e))o.push('이름 없는 버튼 '+e.outerHTML.slice(0,80));
  for(const e of document.querySelectorAll('input:not([type=hidden]):not(.sr),select,textarea'))if(vis(e)){const ok=e.getAttribute('aria-label')||(e.id&&document.querySelector(`label[for="${e.id}"]`))||e.closest('label');if(!ok)o.push('이름 없는 입력 칸 '+(e.id||e.outerHTML.slice(0,60)))}
  const ids={};document.querySelectorAll('[id]').forEach(e=>ids[e.id]=(ids[e.id]||0)+1);Object.entries(ids).filter(([,c])=>c>1).forEach(([i])=>o.push('같은 id 두 번: '+i));
  for(const e of document.querySelectorAll('img'))if(!e.hasAttribute('alt'))o.push('대체 글 없는 그림');
  for(const e of document.querySelectorAll('svg:not([aria-hidden=true])'))if(!e.closest('[role=img],[aria-hidden=true]')&&!e.getAttribute('aria-label')&&!e.closest('button,.term,.chart'))o.push('설명 없는 그림(svg) '+(e.parentElement.className||''));
  for(const e of document.querySelectorAll('button:not(.term)'))if(vis(e)&&!e.closest('.hscroll')){const r=e.getBoundingClientRect();if(r.height<31.5||r.width<31.5)o.push(`작은 버튼 ${Math.round(r.width)}x${Math.round(r.height)} ${nm(e).slice(0,12)}`)}
  return o});
 r.forEach(x=>bad.push(`${name}: ${x}`));await p.context().close()}
const uniq=[...new Set(bad)];console.log(`화면 ${n}개 확인`);console.log(uniq.length?'문제 '+uniq.length+'개\n'+uniq.slice(0,40).join('\n'):'문제 없음');await b.close();process.exit(uniq.length?1:0)})();

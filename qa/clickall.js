// 모든 버튼 누르기: 화면 15개 상태와 그 안에서 열리는 창(2단계)의 버튼을 하나씩 눌러 오류를 확인해요
const {chromium}=require('playwright');const fs=require('fs');const {STATES,open}=require('./_seed');
/* 누르기 처리기 안의 동작만 세요 */
const ACTS=[...new Set([...fs.readFileSync(require('path').resolve(__dirname,'../index.html'),'utf8').split("document.addEventListener('click',e=>{\n  const b=")[1].matchAll(/case '([a-z0-9-]+)'/g)].map(m=>m[1]))].filter(a=>!['cap','per','pbr','ma20','high52','rsi','fs','is','vr','opt'].includes(a));
const W=+(process.env.W||3);
(async()=>{const b=await chromium.launch();let clicks=0,bad=[];const seenAct=new Set(),seenSheet=new Set();
 /* 지금 보이는 버튼을 '다시 찾을 수 있는 선택자'로 모아요 */
 const collect=p=>p.evaluate(()=>{const inSheet=!document.getElementById('sheet').hidden,root=inSheet?document.getElementById('sheet'):document;const out=[];const cnt={};
  for(const el of root.querySelectorAll('[data-act]')){const r=el.getBoundingClientRect();if(!r.width||!r.height||el.disabled)continue;if(el.closest('[hidden]'))continue;
   let sel='[data-act="'+el.dataset.act+'"]';for(const [k,v] of Object.entries(el.dataset))if(k!=='act')sel+=`[data-${k.replace(/[A-Z]/g,m=>'-'+m.toLowerCase())}="${String(v).replace(/"/g,'\\"')}"]`;
   if(inSheet)sel='#sheet '+sel;cnt[sel]=(cnt[sel]||0)+1;out.push({sel:sel+(cnt[sel]>1?' >> nth='+(cnt[sel]-1):''),act:el.dataset.act})}return {inSheet,out,title:inSheet?(document.getElementById('sheet-t')||{}).textContent:''}});
 const jobs=[];
 for(const [name,steps] of STATES.filter(([n])=>!process.env.STATES||process.env.STATES.split(',').includes(n))){const p=await open(b,steps);const c=await collect(p);c.out.forEach(x=>jobs.push({path:steps,name,x,depth:1}));await p.context().close()}
 const run=async job=>{let p;try{p=await open(b,job.path);const before=p.errs.length;await p.click(job.x.sel,{timeout:4000,force:false});await p.waitForTimeout(120);clicks++;seenAct.add(job.x.act);
   const main=await p.evaluate(()=>document.getElementById('main').innerHTML.length).catch(()=>0);
   if(p.errs.length>before||main<50)bad.push(`${job.name} › ${job.x.sel}: ${p.errs.slice(before).join(' | ')||'빈 화면'}`);
   if(job.depth===1){const c=await collect(p).catch(()=>null);if(c&&c.inSheet&&!seenSheet.has(c.title)){seenSheet.add(c.title);c.out.forEach(y=>jobs.push({path:[...job.path,job.x.sel],name:job.name+' › '+c.title,x:y,depth:2}))}}}
  catch(e){const m=String(e.message).split('\n')[0];if(!/Timeout|intercepts|not visible|detached|navigat/.test(m))bad.push(`${job.name} › ${job.x.sel}: ${m}`)}finally{if(p)await p.context().close().catch(()=>{})}};
 let i=0;await Promise.all([...Array(W)].map(async()=>{while(i<jobs.length){const j=jobs[i++];await run(j)}}));
 const miss=ACTS.filter(a=>!seenAct.has(a));
 console.log(`눌러 본 버튼 ${clicks}개 (상태 ${STATES.length}개 + 창 ${seenSheet.size}개)`);
 console.log(`동작 ${ACTS.length}개 중 ${ACTS.length-miss.length}개 실행 (${Math.round((ACTS.length-miss.length)/ACTS.length*100)}%)`);
 console.log('안 눌린 동작:',miss.join(', ')||'없음');console.log('SEEN '+[...seenAct].join(','));
 console.log(bad.length?'오류 '+bad.length+'개\n'+bad.slice(0,30).join('\n'):'오류 없음');await b.close();process.exit(bad.length?1:0)})();

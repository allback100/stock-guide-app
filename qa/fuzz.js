// 무작위 사용: 화면 크기 3가지 × 750번. 버튼·입력·차트 끌기·스크롤·뒤로를 섞어요. 오류와 가로 넘침을 확인해요
const {chromium}=require('playwright');const {open}=require('./_seed');
const N=+(process.env.N||750);
(async()=>{const b=await chromium.launch();let total=0,bad=[];
for(const [vp,seed] of [[{width:320,height:640},11],[{width:390,height:844},22],[{width:820,height:1180},33]]){
 let s=seed;const rnd=()=>(s=(s*1103515245+12345)%2147483648)/2147483648;const pick=a=>a[Math.floor(rnd()*a.length)];
 const p=await open(b,[],{vp});const log=[];
 for(let k=0;k<N;k++){total++;const r=rnd();
  try{
   if(r<.62){const n=await p.$$eval('[data-act]',els=>els.filter(e=>{const x=e.getBoundingClientRect();return x.width&&x.height&&!e.disabled&&!e.closest('[hidden]')&&x.bottom>0&&x.top<innerHeight}).length);
     if(n){const i=Math.floor(rnd()*n);const d=await p.evaluate(i=>{const els=[...document.querySelectorAll('[data-act]')].filter(e=>{const x=e.getBoundingClientRect();return x.width&&x.height&&!e.disabled&&!e.closest('[hidden]')&&x.bottom>0&&x.top<innerHeight});const e=els[i];const a=e.dataset.act;if(['bkapply','bksave','resetlook','pfdel','ca-del','delal','wdel'].includes(a)&&Math.random()<.7)return 'skip '+a;e.click();return a},i);log.push(d)}}
   else if(r<.72){const inp=await p.$$('input:not([type=file]):not([type=checkbox]):not([type=range]),textarea');const vis=[];for(const e of inp)if(await e.isVisible())vis.push(e);if(vis.length){const e=pick(vis);await e.fill('');await e.type(pick(['123','1,000','0.5','ㅎㅂ','north','99999999','','-3','abc','12.345']),{delay:0});log.push('type')}}
   else if(r<.82){const ch=await p.$$('.chart.dchart, .navb, input[type=range]');const vis=[];for(const e of ch)if(await e.isVisible())vis.push(e);if(vis.length){const bb=await pick(vis).boundingBox();if(bb){const y=bb.y+Math.min(40,bb.height/2);await p.mouse.move(bb.x+bb.width*rnd(),y);await p.mouse.down();await p.mouse.move(bb.x+bb.width*rnd(),y,{steps:4});await p.mouse.up();log.push('drag')}}}
   else if(r<.9){await p.mouse.wheel(0,(rnd()-.4)*900);log.push('scroll')}
   else if(r<.95){const sl=await p.$$('select');const vis=[];for(const e of sl)if(await e.isVisible())vis.push(e);if(vis.length){const e=pick(vis);const opts=await e.$$eval('option',o=>o.map(x=>x.value));await e.selectOption(pick(opts));log.push('select')}}
   else{await p.keyboard.press('Escape');log.push('esc')}
   await p.waitForTimeout(25);
  }catch(e){if(!/Timeout|detached|not attached|Execution context|navigat|closed/.test(e.message))bad.push(`${vp.width}px #${k}: ${e.message.split('\n')[0]}`)}
  if(p.errs.length){bad.push(`${vp.width}px #${k} (${log.slice(-4).join(' → ')}): ${p.errs.join(' | ')}`);p.errs.length=0}
  if(k%50===49){const ov=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth).catch(()=>0);if(ov>1)bad.push(`${vp.width}px #${k}: 가로 넘침 ${ov}px (${log.slice(-4).join(' → ')})`);
    const blank=await p.evaluate(()=>(document.getElementById('main')||{innerHTML:''}).innerHTML.length).catch(()=>1);if(blank<50)bad.push(`${vp.width}px #${k}: 빈 화면`)}}
 await p.context().close()}
console.log(`무작위 동작 ${total}번 (화면 3가지)`);console.log(bad.length?'문제 '+bad.length+'개\n'+bad.slice(0,30).join('\n'):'문제 없음');await b.close();process.exit(bad.length?1:0)})();

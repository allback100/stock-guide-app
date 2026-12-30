// 버튼 통일 검사: 모든 화면의 .btn이 정한 세 모양(주·연한·테두리)과 크기 세 가지만 쓰는지, 글씨만 있는 버튼이 새로 생기지 않았는지 (약 20초)
const {chromium}=require('playwright');const q=require('./_seed.js');
(async()=>{const b=await chromium.launch();let bad=0,n=0,sc=0;const C='.quick [data-act=calcmenu]';
const L=q.STATES.concat([['settings',['[data-act=settings]']],['backup',['[data-act=settings]','[data-act=backup]']],['cc',['.quick [data-act=ccnew]']],['fx',[C,'.cm[data-act=fxopen]']],['avg',[C,'.cm[data-act=icavg]']],['load',[C,'.cm[data-act=icavg]','[data-act=icload]']],['tax',[C,'.cm[data-act=ictaxo]']],['port',['.pfcard']],['pfnew',['.pfcard','main [data-act=pfnew]']],['todo',['[data-act=hseg] >> nth=1']]]);
const J=[];for(const t of [{},{theme:'dark'},{pal:'grape'}])for(const l of L)J.push([t,l]);let k=0;
await Promise.all([0,1,2,3].map(async()=>{while(k<J.length){const [t,[name,st]]=J[k++],id=name+Object.values(t).join('');let p;try{p=await q.open(b,st,{store:{...q.STORE,seenv:'9.9.9',...t},nopush:true});await p.addStyleTag({content:'*{transition:none!important}'});
 const r=await p.evaluate(()=>{const sh=!document.querySelector('#sheet').hidden,v=(x,c='background-color')=>{const d=document.createElement('i');d.style.cssText=`position:absolute;${c}:var(${x})`;document.body.append(d);const o=getComputedStyle(d).getPropertyValue(c);d.remove();return o},K={pri:[v('--pri'),v('--onpri')],ghost:[v('--card'),v('--ink')],'':[v('--accbg'),v('--acc')]},fs=parseFloat(getComputedStyle(document.documentElement).fontSize);
  const E=[...document.querySelectorAll(sh?'#sheet .btn':'#main .btn')].filter(e=>e.offsetParent),o=[];
  for(const e of E){const s=getComputedStyle(e),c=e.classList,w=c.contains('pri')?'pri':c.contains('ghost')?'ghost':'',T=e.textContent.trim().slice(0,16);
   if(!e.disabled&&(s.backgroundColor!==K[w][0]||s.color!==K[w][1]))o.push(['색',T,w,s.backgroundColor,s.color]);
   if(s.borderRadius!==(c.contains('sm')?'12px':'15px'))o.push(['둥글기',T,s.borderRadius]);if(s.fontWeight!=='800')o.push(['굵기',T,s.fontWeight]);
   if(e.offsetHeight<(c.contains('lg')?48:c.contains('sm')?38:44)-.5)o.push(['높이',T,e.offsetHeight])}
  /* 강조색 글씨인데 바탕도 테두리도 없는 버튼 = 버튼처럼 안 보임 */
  for(const e of document.querySelectorAll(sh?'#sheet button':'#main button')){if(!e.offsetParent)continue;const s=getComputedStyle(e);if(s.color===K[''][1]&&s.backgroundColor==='rgba(0, 0, 0, 0)'&&s.borderTopWidth==='0px'&&e.textContent.trim())o.push(['글씨만',e.textContent.trim().slice(0,16),e.className])}
  return [E.length,o]});n+=r[0];sc++;for(const x of r[1]){bad++;console.log('BAD',id,x.join(' | '))}if(p.errs.length){bad++;console.log('BAD',id,p.errs[0])}}catch(e){bad++;console.log('BAD',id,e.message.split('\n')[0])}if(p)await p.context().close()}}));
console.log(`${bad} BAD · 화면 ${sc} · 버튼 ${n}개`);await b.close();process.exit(bad||n<100?1:0)})()

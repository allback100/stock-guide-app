// 폰 글꼴 배율: 앱이 보내는 os:fontScale 값에 맞춰 글자 크기 단계가 바뀌는지, 그때 화면이 넘치지 않는지
const {chromium}=require('playwright');const {open}=require('./_seed');
(async()=>{const b=await chromium.launch();const R=[];let bad=0;const ok=(c,m)=>{R.push((c?'OK  ':'BAD ')+m);if(!c)bad++};
const store=Object.assign({},require('./_seed').STORE,{fontSet:false,font:1});
const scr=[['home',[]],['stock',['.tabs [data-tab=find]','[data-act=results]','[data-act=partial]','.item[data-act=stock] >> nth=0']],['kospi',['.tabs [data-tab=market]','[data-act=mopen][data-id=kospi]','.mdet [data-act=inst][data-id=kospi]','[data-act=itab][data-v=chart]']],['calc',['[data-act=calcmenu]','.cm[data-act=fxopen]']],['port',['.pfcard']],['settings',['[data-act=settings]']],['why',['.quick [data-act=whylist]','#sheet .wrow[data-act=why][data-c="000130"]']],['whyform',['.quick [data-act=whylist]','#sheet [data-act=whyman]']]];
for(const [v,want] of [[.85,0],[.9,0],[1,1],[1.15,2],[1.3,3]])for(const w of [320,360,412]){
 const p=await open(b,[],{store,vp:{width:w,height:800}});
 await p.evaluate(v=>window.dispatchEvent(new MessageEvent('message',{data:JSON.stringify({type:'os:fontScale',value:v})})),v);await p.waitForTimeout(80);
 const f=await p.evaluate(()=>JSON.parse(localStorage.getItem('jusik-gilljabi-v1')).font);ok(f===want,`${w}px 배율 ${v} → 글자 ${['작게','보통','크게','아주 크게'][f]}`);
 for(const [n,steps] of scr){if(!(await p.evaluate(()=>document.getElementById('sheet').hidden)))await p.click('[data-act=close]');await p.click('.tabs [data-tab=home]');await p.evaluate(()=>scrollTo(0,0));for(const s of steps){await p.click(s);await p.waitForTimeout(50)}
  const ov=await p.evaluate(()=>{const W=innerWidth,o=[];if(document.documentElement.scrollWidth>W+1)o.push('page '+document.documentElement.scrollWidth);for(const el of document.querySelectorAll('button,.tag,.pill')){if(el.closest('.chips,.hscroll'))continue;const r=el.getBoundingClientRect();if(r.width&&(r.right>W+1||r.left<-1))o.push((el.textContent||'').trim().slice(0,12))}return o});
  if(ov.length){ok(false,`${w}px 배율 ${v} ${n}: 넘침 ${ov.slice(0,3).join(', ')}`)}}
 await p.context().close()}
/* 직접 고른 뒤에는 폰 배율을 따라가지 않아요 */
const p=await open(b,[],{store:Object.assign({},store,{fontSet:true,font:1})});await p.evaluate(()=>window.dispatchEvent(new MessageEvent('message',{data:JSON.stringify({type:'os:fontScale',value:1.3})})));await p.waitForTimeout(80);
ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('jusik-gilljabi-v1')).font)===1,'직접 고른 뒤에는 따라가지 않음');
console.log(R.filter(x=>x.startsWith('BAD')).join('\n')||'모든 조합 통과');console.log(`확인 ${R.length}개 · 문제 ${bad}개`);await b.close();process.exit(bad?1:0)})();

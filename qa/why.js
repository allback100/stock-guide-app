// 오늘 흐름 분석 · 계산 검사: 정답을 아는 상황 / 방향 뒤집기 / 무작위 / 구간 나누기 / 미래 자료 안 보기 / 샘플 하루
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');let bad=0,cnt=0;const ok=(c,m)=>{cnt++;if(!c)bad++;console.log(c?'OK ':'BAD',m)};
(async()=>{
 const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 let h=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8');const mark='function start(d){';if(h.split(mark).length!==2)throw Error('시작 함수 못 찾음');
 h=h.replace(mark,'window.__T={wyEval,wyCtx,wySeg,wyRet,wyTop,wyBody,wyNowSay,wyPhSay,wyDay3,wyShort,josa,krTick,volShare,STOCKS,DAYX,detailData,rng};'+mark);
 await p.setContent(h,{waitUntil:'load'});await p.waitForTimeout(200);

 console.log('── 1. 정답을 아는 상황');
 const N=(e,q,o={})=>({e,q,af:q,at:'10:20',age:120,kp:0,ty:'공시',title:'시험 소식',...o}),B={mn:'코스피',avg:1.2,news:[]};
 const C=[
  ['시장이 올라서 함께 오름',{R:1.02,M:.96},'mkt',2,/시장 전체가 올라서/],
  ['시장이 내려서 함께 내림',{R:-1.02,M:-.96},'mkt',2,/시장 전체가 내려서/],
  ['장 전 공시로 높게 시작',{R:3,M:.3,gap:2.4,news:[N(1,2.3,{pre:true})]},'news',2,/시험 소식.*가장 큰 이유/],
  ['장중 나쁜 뉴스 뒤 하락',{R:-3,M:.4,news:[N(-1,-2.5,{ty:'뉴스'})]},'news',2,/가장 큰 이유/,/코스피는 반대로/],
  ['소식보다 가격이 먼저 움직임 → 이유로 안 봄',{R:3,M:.2,avg:1,news:[N(1,.02,{af:.1,at:'14:00'})]},null,0,/찾지 못했어요/,/나오기 전에 이미/],
  ['좋은 소식인데 하락 → 이유로 안 봄',{R:-2,M:0,avg:1,news:[N(1,-.4)]},null,0,/평소보다 크게 움직였으니/,/좋은 소식.*내렸어요/],
  ['막 나온 소식 → 짐작까지만',{R:1.5,M:0,avg:1,news:[N(1,1,{age:1})]},'news',1,/때문일 수 있어요/],
  ['아무 근거 없는 큰 움직임',{R:2.4,M:.1,avg:1},null,0,/찾지 못했어요. 평소보다 크게/],
  ['평소 흔들림 안',{R:.8,M:0},'noise',1,/특별한 이유가 없을 수/],
  ['업종 평균이 함께 오름',{R:2,M:.3,S:1.9},'sec',2,/같은 업종이 함께 오른/],
  ['업종은 반대',{R:2,M:0,S:-1,avg:1},null,0,/찾지 못/,/업종 때문은 아니에요/],
  ['외국인·기관이 함께 삼',{R:1.6,M:.1,avg:1,fl:{f:8,g:5,d:'x'}},'flow',1,/외국인과 기관이 함께 산/],
  ['외국인·기관은 팔았는데 오름',{R:1.6,M:.1,avg:1,fl:{f:-8,g:-5,d:'x'}},null,0,/찾지 못/,/개인이 산 힘/],
  ['배당락일 하락',{R:-2.1,M:0,avg:1,exdiv:{}},'exdiv',1,/배당락/],
  ['배당락일이어도 오르면 이유 아님',{R:2.1,M:0,avg:1,exdiv:{}},null,0,/찾지 못/],
  ['횡보: 시장도 조용',{R:.1,M:.1,vr:1},'calm',1,/시장 전체가 조용/],
  ['횡보: 거래 많은데 제자리',{R:.1,M:.35,vr:2},'tug',1,/팽팽/],
  ['횡보: 거래 적음',{R:-.1,M:.35,vr:.6},'quiet',1,/사고파는 사람이 적어서/],
  ['횡보: 시장은 올랐는데 막힘',{R:.1,M:.9,vr:1},'cancel',1,/파는 힘에 막혀/],
  ['횡보: 시장은 내렸는데 버팀',{R:-.1,M:-.9,vr:1},'cancel',1,/사는 힘이 버텨/],
  ['횡보: 올랐다가 제자리',{R:.1,M:.35,hiR:2.4,loR:-.2},'round',1,/오르려다/],
  ['횡보: 내렸다가 제자리',{R:.1,M:.35,hiR:.2,loR:-2.4},'round',1,/내리려다/],
  ['횡보: 외국인·기관 엇갈림',{R:.1,M:.35,fl:{f:9,g:-8,d:'x'}},'split',1,/반대로 움직여서/],
  ['횡보: 좋은 소식에도 제자리',{R:.1,M:.35,news:[N(1,.1)]},'news0',1,/맞서서 제자리/],
  ['횡보: 근거 없음',{R:.1,M:.35,vr:1},null,0,/힘이 비슷해 보여요/],
  ['직접 찾은 소식 + 순서 확인',{R:2,M:.2,avg:null,news:[{e:1,q:null,tm:1,title:'수주'}]},'news',2,/가장 큰 이유/],
  ['직접 찾은 소식, 순서 모름 → 짐작까지만',{R:2,M:.2,avg:null,news:[{e:1,q:null,tm:0,title:'수주'}]},'news',1,/때문일 수 있어요/],
  ['직접 찾은 소식, 가격이 먼저 → 이유로 안 봄',{R:2,M:.2,avg:null,news:[{e:1,q:null,tm:-1,title:'수주'}]},null,0,/찾지 못/,/이미 올라/]];
 const R=await p.evaluate(C=>C.map(x=>{const E=window.__T.wyEval(x);return {top:E.top&&E.top.id,cert:E.cert,line:E.line,A:E.A.join(' '),own:E.own}}),C.map(c=>({...B,...c[1]})));
 C.forEach((c,i)=>{const r=R[i],g=r.top===c[2]&&r.cert===c[3]&&c[4].test(r.line)&&(!c[5]||c[5].test(r.A));ok(g,`${c[0]} → ${r.line}${g?'':' ['+r.top+','+r.cert+'] '+r.A}`)});

 console.log('── 2. 무작위 4,000개: 방향을 뒤집으면 답도 정확히 뒤집히는지, 이상한 글자가 없는지');
 const Z=await p.evaluate(()=>{const T=window.__T,r=T.rng(7),u=(a,b)=>a+(b-a)*r(),pk=a=>a[Math.floor(r()*a.length)],out={n:0,mir:0,bad:[],txt:[],dir:[],sum:0,ord:0,cert:[0,0,0]};
  const neg=x=>x==null?x:-x,mirror=X=>({...X,R:-X.R,M:neg(X.M),S:neg(X.S),gap:neg(X.gap),hiR:neg(X.loR),loR:neg(X.hiR),peer:X.peer&&{...X.peer,v:-X.peer.v},us:X.us&&{...X.us,v:-X.us.v},fl:X.fl&&{...X.fl,f:neg(X.fl.f),g:neg(X.fl.g),dir:neg(X.fl.dir)},news:X.news.map(n=>({...n,e:-n.e,q:neg(n.q),af:neg(n.af)})),mac:(X.mac||[]).map(m=>({...m,dir:-m.dir})),seat:(X.seat||[]).map(z=>({...z,dir:-z.dir}))});
  for(let i=0;i<4000;i++){const m=r()<.3,F=v=>v.toFixed(0)+'원',o=r()<.8?u(-1.5,1.5):null;
   const X={R:r()<.3?u(-.35,.35):u(-6,6),M:o,mn:pk(['코스피','코스닥','S&P 500','미국 시장']),S:r()<.2?u(-3,3):null,avg:m?null:u(.4,2.5),gap:r()<.7?u(-2,2):null,hiR:r()<.7?u(0,4):null,loR:r()<.7?u(-4,0):null,vr:r()<.8?u(.3,4):null,
    peer:r()<.3?{g:'기술주',n:pk([1,2,3]),v:u(-3,3),d:'가 +1%'}:null,us:r()<.3?{g:'은행주',n:pk([1,2]),v:u(-3,3),d:'나 +1%'}:null,br:r()<.2,
    news:r()<.5?Array.from({length:pk([1,1,2,3])},()=>m?{e:pk([1,-1]),q:null,tm:pk([1,0,-1]),title:'직접'}:{e:pk([1,-1,0]),q:u(-3,3),af:u(-3,3),pre:r()<.4,at:'10:20',age:pk([1,5,15,100]),kp:u(-1,1),ty:pk(['공시','뉴스','실적']),title:'소식 ('+i+')'}):[],
    fl:r()<.3?(m?{f:null,dir:pk([1,0,-1]),mix:r()<.5}:{f:u(-12,12),g:u(-12,12),d:'외국인'}):null,mac:r()<.2?[{n:pk(['유가','원/달러 환율']),ch:u(-3,3),dir:pk([1,-1]),why:'까닭이에요'}]:[],seat:r()<.3?[{id:pk(['brk','ma','rsi','run']),dir:pk([1,-1]),sc:.3,t:'자리',d:'설명'}]:[],ev:r()<.3?['오늘 밤 11:30 ‘일정’']:[],nw:r()<.1?true:undefined};
   if(X.fl&&X.fl.f===null)X.fl.mix=X.fl.dir===0;if(X.gap==null)X.news.forEach(n=>n.pre=false);
   const E=T.wyEval(X),G=T.wyEval(mirror(X));out.n++;out.cert[E.cert]++;
   const k=e=>e.F.map(f=>f.id+':'+f.sc.toFixed(6)).join('|')+'#'+e.cert+'#'+(e.top?e.top.id:'')+'#'+e.A.length;if(k(E)!==k(G)||E.day!==(G.day?-G.day:0))out.mir++,out.bad.length<3&&out.bad.push([JSON.stringify(X),k(E),k(G)]);
   const t=[E.line,E.dec,E.main,...E.A,...E.F.flatMap(f=>[f.t,f.d])].join(' ');if(/undefined|NaN|null|Infinity|\[object/.test(t)&&out.txt.length<3)out.txt.push(t.slice(0,300));
   if(E.top&&!['mac','news','news0'].includes(E.top.id)&&E.day&&(E.day>0?/내려서 함께|내린 영향|판 영향|더 밀린|쉬어 가는/:/올라서 함께|오른 영향|산 영향|힘이 붙은|되오른/).test(E.main))out.dir.push(E.main);
   if(E.F.some((f,i)=>f.sc<0||f.sc>.98||i&&f.sc>E.F[i-1].sc+1e-9)||!!E.top!==(E.cert>0)||E.top&&E.top.sc<.35||E.cert===2&&E.top.sc<.6)out.ord++;
   if(X.M!=null&&Math.abs(Math.round(X.R*100)/100-Math.round(X.M*100)/100-E.own)>1e-6)out.sum++}
  return out});
 ok(Z.n===4000&&Z.mir===0,`방향 뒤집기 ${Z.n}개 중 어긋남 ${Z.mir}`);if(Z.bad.length)console.log(Z.bad[0]);ok(!Z.txt.length,`이상한 글자 없음 ${Z.txt[0]||''}`);ok(!Z.dir.length,`오름·내림 말이 반대로 나온 것 ${Z.dir.length} ${Z.dir[0]||''}`);ok(Z.ord===0,'점수 순서·확실한 정도 규칙 지킴');ok(Z.sum===0,'시장 몫 + 나머지 = 합계');console.log('     못 찾음/짐작/뚜렷',Z.cert.join('/'));

 console.log('── 3. 구간 나누기 (모양을 아는 가격)');
 const G=await p.evaluate(()=>{const T=window.__T,mk=f=>Array.from({length:391},(_,i)=>100*(1+f(i)/100)),r=T.rng(3),z=(Q,j=390,rg=1.5,nm)=>{const s=T.wySeg(Q,j,rg,nm);return {S:s.S.map(p=>[p.a,p.b,p.c]),now:s.now}};
  return {slow:z(mk(i=>(i<90?3*i/90:3+(i-90)*.0062))),jit:z(mk(i=>(i<90?3*i/90:3+(i-90)*.0062+(i%13<6?.18:-.18)))),up:z(mk(i=>3*i/390)),dn:z(mk(i=>-3*i/390)),flat:z(mk(()=>(r()-.5)*.08)),half:z(mk(i=>i<195?2*i/195:2)),V:z(mk(i=>i<195?-3*i/195:-3+3*(i-195)/195)),stair:z(mk(i=>i<80?0:i<120?(i-80)/40*2:i<260?2:i<300?2+(i-260)/40*2:4)),nw:z(mk(i=>i<200?0:-Math.min(2,(i-200)*.2)),212,1.5,[200]),nw2:z(mk(i=>i<200?0:-Math.min(2,(i-200)*.2)),203,1.5,[200]),old:z(mk(i=>i<200?0:-Math.min(2,(i-200)*.2)),300,1.5,[200]),tiny:[5,6,24,30,49,50,54,55,60].map(j=>z(mk(i=>i/390),j))}});
 const cl=x=>x.S.map(s=>s[2]).join();
 ok(cl(G.up)==='1'&&G.up.now.c===1,'계속 오름 → 오름 한 구간');ok(cl(G.dn)==='-1','계속 내림 → 내림 한 구간');ok(cl(G.flat)==='0'&&G.flat.now.c===0,'잔떨림 → 횡보 한 구간');
 ok(G.slow.now.c===1,'크게 오른 뒤 천천히 꾸준히 오름 → 지금도 오름');ok(G.jit.now.c===0,'크게 오른 뒤 위아래로 흔들림 → 지금은 횡보');
 ok(cl(G.half)==='1,0'&&Math.abs(G.half.S[0][1]-195)<=15,`오른 뒤 횡보, 바뀐 곳 ${G.half.S[0][1]}분 (정답 195)`);ok(cl(G.V)==='-1,1'&&Math.abs(G.V.S[0][1]-195)<=15,`V자, 바닥 ${G.V.S[0][1]}분 (정답 195)`);ok(cl(G.stair)==='0,1,0,1,0',`계단 모양 다섯 구간 ${JSON.stringify(G.stair.S)}`);
 ok(G.nw.now.a===200&&G.nw.now.w===12&&G.nw.now.c===-1,'30분 안에 나온 소식 → 그 시각부터 "지금"');ok(G.nw2.now.a===173,'나온 지 5분이 안 됐으면 아직 최근 30분');ok(G.old.now.a===270&&G.old.now.c===0,'오래된 소식이면 최근 30분 → 횡보');ok(G.tiny.every(x=>x.S[0][0]===0&&x.S[x.S.length-1][1]>=5),'장 초반 5~60분도 계산됨');

 console.log('── 4. 24종목 × 5분마다: 구간이 빈틈없는지, 글자가 온전한지');
 const A=await p.evaluate(()=>{const T=window.__T,o={n:0,gap:0,many:0,now:0,ret:0,txt:[],ch:0,ms:0},t0=performance.now();
  for(const s of T.STOCKS)for(let j=5;j<=390;j+=5){const X=T.wyCtx(s.c,j),E=T.wyEval(X),S=X.seg.S;o.n++;if(S[0].a!==0||S[S.length-1].b!==j||S.some((q,i)=>q.b<=q.a||i&&q.a!==S[i-1].b))o.gap++;if(S.length>5||S.some((q,i)=>i&&q.c===S[i-1].c))o.many++;if(X.seg.now.c!==S[S.length-1].c)o.now++;
   if(Math.abs(S.reduce((a,q)=>a*(1+q.r/100),1)-X.Q[j]/X.Q[0])>1e-9)o.ret++;const t=T.wyTop(X,E,'')+T.wyBody(X,E);if(/undefined|NaN|>null|Infinity|\[object/.test(t)&&o.txt.length<3)o.txt.push(s.n+j+t.match(/.{60}(undefined|NaN|>null|Infinity|\[object).{40}/)[0]);if(j===390&&Math.abs(X.R-s.ch)>.011)o.ch++}
  o.ms=(performance.now()-t0)/o.n;return o});
 ok(A.n===24*78&&!A.gap&&!A.many&&!A.now&&!A.ret,`${A.n}개: 빈틈 ${A.gap}, 5개 넘음·겹침 ${A.many}, '지금'과 마지막 구간 다름 ${A.now}, 합계 안 맞음 ${A.ret}`);ok(!A.txt.length,'화면 글자에 이상 없음 '+(A.txt[0]||''));ok(!A.ch,'마감 등락률이 종목 화면과 같음');console.log('     한 번 분석하고 그리는 글 만들기',A.ms.toFixed(2)+'ms');

 console.log('── 5. 미래 자료 안 보기: 고른 시각 뒤의 가격·거래·지수·수급을 엉터리로 바꿔도 답이 같아야 해요');
 const L=await p.evaluate(()=>{const T=window.__T,o={n:0,diff:[],ctl:0},say=(c,j)=>{const X=T.wyCtx(c,j),E=T.wyEval(X);return T.wyTop(X,E,'')+T.wyBody(X,E)},wipe=()=>Object.keys(T.DAYX).filter(k=>k.startsWith('s:')).forEach(k=>delete T.DAYX[k]);
  for(const s of T.STOCKS)for(const j of [20,85,130,255,340]){wipe();const a=say(s.c,j),d=T.detailData(s.c),e=d.M-1,F=d.F&&d.F[e],G=d.G&&d.G[e];T.STOCKS.forEach(q=>T.wyRet(q.c,390));const b=T.DAYX['s:'+s.c];
   for(let k=j+1;k<b.w.Q.length;k++){b.w.Q[k]*=1+Math.sin(k)*.3;b.w.I[k]+=Math.cos(k)*5;b.w.cv[k]*=3}for(const k in T.DAYX)if(k.startsWith('s:')){const x=T.DAYX[k];for(let i=j;i<x.C.length;i++){x.C[i]*=1.4;x.H[i]*=1.5;x.L[i]*=.5}x.c*=1.4}if(d.F){d.F[e]=-9e9;d.G[e]=-9e9}
   const z=say(s.c,j);if(d.F){d.F[e]=F;d.G[e]=G}o.n++;if(a!==z)o.diff.push(s.n+' '+j)}
  /* 검사 자체가 살아 있는지: 고른 시각 앞을 바꾸면 답이 달라져야 함 */
  wipe();const a=say('000010',200);const b=T.DAYX['s:000010'];for(let k=100;k<=200;k++)b.w.Q[k]*=1.05;o.ctl=a!==say('000010',200);wipe();return o});
 ok(L.n===120&&!L.diff.length,`${L.n}개 시점 모두 답이 그대로 ${L.diff.slice(0,4).join(', ')}`);ok(L.ctl,'(확인용) 앞쪽 가격을 바꾸면 답이 달라짐');

 console.log('── 6. 샘플 하루가 이야기와 맞는지');
 const D=await p.evaluate(()=>{const T=window.__T;return T.STOCKS.map(s=>{const X=T.wyCtx(s.c),d=T.detailData(s.c),e=d.M-1,b=X.b,n=X.news.find(n=>!n.pre);const at=n&&T.wyCtx(s.c,n.m);return {n:s.n,v:Math.abs(b.V.reduce((a,b)=>a+b,0)/d.V[e]-1)<1e-6,hl:Math.max(...b.H)<=d.H[e]+1e-6&&Math.min(...b.L)>=d.L[e]-1e-6&&Math.abs(b.C[b.K-1]-d.C[e])<1e-6,vb:at&&at.vr,q:n&&n.q*n.e,late:X.late.length}})});
 ok(D.every(x=>x.v&&x.hl),'1분 자료의 거래량 합·고가·저가·종가가 하루 값과 같음');const w=D.filter(x=>x.vb);ok(w.length===3&&w.every(x=>x.vb>.7&&x.vb<1.3&&x.q>=1),'장중 소식 종목: 소식 전 거래는 평소만큼, 소식 뒤 10분에 1% 넘게 반응 '+w.map(x=>`${x.n} ${x.vb.toFixed(2)}배 ${x.q.toFixed(1)}%`).join(', '));ok(D.filter(x=>x.late).length>=1,'장이 끝난 뒤 나온 소식은 따로 뺌: '+D.filter(x=>x.late).map(x=>x.n).join());
 const J=await p.evaluate(()=>{const T=window.__T;return [T.josa('코스피','은','는'),T.josa('코스닥','은','는'),T.josa('S&P 500','은','는'),T.josa('유가','이','가'),T.josa('원/달러 환율','이','가'),T.josa('미국 시장','은','는'),T.krTick(78437),T.krTick(1999.6),T.krTick(4321),T.krTick(612345),T.wyShort('"전기차 판매 둔화" 업계 전망 잇따라 (종합)')].join()});
 ok(J==='코스피는,코스닥은,S&P 500은,유가가,원/달러 환율이,미국 시장은,78400,2000,4320,612000,전기차 판매 둔화 업계 전망 잇따라','조사·호가 단위·제목 줄이기 '+J);

 ok(!errs.length,'오류 기록 없음 '+errs.join());console.log(`합계 ${cnt}개 중 실패 ${bad}`);await b.close();process.exit(bad?1:0)})();

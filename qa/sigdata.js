const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
let h=fs.readFileSync(require('path').resolve(__dirname,'../index.html'),'utf8');
const rows=[...h.matchAll(/\['([^']+)','([0-9A-Z]+)','(kr|us)','[^']+',([\d.]+),(-?[\d.]+),((?:-?[\d.]+|null),?){14}\]/g)];
const stat={};for(const m of h.matchAll(/\n \['([^']+)','([0-9A-Z]+)','(?:kr|us)',(.*)\],?/g)){const f=m[3].split(',');stat[m[2]]={ma20:+f[12],hi:+f[13],rsi:+f[14]}}
h=h.replace('function start(d){','window.__T={STOCKS,SER,sigOf,sigHead,smaAt,rsiAt,maxBefore,N};function start(d){');
await p.setContent(h,{waitUntil:'load'});await p.waitForTimeout(300);
const r=await p.evaluate(()=>{const T=window.__T,out=[];
 for(const s of T.STOCKS){const a=T.SER['s:'+s.c],g=T.sigOf(s.c),e=T.N-1;
  // 골든/데드 가격 검산
  const b=a.slice();b.push(g.sh.P);const d=T.smaAt(b,5,e+1)-T.smaAt(b,20,e+1);
  const b2=a.slice();b2.push(g.md.P);const d2=T.smaAt(b2,20,e+1)-T.smaAt(b2,60,e+1);
  let r70=null,r30=null;if(g.r70){const c=a.slice();c.push(g.r70);r70=T.rsiAt(c,e+1)}if(g.r30){const c=a.slice();c.push(g.r30);r30=T.rsiAt(c,e+1)}
  out.push({c:s.c,n:s.n,rsi:s.rsi,ma20:s.ma20,hi:s.high52,chk5_20:Math.abs(d)/a[e],chk20_60:Math.abs(d2)/a[e],r70,r30,head:T.sigHead(g).main,sub:T.sigHead(g).sub,prev:a[e-1],p:a[e],ch:s.ch,min:Math.min(...a)})}
 return out});
let bad=0;for(const x of r){const st=stat[x.c];const ok=st&&Math.abs(x.rsi-st.rsi)<=1.5&&x.ma20===!!st.ma20&&x.hi===!!st.hi&&x.chk5_20<1e-9&&x.chk20_60<1e-9&&(x.r70==null||Math.abs(x.r70-70)<.01)&&(x.r30==null||Math.abs(x.r30-30)<.01)&&Math.abs((x.p/x.prev-1)*100-x.ch)<.02&&x.min>0;
 if(!ok){bad++;console.log(JSON.stringify(x))}console.log(ok?'OK ':'BAD',x.n.padEnd(14),'rsi',x.rsi,'/',st&&st.rsi,'ma20',x.ma20,'hi',x.hi,'|',x.head,'|',x.sub)}
console.log('stocks',r.length,'bad',bad,'errors',errs.length?errs:'none');await b.close();process.exit(bad||errs.length||!r.length?1:0)})();

const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('file://'+require('path').resolve(__dirname,'../index.html'));await p.waitForTimeout(200);
const PAIRS=[['ink','card'],['ink','bg'],['sub','card'],['sub','bg'],['sub','soft'],['acc','card'],['acc','accbg'],['onpri','pri'],['onchip','chipon'],['lime','hero1'],['ink','hero1'],['ink','hero2'],['star','card'],['logo','bg',3],['up','card'],['down','card'],['up','upbg'],['down','downbg'],['ok','okbg'],['no','nobg'],['warn','warnbg'],['krt','krbg'],['imp','impbg'],['na','nabg'],['tipfg','tipbg'],['lime','hero2'],['ink','upbg'],['ink','downbg'],['ink','soft'],['na','card'],['card','sub'],['card','up'],['card','down']];
const r=await p.evaluate(PAIRS=>{const L=h=>{h=h.replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const c=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]};
 const cr=(a,b)=>{const x=L(a),y=L(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};const out=[];const R=document.documentElement;
 for(const pal of ['honey','sky','grape','latte','ink'])for(const th of ['light','dark']){R.setAttribute('data-theme',th);if(pal==='honey')R.removeAttribute('data-pal');else R.setAttribute('data-pal',pal);
  const cs=getComputedStyle(R),g=k=>k.startsWith('#')?k:cs.getPropertyValue('--'+k).trim();let worst=[99,''];const lows=[];
  for(const [a,b2,m=4.5] of PAIRS){const v=cr(g(a),g(b2));if(v<worst[0])worst=[v,a+'/'+b2];if(v<m)lows.push(a+'/'+b2+' '+v.toFixed(2))}
  out.push(`${pal.padEnd(6)} ${th.padEnd(5)} worst ${worst[0].toFixed(2)} (${worst[1]})${lows.length?' LOW: '+lows.join(', '):''}`)}
 return out},PAIRS);
const low=r.filter(x=>x.includes('LOW'));console.log(r.join('\n'));if(low.length)console.log('BAD 대비가 낮은 색 '+low.length+'가지');await b.close();process.exit(low.length||r.length!==10?1:0)})();

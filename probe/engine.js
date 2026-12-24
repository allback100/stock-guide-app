/* NEWS-ENGINE-START  진짜 뉴스 요약 엔진. 화면(DOM)을 쓰지 않아서 qa/news.js가 그대로 꺼내 시험해요.
   기사 제목과 시각만 읽어요. 이유는 단정하지 않고 "기사에 많이 나온 말"로만 보여 줘요. 숫자는 제목에 있는 것만 써요. */
const NWH=36e5,nwK=t=>new Date(t+9*NWH),nwDay=t=>nwK(t).toISOString().slice(0,10),nwHr=t=>{const d=nwK(t);return d.getUTCHours()+d.getUTCMinutes()/60},nwWd=d=>new Date(d+'T00:00:00Z').getUTCDay();
const nwDec=s=>String(s||'').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;|&#0?39;/g,"'").replace(/&nbsp;/g,' ').replace(/&#(\d{2,6});/g,(m,n)=>+n<0x110000?String.fromCodePoint(+n):'').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
const nwAt=s=>{s=String(s||'').trim();let m=/^(\d{4})-(\d\d)-(\d\d)[ T](\d\d):(\d\d)(?::(\d\d))?$/.exec(s);if(m)return Date.UTC(+m[1],m[2]-1,+m[3],m[4]-9,+m[5]);const v=Date.parse(s.replace(/^[A-Za-z]{3},\s*/,'').replace(/([+-]\d\d):(\d\d)$/,'$1$2'));return Number.isFinite(v)?v:null};
function nwParse(xml,src,now){const out=[];for(const b of String(xml||'').split(/<item[\s>]/i).slice(1,161)){const g=t=>(b.match(new RegExp('<'+t+'(?:\\s[^>]*)?>([\\s\\S]*?)</'+t+'>','i'))||[])[1];let t=nwDec(g('title')),s=src;const u=nwDec(g('link')),at=nwAt(nwDec(g('pubDate')||g('dc:date')));
  if(src==='구글뉴스'){const k=t.lastIndexOf(' - ');if(k>0){s=t.slice(k+3).slice(0,20);t=t.slice(0,k)}}
  if(t.length<6||t.length>200||!/^https?:\/\/[^\s"'<>]+$/.test(u)||at===null||at>now+6e5||now-at>6*864e5)continue;out.push({t,u,s:s.replace(/\s*뉴스$/,m=>m).slice(0,20),at})}return out}
const nwClean=t=>t.replace(/^(?:\s*\[(?:속보|단독|상보|종합|1보|2보|특징주)\])+\s*/,'').replace(/\s*\((?:종합\d*보?|상보|\d보|장종료|마감)\)\s*$/,'').trim();
const NW_UP='상승|오른|올라|올랐|오름|↑|▲|급등|반등|강세|강보합|회복|돌파|뛰|폭등|랠리|껑충',NW_DN='하락|내린|내려|내렸|내림|↓|▼|급락|약세|약보합|밀려|밀린|후퇴|붕괴|폭락|추락|속락|휘청|뚝|미끄러|털썩|조정';
const NW_NO=/전망|목표|예심|상장|내년|올해|연말|연초|이번\s?주|지난\s?주|주간|한\s?주|이달|월간|분기|보다|ETF|레버리지|인버스|선물|시총|편입|이전|역대|사상|개월|년\s?만|\d{4}년|야간|애프터|프리마켓|넥스트|가면|간다|갈까|할까|될까|시나리오|관건|부터|하면|이유/;
const NW_IX={kospi:'코스피(?!\\s?200)|KOSPI(?!\\s?200)',kosdaq:'코스닥(?!\\s?150)|KOSDAQ(?!\\s?150)',ndx:'나스닥(?!\\s?100)',spx:'S&P\\s?500(?:지수)?|에스앤피',dow:'다우'};
/* 한 제목에서 지수 하나 읽기: {dir,pct,lv,ph}. 다른 지수 이름이 나오면 거기서 끊어요 */
function nwRead(t,id){const all=new RegExp(Object.values(NW_IX).join('|')+'|필라|반도체\\s?지수|원.달러|환율|닛케이|항셍|대만|홍콩|일본|中|日|臺|港','g'),me=new RegExp(NW_IX[id]),m=me.exec(t);if(!m)return null;let seg=t.slice(m.index+m[0].length);all.lastIndex=0;const n=all.exec(seg);if(n)seg=seg.slice(0,n.index);if(NW_NO.test(seg.slice(0,40)))return null;
  const pre=t.slice(0,m.index),pm=/(\d{1,2}(?:\.\d+)?)\s?%\s?(대)?/.exec(seg),mv=/(?:상승|하락|급등|급락|올라|내려|오른|내린)?/.exec(''),up=new RegExp(NW_UP).exec(seg),dn=new RegExp(NW_DN).exec(seg);let dir=up&&dn?(pm?Math.abs(up.index-pm.index)<=Math.abs(dn.index-pm.index)?1:-1:up.index<dn.index?1:-1):up?1:dn?-1:0;
  const lm=/(?:^|[^\d.,])(\d{1,3}(?:,\d{3})+\.\d{1,2}|\d{3,5}\.\d{1,2})(?!\d|\s?%|\s?(?:원|조|억|포인트|p))/.exec(seg),ph=/마감|장종료|종료|마쳤|마쳐|거래\s?마/.test(t)?'close':/출발|개장|초반/.test(t)||/시작/.test(seg)?'open':/장중|전환|현재|오전|등락|반납|(?:상승|하락|오름|내림|강|약)세/.test(t)?'mid':'';
  if(!dir||!pm&&!lm&&/[가-힣]까(?=[?!…·,\s"'”’]|$)/.test(seg))return null;return {dir,pct:pm&&!pm[2]&&+pm[1]<=30?+pm[1]:null,lv:lm?+lm[1].replace(/,/g,''):null,ap:!!pm,dp:pm?(pm[1].split('.')[1]||'').length:0,near:!!pm&&!/…|\.\.\.|···/.test(seg.slice(0,pm.index)),ph,pre}}
/* 증시가 열린 날(세션) 찾기. 한국: 그날 9시~자정 기사. 미국: 새벽 4시 반~저녁 8시 기사는 간밤 장, 밤 10시 반~새벽은 지금 열린 장 */
/* 휴장일(화면이 캘린더에서 채워요)에 나온 기사는 지난 장을 다시 말한 것이라 그날 장으로 보지 않아요 */
const NWHOL={kr:{},us:{}};
const nwSesK=at=>{const h=nwHr(at),d=nwDay(at),w=nwWd(d);return h<(d==='2027-01-04'?10:9)||w===0||w===6||NWHOL.kr[d]?null:d};
const nwSesU=at=>{const h=nwHr(at),d=nwDay(at-(h<20?864e5:0)),w=nwWd(d);return h>=20&&h<22.4||w===0||w===6||NWHOL.us[d]?null:d};
const nwMode=a=>{const m=new Map();a.forEach(x=>m.set(x,(m.get(x)||0)+1));return [...m].sort((p,q)=>q[1]-p[1])[0]};
function nwIndex(L,id,now,kept){const us=!/^kos/.test(id),ses=us?nwSesU:nwSesK,R=[];for(const x of L){const d=ses(x.at),r=d&&nwRead(nwClean(x.t),id);if(r)R.push({...r,d,at:x.at,s:x.s,u:x.u,t:x.t})}
  const D=[...new Set(R.map(r=>r.d))].sort().reverse().filter(d=>now-Date.parse(d+'T00:00:00+09:00')<=5.5*864e5),b=D[1]?nwOne(R.filter(r=>r.d===D[1]),id,us):null,prev=b&&b.shut&&b.lv||kept&&kept.d<D[0]&&kept.lv||null,a=D[0]?nwOne(R.filter(r=>r.d===D[0]),id,us,prev):null;
  if(!a)return b&&b.shut?b:null;
  /* 목록에 없는 임시 휴장일을 위한 안전장치: 바로 전 장과 숫자가 똑같으면 지난 장을 다시 말한 기사예요 */
  return b&&b.shut&&b.dir===a.dir&&(a.lv!==null&&b.lv!==null?a.lv===b.lv:a.pct!==null&&!a.rough&&a.pct===b.pct)?b:a}
/* 방향: 언론사 수로 정하고, 같으면 지수 값까지 적은 기사 수로. 그래도 엇갈리면 0(말하지 않아요) */
function nwVote(A){const by=v=>new Set(A.filter(r=>r.dir===v).map(r=>r.s)).size;let U=by(1),D=by(-1);if(U===D){U=A.filter(r=>r.dir>0&&r.lv!==null).length;D=A.filter(r=>r.dir<0&&r.lv!==null).length}return U===D||Math.min(U,D)/Math.max(U,D)>.4?0:U>D?1:-1}
const nwLvOk=(id,v)=>v!==null&&(id==='kosdaq'?v>300&&v<4000:v>1000);
/* 숫자 고르기: "8%"·"8.1%"는 8.13%를 줄여 쓴 말로 보고, 가장 많은 언론사가 뒷받침하는 값을 골라요. 3%가 넘는데 한 곳만 말하면 쓰지 않아요(한 주 수익률 등) */
function nwNum(A,id){/* NW_BIGP */const P=A.filter(r=>r.pct!==null&&(r.pct<=3||new Set(A.filter(q=>q.pct!==null&&Math.abs(q.pct-r.pct)<1).map(q=>q.s)).size>1)),sup=(r,v)=>r.dp>1?Math.abs(r.pct-v)<.011:r.dp?v>r.pct-.051&&v<r.pct+.0999:v>=r.pct-.5&&v<r.pct+1;let g=[],pk=null,gw=0;
  for(const v of P){const h=P.filter(r=>sup(r,v.pct)),o=new Map();h.forEach(r=>o.set(r.s,Math.max(o.get(r.s)||0,r.dp?1:.4)));const w=[...o.values()].reduce((x,y)=>x+y,0)+(h.some(r=>r.ph==='close')?.5:0)+Math.min(v.dp,2)*.15+h.length*.001;if(w>gw){gw=w;g=h;pk=v}}
  /* 지수 값은 고른 등락률과 같은 기사에서 먼저. 다른 등락률을 말한 기사의 값은 쓰지 않아요 */
  const lo=A.filter(r=>nwLvOk(id,r.lv)),lg=lo.filter(r=>g.includes(r)),lv=lg.length?lg:lo.filter(r=>r.pct===null||!g.length),lm=lv.length?nwMode(lv.map(r=>r.lv)):null;
  return {pct:pk?pk.pct:null,dp:pk?Math.min(pk.dp,2):2,lv:lm?lm[0]:null}}
/* 하루치 기사에서 지수 하나. prev는 바로 전 장의 마감 값(있으면 장중 숫자가 맞는지 확인하는 데 써요) */
function nwOne(A,id,us,prev){const d=A[0].d,done=x=>us?(h=>h>=4.8&&h<20)(nwHr(x.at)):nwHr(x.at)>=15.5,cl=A.filter(r=>r.ph!=='open'&&done(r)&&r.ph!=='mid');
  const mk=(B,dir,q,o)=>{const b=B.slice().sort((x,y)=>(y.lv!==null)-(x.lv!==null)||(y.pct!==null)-(x.pct!==null)||y.at-x.at)[0];return {id,d,dir,pct:q.pct===null?null:q.pct*dir,dp:q.dp,rough:q.dp<2,lv:q.lv,at:Math.max(...B.map(r=>r.at)),n:new Set(B.map(r=>r.s)).size,s:b.s,u:b.u,...o}};
  if(cl.length){const dir=nwVote(cl);if(!dir)return null;const B=cl.filter(r=>r.dir===dir);return mk(B,dir,nwNum(B,id),{shut:true})}
  /* 장중. 1) 시작 값: 출발·개장 기사 */
  const O=A.filter(r=>r.ph==='open'),od=O.length?nwVote(O):0,ob=O.filter(r=>r.dir===od),on=od?nwNum(ob,id):null,open=on?{dir:od,pct:on.pct===null?null:on.pct*od,dp:on.dp,lv:on.lv}:null;
  /* 2) 지금 방향: 그 뒤 기사에서, 가장 최근 기사부터 100분 안의 언론사별 마지막 말(6곳까지). 숫자가 없으면 두 곳 넘게 같은 말을 하고 오늘 장이 열렸다는 기사(출발·개장)도 있어야 해요 */
  const M=A.filter(r=>r.ph!=='open').sort((x,y)=>y.at-x.at),per=new Map();for(const r of M)if(M[0].at-r.at<6e6&&!per.has(r.s)&&per.size<6)per.set(r.s,r);
  const Q=[...per.values()],good=r=>nwLvOk(id,r.lv)&&prev?Math.sign(r.lv-prev)===r.dir&&(r.pct===null||Math.abs(Math.abs(r.lv/prev-1)*100-r.pct)<.12):nwLvOk(id,r.lv)||r.pct!==null&&r.dp>0&&r.near&&r.pct<=3;
  let dir=Q.length>1&&Q[0].dir===Q[1].dir?Q[0].dir:Q.length?nwVote(Q):0;const same=Q.filter(r=>r.dir===dir),x=dir&&M.find(r=>r.dir===dir&&M[0].at-r.at<=12e5&&good(r));
  if(dir&&(x||same.length>1&&O.length||same.some(r=>r.ap&&r.near)&&O.length)){const q=x?{pct:x.pct!==null&&x.dp>0?x.pct:x.lv!==null&&prev?Math.round(Math.abs(x.lv/prev-1)*1e4)/100:null,dp:x.pct!==null&&x.dp>0?Math.min(x.dp,2):2,lv:nwLvOk(id,x.lv)?x.lv:null}:{pct:null,dp:2,lv:null};return mk(x?[x]:same,dir,q,{shut:false,ph:'mid',open})}
  return open?mk(ob,od,on,{shut:false,ph:'open',at:Math.min(...ob.map(r=>r.at)),open}):null}
/* 마지막으로 확인한 마감 값. 긴 연휴에 기사가 사라져도 잊지 않게 휴대폰에 적어 둬요(8일까지) */
const nwKept=(k,id,now)=>{if(!k||typeof k!=='object'||!/^\d{4}-\d\d-\d\d$/.test(k.d))return null;const t=now-Date.parse(k.d+'T00:00:00+09:00'),f=(v,a,b)=>v===null||Number.isFinite(v)&&v>=a&&v<=b;return t>=0&&t<=8*864e5&&(k.dir===1||k.dir===-1)&&f(k.pct,-30,30)&&(k.pct===null||k.pct===0||Math.sign(k.pct)===k.dir)&&f(k.lv,100,1e6)&&Number.isFinite(k.at)&&k.at<=now+6e5?{id,d:k.d,dir:k.dir,pct:k.pct,lv:k.lv,dp:k.dp===0||k.dp===1?k.dp:2,rough:k.dp===0||k.dp===1,shut:true,at:k.at,n:1,s:'',u:'',kept:true}:null};
const nwPick=(a,k)=>!k?a:!a||a.d<k.d||a.d===k.d&&!a.shut?k:a.d===k.d&&a.dir===k.dir?{...a,...(a.pct===null||k.pct!==null&&k.dp>a.dp&&Math.abs(k.pct-a.pct)<1?{pct:k.pct,dp:k.dp,rough:k.rough}:{}),lv:a.lv===null?k.lv:a.lv}:a;
/* 뉴욕증시 전체 방향 (지수 이름이 없는 제목까지) */
function nwUs(L,now){const R=L.map(x=>{const d=nwSesU(x.at),t=nwClean(x.t);if(!d||!/뉴욕\s?증시|뉴욕\s?3대|美\s?증시|미국\s?증시|미\s?증시/.test(t)||NW_NO.test(t.replace(/\d+년\s?만/g,'')))return null;const p=t.replace(/뉴욕\s?증시|\[[^\]]*\]/g,' '),u=new RegExp(NW_UP).test(p),n=new RegExp(NW_DN).test(p);return u===n?null:{d,dir:u?1:-1,at:x.at,s:x.s}}).filter(Boolean);if(!R.length)return null;const d=R.map(r=>r.d).sort().pop(),A=R.filter(r=>r.d===d),U=new Set(A.filter(r=>r.dir>0).map(r=>r.s)).size,D=new Set(A.filter(r=>r.dir<0).map(r=>r.s)).size;if(now-Date.parse(d+'T00:00:00+09:00')>5.5*864e5||U===D||Math.min(U,D)/Math.max(U,D)>.4)return null;return {d,dir:U>D?1:-1,at:Math.max(...A.map(r=>r.at)),shut:A.some(r=>{const h=nwHr(r.at);return h>=4.8&&h<20}),n:Math.max(U,D)}}
/* 환율이 어느 날 것인지: 서울 외환시장은 다음 날 새벽 2시까지 열려서, 아침 9시 전 기사는 전날 이야기예요. 쉬는 날 기사는 마지막 거래일로 */
const nwSesF=at=>{let d=nwDay(at-(nwHr(at)<9?864e5:0));for(let i=0;i<9&&(nwWd(d)===0||nwWd(d)===6||NWHOL.kr[d]);i++)d=nwDay(Date.parse(d+'T00:00:00+09:00')-864e5);return d};
function nwFx(L,now){const R=[];for(const x of L){const t=nwClean(x.t);if(!/환율|원.달러/.test(t)||/전망|목표|내년|평균|엔|유로|위안|이번\s?주|주간|이달|야간/.test(t)||now-x.at>30*NWH)continue;const m=/(1,?\d{3}(?:\.\d{1,2})?)\s?원(?!대|\s?선)/.exec(t);if(!m)continue;const v=+m[1].replace(',',''),u=/오른|상승|올라|↑|급등/.test(t),n=/내린|하락|내려|↓|급락/.test(t),c=/(\d{1,2}(?:\.\d{1,2})?)\s?원\s?(?:오른|내린|상승|하락|올라|내려|↑|↓|급등|급락)/.exec(t);const h=nwHr(x.at),e=/마감|종가|거래\s?마/.test(t);/* 아침 9시~오후 3시 반에 나온 "마감"은 어제 이야기예요 */if(e&&h>=9&&h<15.4)continue;R.push({v,dir:u===n?0:u?1:-1,c:c&&+c[1]<100?+c[1]:null,at:x.at,s:x.s,u:x.u,cl:e,op:/출발|개장/.test(t)})}if(!R.length)return null;const day=R.map(r=>nwSesF(r.at)).sort().pop(),Y=R.filter(r=>nwSesF(r.at)<day).map(r=>r.v),T0=R.filter(r=>nwSesF(r.at)===day),T1=T0.filter(r=>r.cl||!Y.includes(r.v)),T=T1.length?T1:T0,b=(T.some(r=>r.cl)?T.filter(r=>r.cl):T).sort((a,b)=>b.at-a.at)[0],f=b.dir&&b.c!==null?b:T.find(r=>r.v===b.v&&r.dir&&r.c!==null)||b;return {id:'usd',lv:b.v,dir:f.dir,won:f.c,at:b.at,d:day,shut:b.cl,s:b.s,u:b.u}}
/* 주제: [이름, 찾는 말, 쉬운 설명, 용어] */
const NWT=[
 ['chip','반도체','반도체|D램|HBM|파운드리|엔비디아|하이닉스|낸드|삼전닉스','한국 증시에서 가장 비중이 큰 업종이에요. 반도체 소식은 코스피 전체를 움직이기 쉬워요.'],
 ['rate','금리·연준','금리|연준|FOMC|기준금리|파월|국채|통화정책|긴축|금통위','금리가 오르면 돈을 빌리는 부담이 커져서 주가에 부담이 되기 쉬워요. 내리면 반대예요.','rate'],
 ['fx','환율','환율|원.달러|달러\\s?강세|달러\\s?약세|원화|외환','환율이 오르면 수출 기업에는 좋을 수 있지만, 외국인은 한국 주식을 팔기 쉬워요.','fx'],
 ['trade','관세·무역','관세|수출\\s?통제|수출\\s?규제|통제법|희토류|무역전쟁|무역\\s?협상|통상','나라 사이에 물건을 사고파는 규칙이 바뀌면, 수출이 많은 한국 기업이 바로 영향을 받아요.'],
 ['flow','외국인·기관','외국인|외인|기관\\s?\\S*\\s?(?:매수|순매수|매도|사자|팔자)|기관\\s?\\d|순매수|순매도|연기금|국민연금|대응기금|미래기금|개미','누가 사고팔았는지예요. 큰손인 외국인과 기관이 함께 사면 지수가 오르기 쉬워요.','foreign'],
 ['earn','실적','실적|영업이익|영업익|매출|어닝|순이익|흑자|적자','회사가 번 돈이에요. 예상보다 좋으면 오르고, 모자라면 내리는 일이 많아요.'],
 ['price','물가','물가|인플레|CPI|PCE|PPI','물가가 많이 오르면 금리를 올리거나 늦게 내려요. 그래서 주가에는 부담이에요.'],
 ['oil','유가','유가|원유|WTI|브렌트|OPEC|산유국','기름값이 오르면 항공·운송은 부담이고, 정유 회사에는 좋을 수 있어요.','oil'],
 ['credit','신용등급·성장률','신용등급|성장률|GDP|피치|무디스|경기\\s?침체|경기\\s?둔화','나라 살림이 튼튼한지 보는 점수예요. 좋으면 외국인이 안심하고 투자하기 쉬워요.'],
 ['bat','2차전지·전기차','2차전지|이차전지|배터리|전기차|양극재|테슬라|삼성SDI|엔솔','성장 기대가 큰 만큼 소식 하나에 크게 움직이는 업종이에요.'],
 ['war','전쟁·국제 정세','전쟁|휴전|공습|중동|이란|이스라엘|우크라|미사일|지정학','불안하면 주식보다 달러나 금으로 돈이 몰리기 쉬워요.'],
 ['ship','조선·방산','조선주|조선업|방산|수주|한화오션|HD현대','큰 주문을 받으면 몇 년치 일감이 생겨서 주가가 움직여요.'],
 ['bio','바이오','바이오|제약|신약|임상|FDA','신약 시험 결과에 따라 하루에도 크게 오르내려요.'],
 ['coin','코인','비트코인|이더리움|가상자산|코인|암호화폐','주식과 다른 시장이지만, 분위기가 같이 움직일 때가 있어요.'],
 ['bank','은행·금융','은행|금융지주|증권사|보험사|금융위|금감원','금리와 정부 정책에 영향을 많이 받는 업종이에요.'],
 ['estate','부동산','부동산|집값|아파트|주택|전세|PF','가계 빚과 은행, 건설 회사에 두루 영향을 줘요.'],
 ['ai','AI·빅테크','AI|인공지능|빅테크|오픈AI|구글|애플|마이크로소프트|메타|브로드컴|데이터센터','미국 큰 기술주가 움직이면 다음 날 한국 관련주도 따라 움직이기 쉬워요.']];
const NWTR=NWT.map(x=>[x[0],new RegExp(x[2])]);
const NW_REL=/증시|코스피|코스닥|주가|주식|증권|금리|환율|달러|원화|국채|채권|물가|수출|무역|관세|반도체|신용등급|성장률|GDP|유가|연준|한은|한국은행|실적|영업이익|배당|외국인|순매수|순매도|투자|펀드|기금|공매도|나스닥|뉴욕|엔비디아|삼성전자|하이닉스|테슬라|배터리|상폐|상장|인수|합병|규제|경기|경제/,NW_JUNK=/^\s*\[?(?:인사|부고|포토|게시판|알림|동정|신간|오늘의|사설|칼럼|기고|인터뷰|표\]|그래픽)|기부|봉사|캠프|업무협약|MOU|공모전|채용|송년|수상|이벤트|출시|특판|경품|수익률\s?1위|날씨|운세/;
const nwRel=t=>!NW_JUNK.test(t)&&NW_REL.test(t);
const nwNorm=t=>nwClean(t).replace(/韓/g,'한국').replace(/美/g,'미국').replace(/中/g,'중국').replace(/日/g,'일본').replace(/[^가-힣A-Za-z0-9%.]/g,'').toLowerCase(),nwBig=t=>{const n=nwNorm(t),s=new Set();for(let i=0;i<n.length-1;i++)s.add(n.slice(i,i+2));return s};
const nwDice=(a,b)=>{let c=0;for(const x of a)if(b.has(x))c++;return 2*c/((a.size+b.size)||1)};
/* 같은 이야기끼리 묶기 */
function nwStories(L,now){const G=[];for(const x of L.filter(x=>now-x.at<20*NWH&&nwRel(x.t)).sort((a,b)=>b.at-a.at).slice(0,500)){const g=nwBig(x.t);let best=null,bs=.44;for(const c of G)for(const k of c.b){const v=nwDice(g,k);if(v>bs){bs=v;best=c}}if(best){best.i.push(x);if(best.b.length<4)best.b.push(g)}else G.push({b:[g],i:[x]})}
  return G.map(c=>{const o=[...new Set(c.i.map(x=>x.s))],at=Math.max(...c.i.map(x=>x.at)),h=c.i.slice().sort((a,b)=>Math.abs(nwClean(a.t).length-34)-Math.abs(nwClean(b.t).length-34))[0];return {t:nwClean(h.t).replace(/^\[[^\]]{1,14}\]\s*/,''),u:h.u,s:h.s,at,n:c.i.length,o:o.length,w:o.length*2.2+Math.min(c.i.length,6)*.7+(NWTR.some(r=>r[1].test(h.t))?1:0)-(now-at)/NWH*.12}}).filter(x=>!/^(?:\[[^\]]*\]\s*)?.{0,24}(?:코스피|코스닥|뉴욕\s?증시|환율|나스닥)/.test(x.t)).sort((a,b)=>b.w-a.w)}
/* 지수 기사에 많이 나온 말 */
const NWR=[['반도체 규제','(?:반도체|수출)\\S{0,4}\\s?\\S{0,6}(?:규제|통제)|통제법'],['엔비디아','엔비디아'],['기관 매수','기관\\S{0,6}\\s?\\S{0,8}(?:매수|사자|순매수)|기관·외인|외인·기관'],['기관 매도','기관\\S{0,6}\\s?\\S{0,6}(?:매도|팔자)'],['외국인 매수','외(?:국)?인\\S{0,6}\\s?\\S{0,10}(?:매수|사자|순매수)'],['외국인 매도','외(?:국)?인\\S{0,6}\\s?\\S{0,10}(?:매도|팔자|순매도)'],['연기금·대응기금','연기금|대응기금|미래기금'],['금리','금리|국채|FOMC|연준'],['물가','물가|CPI|PCE|인플레'],['환율','환율|원화'],['유가','유가'],['실적','실적|어닝'],['관세','관세'],['중국','中|중국|차이나'],['전쟁·정세','전쟁|중동|이란|지정학|휴전'],['AI','AI|인공지능'],['반도체','반도체|삼성전자|하이닉스'],['차익 실현','차익'],['저가 매수','저가\\s?매수|반발\\s?매수'],['산타 랠리','산타'],['배당락','배당락'],['경기 걱정','침체|둔화'],['고용','고용|실업']].map(x=>[x[0],new RegExp(x[1])]);
function nwWhy(L,re,ses,d){const I=L.filter(x=>ses(x.at)===d&&re.test(x.t)&&!NW_JUNK.test(x.t)),r=NWR.map(([k,q])=>{const h=I.filter(x=>q.test(x.t));return [k,new Set(h.map(x=>x.s)).size,h.length]}).filter(x=>x[2]>=2);return r.filter(x=>!(x[0]==='반도체'&&r.some(y=>y[0]==='반도체 규제'&&y[2]>=x[2]*.7))).sort((a,b)=>b[1]-a[1]||b[2]-a[2]).filter((x,i,a)=>x[2]>=a[0][2]*.25).slice(0,3).map(x=>({k:x[0],n:x[2]}))}
const nwCsv=x=>String(x||'').split(/\r?\n/).slice(1).map(l=>l.split(',')).filter(r=>/^\d{4}-\d\d-\d\d$/.test(r[0])&&Number.isFinite(parseFloat(r[1]))).map(r=>[r[0],parseFloat(r[1])]);
/* 공식 통계(FRED)가 있으면 미국 지수는 그 값으로 */
const nwOff=(id,rows,now)=>{const r=(rows||[]).slice(-9);if(r.length<2)return null;const [d,v]=r[r.length-1],p=r[r.length-2][1];if(now-Date.parse(d+'T00:00:00Z')>5.5*864e5)return null;const c=(v/p-1)*100;return {id,d,dir:c>0?1:c<0?-1:0,pct:Math.round(c*100)/100,lv:v,shut:true,at:Date.parse(d+'T21:00:00Z'),n:1,s:'FRED',u:'https://fred.stlouisfed.org/series/'+(id==='spx'?'SP500':'NASDAQCOM'),off:true}};
function nwBuild(L,ex,now){const seen=new Set();L=L.filter(x=>x.at<=now+6e5).filter(x=>{const k=x.s+nwNorm(x.t);if(seen.has(k))return false;seen.add(k);return true});const M={},ix=id=>{const k=nwKept(ex&&ex.last&&ex.last[id],id,now);return nwPick(nwIndex(L,id,now,k),k)};for(const id of ['kospi','kosdaq'])M[id]=ix(id);
  for(const id of ['ndx','spx']){const a=ix(id),o=nwOff(id,ex&&ex[id],now);M[id]=o&&(!a||a.d<=o.d)?o:a}
  const us=nwUs(L,now),lastU=['ndx','spx'].map(k=>M[k]&&M[k].d).filter(Boolean).sort().pop();M.usd=nwFx(L,now);if(!M.usd&&ex&&ex.fx>500&&ex.fx<3000)M.usd={id:'usd',lv:Math.round(ex.fx*10)/10,dir:0,won:null,at:ex.fxAt||now,d:nwDay(ex.fxAt||now),shut:false,s:'ExchangeRate-API',u:'https://www.exchangerate-api.com',off:true};
  const R=L.filter(x=>now-x.at<20*NWH&&nwRel(x.t)),T=NWTR.map(([k,q])=>{const h=R.filter(x=>q.test(x.t));return {k,n:h.length,o:new Set(h.map(x=>x.s)).size}}).filter(x=>x.n>=2).sort((a,b)=>b.n-a.n).slice(0,6),kd=(M.kospi||M.kosdaq||{}).d,ud=us&&(!lastU||us.d>=lastU)?us.d:lastU;
  return {v:1,at:now,n:R.length,out:[...new Set(L.map(x=>x.s))].length,m:M,us:us&&us.d===ud?us:null,why:{kr:kd?nwWhy(L,/코스피|코스닥/,nwSesK,kd):[],us:ud?nwWhy(L,/뉴욕|나스닥|다우|S&P|美\s?증시|미국\s?증시/,nwSesU,ud):[]},top:T,st:nwStories(L,now).slice(0,8).map(({w,...x})=>x)}}
/* NEWS-ENGINE-END */
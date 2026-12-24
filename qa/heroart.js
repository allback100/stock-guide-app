// 홈 맨 위와 큰 그림 위의 글자가 잘 읽히는지, 그림 위 이름표가 나침반과 캔들을 가리지 않는지 확인해요 (약 40초)
// 글자를 숨긴 화면을 찍어서, 글자가 놓이는 자리의 실제 색과 글자색의 대비를 재요.
// 작은 글자 4.5 이상, 큰 제목과 아이콘 3 이상. 별이나 점선 같은 아주 작은 점은 빼려고 하위 3%는 버려요.
const {chromium}=require('playwright');const {URL}=require('./_seed.js');
const PALS=['honey','sky','grape','latte','ink'];
const VP=[[320,640,3],[320,640,1],[360,740,2],[390,844,1],[412,892,0],[412,892,3],[740,360,1],[820,1100,1],[820,1100,3],[1180,800,1]];
const FSN=['작게','보통','크게','아주 크게'];
(async()=>{const b=await chromium.launch();const jobs=[];for(const pal of PALS)for(const th of ['light','dark'])for(const v of VP)jobs.push([pal,th,v]);
 let n=0,bad=[],low={};
 async function one([pal,th,[w,h,f]]){const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1});const p=await c.newPage();
  await p.addInitScript(s=>localStorage.setItem('jusik-gilljabi-v1',JSON.stringify(s)),{sim:false,onb:true,pal,theme:th,font:f});await p.goto(URL);await p.waitForTimeout(120);
  const items=await p.evaluate(()=>{const H=document.querySelector('.hero'),out=[];
   const add=(el,k,min,box)=>{const r=box||(()=>{const g=document.createRange();g.selectNodeContents(el);return g.getBoundingClientRect()})();if(r.width<2)return;out.push({k,min,col:getComputedStyle(el).color,x:r.x,y:r.y+scrollY,w:r.width,h:r.height})};
   add(H.querySelector('.brandmark'),'앱 이름',4.5);add(H.querySelector('h1'),'제목',3);add(H.querySelector('.date'),'날짜',4.5);
   H.querySelectorAll('.mstat .mrow').forEach((e,i)=>add(e,'장 시간 '+(i+1),4.5));
   H.querySelectorAll('.icon-btn svg').forEach((e,i)=>add(e,'아이콘 '+(i+1),3,e.getBoundingClientRect()));
   add(H.querySelector('.nwpic h2'),'그림 위 이름표',4.5);
   const a=H.querySelector('.nwpic .nwt').getBoundingClientRect(),r0=H.querySelector('.nwpic .art').getBoundingClientRect(),k=Math.max(r0.width/1140,r0.height/440),R=(x0,y0,x1,y1)=>({left:r0.left+r0.width/2+(x0-570)*k,right:r0.left+r0.width/2+(x1-570)*k,top:r0.top+r0.height/2+(y0-220)*k,bottom:r0.top+r0.height/2+(y1-220)*k}),e=[R(603,137,801,382),R(760,62,977,290)];/* 나침반과 캔들이 있는 자리 */
   out.push({k:'얼굴',flag:e.some(r=>r.left<a.right&&r.right>a.left&&r.top<a.bottom&&r.bottom>a.top)?'이름표가 그림을 가려요':''});return out});
  await p.addStyleTag({content:'.hero .brandmark,.hero .brandmark *,.hero h1,.hero .date,.hero .mstat,.hero .mstat *,.nwpic h2{color:transparent!important;text-shadow:none!important}.hero .icon-btn svg,.hero .mdot,.hero .bdg{visibility:hidden!important}*{transition:none!important;animation:none!important}'});
  const png=(await p.screenshot({fullPage:false})).toString('base64');
  const res=await p.evaluate(async([png,items])=>{const im=new Image();im.src='data:image/png;base64,'+png;await im.decode();const cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);
   const L=(r,g,b)=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
   const tmp=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
   const rgba=s=>{tmp.clearRect(0,0,1,1);tmp.fillStyle=s;tmp.fillRect(0,0,1,1);const d=tmp.getImageData(0,0,1,1).data;return [d[0],d[1],d[2],d[3]/255]};
   return items.filter(i=>i.col).map(i=>{const x=Math.max(0,Math.floor(i.x)),y=Math.max(0,Math.floor(i.y)),w=Math.min(im.width-x,Math.ceil(i.w)),h=Math.min(im.height-y,Math.ceil(i.h));if(w<1||h<1)return {k:i.k,min:i.min,c:null};
    const d=g.getImageData(x,y,w,h).data,[r,gg,bb,a]=rgba(i.col),cs=[];for(let q=0;q<d.length;q+=4){const R=r*a+d[q]*(1-a),G=gg*a+d[q+1]*(1-a),B=bb*a+d[q+2]*(1-a),l1=L(R,G,B),l2=L(d[q],d[q+1],d[q+2]);cs.push((Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05))}
    cs.sort((m,n)=>m-n);return {k:i.k,min:i.min,c:+cs[Math.floor(cs.length*.03)].toFixed(2)}})},[png,items]);
  const tag=`${pal}·${th==='dark'?'어둡게':'밝게'}·${w}px·${FSN[f]}`;
  for(const r of res){if(r.c==null){bad.push(tag+' '+r.k+' 화면에 없어요');continue}n++;const k=r.k.replace(/ \d$/,'');if(!low[k]||r.c<low[k][0])low[k]=[r.c,tag];if(r.c<r.min)bad.push(`${tag} ${r.k} 대비 ${r.c} (기준 ${r.min})`)}
  const fl=items.find(i=>i.k==='얼굴');n++;if(fl.flag)bad.push(tag+' '+fl.flag);
  await c.close()}
 let q=0;await Promise.all([0,1,2,3].map(async()=>{while(q<jobs.length)await one(jobs[q++])}));
 await b.close();for(const [k,v] of Object.entries(low))console.log('가장 낮은 값',k,v[0],v[1]);
 console.log(bad.length?'문제 '+bad.length+'\n'+bad.slice(0,60).join('\n'):'문제 0');console.log(`${jobs.length}개 화면, 확인 ${n}번`);process.exit(bad.length||!n?1:0)})();

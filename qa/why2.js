// 오늘 흐름 분석 · 화면 동작 검사: 24종목 카드=분석 창, 시각 옮기기, 차트 끌기, 다시 보기, 들어가는 길, 용어 갔다 오기, 실제 종목 직접 넣기
const {chromium}=require('playwright');const sd=require('./_seed.js');let bad=0,cnt=0;const ok=(c,m)=>{cnt++;if(!c)bad++;console.log(c?'OK ':'BAD',m)};
const KEY='jusik-gilljabi-v1',num=t=>parseFloat(String(t).replace(/−/g,'-').replace(/[^\d.\-]/g,''));
(async()=>{const b=await chromium.launch();const errs=[];
 const mk=async(store={},now)=>{const ctx=await b.newContext({viewport:{width:390,height:844}});if(now)await ctx.addInitScript(n=>{window.__NOW=n},now);const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));p.on('dialog',d=>d.accept());p.setDefaultTimeout(5000);await p.goto(sd.URL);await p.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[KEY,{sim:false,onb:true,...store}]);await p.reload();await p.waitForTimeout(120);
  p.act=(a,o={})=>p.evaluate(([a,o])=>{const b=document.createElement('button');b.dataset.act=a;Object.assign(b.dataset,o);document.body.append(b);b.click();b.remove()},[a,o]);p.t=async s=>(await p.textContent(s)).replace(/\s+/g,' ').trim();p.st=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY);return p};
 const port=[{id:'a',c:'000010',q:10,p:74000,fx:null},{id:'c',c:'NWTK',q:3,p:390,fx:1320}];
 const parts={
 async sheet(){
  let p=await mk({port});
  // 1) 24종목: 종목 화면 카드와 분석 창이 같은 말을 하는지
  const codes=await p.evaluate(()=>{const o=[];document.querySelector('.tabs [data-tab=find]').click();return o});await p.click('[data-act=results]').catch(()=>{});
  const C=['000010','000020','000030','000040','000050','000060','000070','000080','000090','000100','000110','000120','000130','000140','NWTK','BPKS','HBNK','MPLC','RDSE','CDRH','LMNM','ATLR','ORBC','PNCU'],r={n:0,bad:[]};
  for(const c of C){await p.act('stock',{c});const has=await p.$('.wycard');if(!has){r.bad.push(c+' 카드 없음');continue}const a=[await p.t('.wycard b'),await p.t('.wycard .sigt .small:last-child'),num(await p.t('main .row.between .num, main .big, main .pr').catch(()=>'')||0)];const ch=await p.evaluate(()=>{const m=document.querySelector('main').textContent.match(/([▲▼]) ?([\d.]+)%/);return m?(m[1]==='▼'?-1:1)*m[2]:null});
   await p.click('.wycard');const h=await p.t('.wyhd'),l=await p.t('.wyt p >> nth=0'),v=num(await p.t('.wyt .num >> nth=0'));r.n++;if(a[0]!==h||!l.startsWith(a[1])||Math.abs(v-ch)>.011)r.bad.push([c,a[0],h,a[1],l,v,ch].join('|'));await p.click('#sheet [data-act=close]')}
  ok(r.n===24&&!r.bad.length,`${r.n}종목: 카드 제목·이유·등락률이 분석 창과 같음 ${r.bad.slice(0,2).join(' / ')}`);
  // 2) 시각 옮기기
  await p.act('why',{c:'000130'});ok((await p.t('#wy-jt'))==='15:30 장 마감'&&await p.$eval('#sheet [data-act=wyj][data-v="390"]',e=>e.getAttribute('aria-pressed'))==='true','처음에는 장 마감 기준');
  await p.click('#sheet [data-act=wyj][data-d="5"]');ok((await p.t('#wy-jt')).startsWith('15:30'),'마감 뒤로는 안 넘어감');await p.click('#sheet [data-act=wyj][data-v="30"]');ok((await p.t('#wy-jt'))==='09:30'&&!(await p.t('#wy-body')).includes('전기차'),'09:30에는 10:20 뉴스가 안 보임');
  for(let i=0;i<7;i++)await p.click('#sheet [data-act=wyj][data-d="-5"]');ok((await p.t('#wy-jt'))==='09:05','장 시작 5분보다 앞으로는 안 감');
  await p.focus('#wy-j');await p.keyboard.press('ArrowRight');await p.waitForTimeout(40);ok((await p.t('#wy-jt'))==='09:10'&&(await p.getAttribute('#wy-j','aria-valuetext')).startsWith('09:10, '),'키보드로 5분씩, 읽어 주는 말도 바뀜');
  await p.click('#sheet .chip[data-act=wyj] >> nth=1');const t1=await p.t('#wy-tl');ok((await p.t('#wy-jt'))==='10:30'&&/전기차 판매 둔화.*가장 큰 이유/.test(t1),'"10:20 뉴스 직후" 버튼 → '+t1.slice(0,90));
  await p.click('#wy-body .wyr summary >> nth=0');await p.click('.wyhow summary');await p.click('#sheet [data-act=wyj][data-d="5"]');ok(await p.$eval('#wy-body .wyr',e=>e.open)&&await p.$eval('.wyhow',e=>e.open),'시각을 옮겨도 펼친 곳은 그대로');ok((await p.$$('.wyfut')).length===1,'고른 시각 뒤는 흐리게 가림');
  // 3) 차트 끌기
  const box=await (await p.$('.wych')).boundingBox();await p.mouse.move(box.x+box.width*.2,box.y+90);await p.mouse.down();await p.mouse.move(box.x+box.width*.5,box.y+90,{steps:6});await p.waitForTimeout(60);const tip=await p.t('.wych .tip');await p.mouse.up();const jt=await p.t('#wy-jt');ok(jt==='12:15'&&/12:1[45]/.test(tip)&&tip.includes('코스피만큼이면'),`차트를 끌면 시각이 따라옴 ${jt} · ${tip}`);
  // 4) 다시 보기
  await p.click('#wy-pl');await p.waitForTimeout(700);const m1=await p.t('#wy-jt');ok((await p.t('#wy-pl'))==='멈추기'&&m1>'12:15','재생하면 시각이 앞으로 감 '+m1);await p.click('#wy-pl');const m2=await p.t('#wy-jt');await p.waitForTimeout(500);ok((await p.t('#wy-pl'))==='하루 다시 보기'&&(await p.t('#wy-jt'))===m2,'멈추면 그 자리에 섬 '+m2);
  await p.click('#wy-pl');await p.waitForTimeout(150);await p.click('#sheet [data-act=wyj][data-v="30"]');await p.waitForTimeout(400);ok((await p.t('#wy-jt'))==='09:30'&&(await p.t('#wy-pl'))==='하루 다시 보기','재생 중에 시각을 고르면 재생이 멈춤');
  await p.click('#wy-pl');await p.waitForTimeout(150);await p.click('#sheet [data-act=close]');await p.waitForTimeout(400);await p.act('why',{c:'000010'});await p.waitForTimeout(400);ok((await p.t('#wy-jt')).startsWith('15:30'),'재생 중에 닫고 다른 종목을 열어도 섞이지 않음');
  await p.click('#wy-pl');await p.waitForTimeout(250);await p.click('.wyhow summary');await p.click('.wyhow [data-act=term] >> nth=0');await p.waitForTimeout(400);ok((await p.t('#sheet-t'))==='횡보','용어 창 열림');await p.click('[data-act=shback]');ok((await p.t('#sheet-t'))==='한빛반도체 흐름 분석'&&await p.$eval('.wyhow',e=>e.open),'보던 창으로 돌아오고 펼친 곳도 그대로');const pl=await p.t('#wy-pl');await p.click('#sheet [data-act=wyj][data-v="390"]');ok(pl==='하루 다시 보기'&&(await p.t('#wy-pl'))==='하루 다시 보기','돌아왔을 때 재생 버튼도 멈춤 표시 '+pl);
  // 5) 내 주식
  ok((await p.t('.wymy')).includes('+18,000원'),'내 10주 오늘 손익 '+(await p.t('.wymy')));await p.act('why',{c:'NWTK'});const us=await p.t('.wymy'),px=await p.t('#wy-tl');ok(num(us.match(/([+−][\d,]+)원/)[1])>0&&/\$/.test(px)&&(await p.t('.wyj')).includes('한국 시간'),'미국 종목은 달러 가격·한국 시각·원화 손익 '+us);
  ok(await p.$$eval('#sheet .btn.pri, #sheet .act3 button',e=>e.map(x=>x.textContent.trim()).join())==='살까? 사기 전 점검,가격 알림,종목 화면','다음 행동 버튼 3개');await p.click('#sheet .act3 [data-act=gostock]');ok((await p.t('h1'))==='Northwind Tech'&&await p.$eval('#sheet',e=>e.hidden),'종목 화면으로');
 },
 async ways(){
  let p=await mk({port,watch:['000010','000060']});
  await p.click('.quick [data-act=whylist]');ok((await p.t('#sheet-t'))==='오늘 흐름 분석','홈 바로가기 → 목록');const L=await p.$$eval('#sheet .wlist',e=>e.map(x=>x.children.length));ok(L.join()==='2,3,5','시장 2 · 내 종목과 관심 3 · 그 밖에 5줄 '+L);
  const rows=await p.$$eval('#sheet .wrow[data-act=why]',e=>e.map(x=>x.dataset.c));ok(new Set(rows).size===rows.length,'같은 종목이 두 번 안 나옴');
  await p.click('#sheet .wrow[data-act=brief] >> nth=0');ok((await p.t('#sheet')).includes('마감 브리핑'),'시장 줄 → 브리핑');await p.click('#sheet [data-act=close]');
  await p.click('.quick [data-act=whylist]');await p.click('#sheet .wrow[data-act=why] >> nth=1');ok((await p.$$('#sheet .back')).length===1,'목록에서 열면 "목록" 버튼');await p.click('#sheet .back');ok((await p.t('#sheet-t'))==='오늘 흐름 분석','다시 목록으로');await p.click('#sheet [data-act=close]');
  await p.click('.tabs [data-tab=more]');ok((await p.t('main')).includes('흐름 분석'),'전체 메뉴에 있음');await p.click('main [data-act=whylist]');await p.click('#sheet [data-act=whyman]');ok((await p.t('#sheet-t'))==='실제 종목 분석','목록 → 실제 종목');await p.click('#sheet [data-act=close]');
  await p.act('stock',{c:'000010'});await p.click('[data-act=stab][data-v=chart]');await p.click('[data-act=sper][data-p="1D"]');await p.click('[data-act=stab][data-v=sum]');await p.click('main [data-act=why] >> nth=0');ok((await p.t('#sheet-t')).includes('흐름 분석'),'종목 화면 카드');await p.click('#sheet [data-act=close]');
  // 급등락 소식 창 · 당일 차트 → 분석
  await p.act('iss',{id:'m-000130'});await p.click('#sheet [data-act=why]');ok((await p.t('#sheet-t'))==='한솔배터리 흐름 분석','급등락 소식 창 → 분석');await p.click('#sheet [data-act=close]');
  await p.act('dchart',{c:'000080'});await p.click('[data-act=dper][data-p="1D"]');await p.click('#sheet [data-act=why]');ok((await p.t('#sheet-t'))==='바다조선 흐름 분석','당일 차트 → 분석');await p.click('#sheet [data-act=close]');
  // 할 일 → 분석
  p=await mk({port:[{id:'z',c:'000130',q:5,p:170000,fx:null}]});ok((await p.t('.todo')).includes('한솔배터리 ▼ 3.40% 크게 움직였어요'),'보유 종목이 3% 넘게 움직이면 할 일에 나옴');await p.click('[data-act=hseg][data-v=todo]');await p.click('.todo [data-act=why]');ok((await p.t('#sheet-t'))==='한솔배터리 흐름 분석'&&(await p.t('.wymy')).includes('−27,000원'),'할 일 → 분석, 손익 '+(await p.t('.wymy')));
 },
 async man(){
  let p=await mk({},'2026-12-22T10:12:00+09:00');const go=()=>p.click('[data-act=wmgo]'),msg=()=>p.t('#wm-msg'),foc=()=>p.evaluate(()=>document.activeElement.id);
  await p.act('whyman');await go();ok((await msg()).includes('어제 종가')&&await foc()==='wm-p0','빈 칸이면 어제 종가부터 안내');await p.fill('#wm-p0','71200');ok(await p.inputValue('#wm-p0')==='71,200','쉼표 자동');await go();ok((await msg()).includes('지금 가격')&&await foc()==='wm-p','그다음 지금 가격');
  await p.fill('#wm-p','95000');await go();ok((await msg()).includes('±30%'),'한국 주식 30% 넘으면 안내');await p.fill('#wm-p','73100');ok((await p.t('#wm-r')).includes('▲ 2.67%'),'등락률 바로 계산');await p.fill('#wm-ix','84');await go();ok((await msg()).includes('시장 등락률이 너무'),'시장 등락률 확인');await p.fill('#wm-ix','');
  await p.click('#sheet details summary');await p.fill('#wm-h','73000');await p.click('#sheet details summary');await go();ok((await msg()).includes('고가는')&&await p.$eval('#sheet details',e=>e.open)&&await foc()==='wm-h','고가가 지금보다 낮으면 접힌 곳을 열고 안내');await p.fill('#wm-h','');await p.fill('#wm-l','73200');await go();ok((await msg()).includes('저가는'),'저가 확인');await p.fill('#wm-l','');
  await go();ok((await p.t('.wyt p'))==='가격만으로는 이유를 알 수 없어요. 시장 등락률과 소식을 넣으면 따져 볼 수 있어요.'&&(await p.$$('.wyt')).length===1,'가격 2개만 넣으면 모른다고 솔직하게');
  await p.click('#sheet .back');ok(await p.inputValue('#wm-p')==='73,100','숫자 고치기로 돌아와도 값이 그대로');await p.click('[data-act=wmset][data-k=ixs][data-v="-1"]');await p.fill('#wm-ix','0.5');await go();ok((await p.t('#wy-body')).includes('−0.50%')&&(await p.t('#wy-body')).includes('+3.17%'),'시장 −0.50% → 시장과 따로 +3.17%');
  await p.click('#sheet .back');await p.click('[data-act=wmset][data-k=nw][data-v="-1"]');ok(await p.isVisible('#wm-nt'),'소식을 고르면 제목·순서 칸이 나옴');await go();ok((await p.t('#wy-body')).includes('나쁜 소식')&&(await p.t('.wyt .tag'))==='이유 못 찾음','나쁜 소식인데 오름 → 이유로 안 봄');
  await p.click('#sheet .back');await p.click('[data-act=wmset][data-k=nw][data-v="1"]');await p.click('[data-act=wmset][data-k=nw][data-v="1"]');ok(await p.isHidden('#wm-nt'),'한 번 더 누르면 풀림');
  // 하루에 여러 번: 시간대별 기록
  await p.click('[data-act=wmclr]');ok(await p.inputValue('#wm-p0')===''&&await foc()==='wm-n','비우기');const at=t=>p.evaluate(t=>{window.__NOW=t},t),put=async(px,ix)=>{await p.fill('#wm-p',px);await p.fill('#wm-ix',ix);await go()};
  await p.fill('#wm-n','삼성전자');await p.fill('#wm-p0','71200');await put('71900','0.5');await at('2026-12-22T10:14:00+09:00');await p.click('#sheet .back');await put('72000','0.5');ok((await p.$$('#sheet .wytl li')).length===0&&(await p.st()).mwr[0].log.length===1,'5분 안에 다시 넣으면 고친 것으로 봄 (기록 1개)');
  await at('2026-12-22T11:05:00+09:00');await p.act('whyman');await p.click('[data-act=wmrec]');ok(await p.inputValue('#wm-p0')==='71,200'&&await foc()==='wm-p'&&(await p.t('#wm-r')).includes('10:14에는 72,000원'),'최근 종목을 누르면 어제 종가가 채워지고 지난 기록이 보임');await put('73100','0.6');
  ok((await p.t('.wyhd'))==='오름세가 이어지고 있어요'&&(await p.t('#wy-tl')).includes('10:14 뒤로'),'두 번째부터는 지금 흐름을 스스로 판단');const tl=await p.t('.wytl');ok(/10:14~11:05.*▲ 1.53%.*72,000원 → 73,100원.*\+0.10%/.test(tl),'시간대별 '+tl);
  await at('2026-12-22T13:00:00+09:00');await p.click('#sheet .back');await put('73200','0.7');ok((await p.t('.wyhd'))==='오른 뒤 횡보하고 있어요','한 칸(100원)만 움직이면 횡보');await at('2026-12-23T10:00:00+09:00');await p.act('whyman');await p.click('[data-act=wmrec]');ok(await p.inputValue('#wm-p0')===''&&await foc()==='wm-p0','다음 날에는 어제 기록을 쓰지 않음');
  await at('2026-12-22T13:05:00+09:00');await p.act('whylist');ok((await p.t('#sheet [data-act=wmrec]'))==='삼성전자 ▲ 2.81%','목록에 최근 실제 종목과 오늘 등락률');await p.click('#sheet [data-act=wmrec]');ok((await p.t('#sheet-t'))==='실제 종목 분석'&&await p.inputValue('#wm-p0')==='71,200','목록에서 바로 넣기 화면으로');await at('2026-12-23T10:00:00+09:00');
  // 미국: 자정을 넘겨도 같은 장
  await at('2026-12-22T23:50:00+09:00');await p.act('wmclr');await p.click('[data-act=wmset][data-k=m][data-v=us]');ok((await p.$$('[data-act=wmset][data-k=fl]')).length===0,'미국은 외국인·기관 칸이 없음');await p.fill('#wm-n','애플');await p.fill('#wm-p0','250.5');await put('251','0.1');await at('2026-12-23T01:20:00+09:00');await p.click('#sheet .back');await put('256.75','0.4');ok(/23:50~01:20.*▲ 2.29%/.test(await p.t('.wytl')),'밤 12시를 넘겨도 이어짐 '+(await p.t('.wytl')).slice(0,60));
  await p.click('#sheet .back');await p.fill('#wm-p','257');await p.fill('#wm-ix','0.7');await p.waitForTimeout(400);await p.reload();await p.waitForTimeout(150);await p.act('whyman');ok(await p.inputValue('#wm-p')==='257'&&await p.inputValue('#wm-ix')==='0.7'&&await p.inputValue('#wm-n')==='애플','적다가 앱이 닫혀도 숫자가 남아 있음');await p.evaluate(()=>{window.__NOW='2026-12-23T01:30:00+09:00'});await go();
  // 나쁜 입력
  await p.click('#sheet .back');await p.fill('#wm-n','<img src=x>&"');await p.click('[data-act=wmset][data-k=nw][data-v="1"]');await p.fill('#wm-nt','<b>굵게</b>"');const href=await p.$$eval('#sheet a',e=>e.map(x=>[x.href,x.target,x.rel]));ok(href.length===3&&href.every(x=>x[0].startsWith('https://search.naver.com/')&&!/[<>" ]/.test(x[0])&&x[1]==='_blank'&&x[2].includes('noopener')),'네이버 링크 3개, 글자가 안전하게 바뀜');await go();ok((await p.$$('#sheet img, #sheet .wyrt b b, .wyt b b')).length===0&&(await p.t('#sheet-t')).includes('<img'),'이름·소식의 태그는 글자로만');
  await p.act('whyman');await p.click('[data-act=wmrdel]');ok((await p.st()).mwr.length===0&&(await p.$$('[data-act=wmrec]')).length===0,'최근 기록 지우기');
  // 망가진 저장값
  for(const [n,s] of [['엉뚱한 종류',{mw:5,mwr:'x'}],['빈 값',{mw:null,mwr:null}],['깨진 항목',{mw:{n:3,m:'zz',p0:'<b>',p:{},nw:'9',ixs:7},mwr:[null,{n:''},{n:'가',m:'us',d:'x',p0:-1,log:[['99:99',1,0]]},{n:'나',m:'kospi',d:'2026-12-22',p0:100,log:[['10:00','5',null],['10:10',101,null],['10:20',102,99]]}]}]]){const q=await mk(s,'2026-12-22T11:00:00+09:00');await q.act('whyman');const c=await q.$$eval('[data-act=wmrec]',e=>e.map(x=>x.textContent).join());ok(await q.inputValue('#wm-p0')===''&&(n!=='깨진 항목'||c==='가,나 ▲ 1.00%'),`저장값이 ${n}이어도 열림 ${c}`);if(n==='깨진 항목'){await q.click('[data-act=wmrec] >> nth=1');ok((await q.t('#wm-r')).includes('10:10에는 101원'),'온전한 기록만 살림')}await q.context().close()}
  // 쉬는 날
  p=await mk({},'2026-12-25T11:00:00+09:00');await p.act('whyman');const lb=await p.$$eval('#sheet .wm2 label',e=>e.map(x=>x.textContent).join());ok(lb==='전날 종가,마지막 종가'&&(await p.t('#sheet')).includes('마감 전 30분은 어땠나요?'),'성탄절에는 마지막 장 기준으로 물음 '+lb);await p.fill('#wm-p0','100');await p.fill('#wm-p','90');await p.click('[data-act=wmgo]');ok((await p.t('.wyhd'))==='전날보다 내렸어요'&&(await p.t('.wyt')).startsWith('마지막 장'),'결과도 마지막 장 기준');
 }};
 const run=(process.env.PART||'sheet,ways,man').split(',');await Promise.all(run.map(k=>parts[k]()));
 ok(!errs.length,'오류 기록 없음 '+errs.slice(0,3).join(' | '));console.log(`합계 ${cnt}개 중 실패 ${bad}`);await b.close();process.exit(bad?1:0)})().catch(e=>{console.log('BAD 중단',e.message.slice(0,400));process.exit(1)});

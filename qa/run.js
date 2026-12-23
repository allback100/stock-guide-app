// 검사 묶음 실행기: node run.js feat screens dev perf   (필요한 묶음만 적어요, 안 적으면 feat)
// feat 기능·글자(약 5분) · screens 화면 조합·무작위·글꼴 배율(약 6분) · dev 기기 조합·모든 버튼(약 20분) · perf 속도(약 1분, 혼자 돌려요)
// 실패로 치는 것: 끝날 때 실패로 끝남, FAIL/BAD 줄이 있음, 문제 개수가 0이 아님, 결과가 비어 있음, 시간 넘김
const {spawn}=require('child_process'),fs=require('fs'),path=require('path'),os=require('os');
const OUT=path.join(os.tmpdir(),'jusik-qa');fs.mkdirSync(OUT,{recursive:true});
const S=['home,find,addmenu,results,detail','detail1y,detailday,calgrid,calgridjan','mine,note,rule,more,cc1','cc2,cc3,sell,review,market','inst,alertsheet,words,cal,calsheet','briefsheet,alertnews,alertbrief,isssheet,settings','sigsheet,dchart,fxsheet,fxmulti,fxus','search,port,portform,calcmenu,icavg','ictax,mkthours,watchlist,watchedit','onb2,backup,compare,alertcond','casheet,watchpicker,whylist,why,whymid','whyus,whyform,whyres,termback','newshome,newsheet,newslong,newslongsheet'];
const C=['home,mine,note','rule,more,find','addc,results,stock','stockus,market,kospi','usd,cal,alert','alertcond,alertnews,alertbrief','words','whylist','why,whyform'];
const J={
 feat:['syntax','dchart','wrapchk','condalert','a11y','heroart','why','settings','fx','feat','feat2','feat3','brief','cal','calgrid','chart2','data','sigdata','contrast','app','clickrest','live','coach','flow','chartlabel','linebreak','spill','install','news','late','upgrade','dates'].map(x=>[x,x+'.js']).concat(['sheet','ways','man'].map(x=>['why2 '+x,'why2.js',{PART:x}]),[['dawn','navy'],['sand','ink'],['wood']].map(x=>['글자 대비 '+x.join('·'),'textcontrast.js',{PAL:x.join()}])),
 screens:[['무작위 사용','fuzz.js'],['무작위 사용 (뉴스 켬)','fuzz.js',{NEWS:'1',N:'400'}],['폰 글꼴 배율','fontscale.js'],...S.map((x,i)=>['화면 조합 '+(i+1),'matrix.js',{SCREENS:x}])],
 dev:[...C.map((x,i)=>['버튼 '+(i+1),'clickall.js',{W:'1',STATES:x}]),['버튼 (뉴스 켠 홈)','clickall.js',{NEWS:'1',W:'2',STATES:'home'}],...[0,1,2].flatMap(g=>S.map((x,i)=>['기기 '+(g+1)+'-'+(i+1),'devmatrix.js',{SCREENS:x},[String(g)]]))],
 perf:[['속도','perf.js']]};
const want=process.argv.slice(2).filter(x=>J[x]),list=(want.length?want:['feat']).flatMap(x=>J[x]).filter(x=>!process.env.ONLY||new RegExp(process.env.ONLY).test(x[0]));/* ONLY='버튼|무작위' 처럼 이름으로 골라 돌리기 */const W=want.length===1&&want[0]==='perf'?1:Math.max(1,Math.min(4,os.cpus().length));
const run=([n,f,env={},args=[]])=>new Promise(ok=>{const t=Date.now(),c=spawn('node',[path.join(__dirname,f),...args],{env:{...process.env,...env}});let o='';c.stdout.on('data',d=>o+=d);c.stderr.on('data',d=>o+=d);const k=setTimeout(()=>{o+='\nBAD 시간 넘김(15분)';c.kill()},9e5);
 c.on('close',code=>{clearTimeout(k);const lines=o.split('\n'),bad=lines.filter(l=>/^\s*(FAIL|BAD)\b/.test(l)||/problems [1-9]|문제 [1-9]|오류 [1-9]|\b[1-9]\d* (FAIL|BAD)\b|ERRORS: \[|errors \[/.test(l));if(!o.trim())bad.push('결과가 비어 있어요');if(code!==0&&!bad.length)bad.push('실패로 끝났어요 (코드 '+code+')');
  fs.writeFileSync(path.join(OUT,n.replace(/ /g,'_')+'.txt'),o);const s=Math.round((Date.now()-t)/1000);console.log((bad.length?'실패':'통과')+'  '+n+'  '+s+'초'+(bad.length?'\n'+bad.slice(0,12).map(x=>'      '+x.trim().slice(0,220)).join('\n'):''));ok({n,bad,s})})});
(async()=>{const t=Date.now(),R=[];let q=0;await Promise.all(Array.from({length:W},async()=>{while(q<list.length)R.push(await run(list[q++]))}));
 const f=R.filter(r=>r.bad.length);console.log(`\n${R.length}개 중 통과 ${R.length-f.length} · 실패 ${f.length} · ${Math.round((Date.now()-t)/1000)}초`);if(f.length)console.log('실패: '+f.map(r=>r.n).join(', '));console.log('자세한 결과: '+OUT);process.exit(f.length||R.length!==list.length?1:0)})();

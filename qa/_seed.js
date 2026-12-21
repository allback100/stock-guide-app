// 전수 검사용 공통: 기록이 골고루 들어 있는 시작 상태
module.exports={URL:'file://'+require('path').resolve(__dirname,'../index.html'),
 STORE:{sim:false,onb:true,watch:['000010','BPKS','000030','NWTK','000060'],port:[{id:'a',c:'000010',q:10,p:74000,fx:null},{id:'b',c:'000020',q:20,p:47000,fx:null},{id:'c',c:'NWTK',q:3,p:390,fx:1320}],
  alerts:[{id:'x',t:'usd',dir:'up',v:1400,on:true},{id:'y',t:'s:000010',dir:'down',v:70000,on:true},{id:'z',t:'kospi',dir:'up',v:2600,on:false,fired:'12/18 10:00'}],
  calerts:[{id:'c1',name:'싸고 돈 잘 버는 회사',mkt:'all',conds:[['per',1],['roe',1],['pbr',1]],on:true,out:true,last:['000010','000020'],hist:[{at:'12/18 16:30',add:['000010'],out:['000130']}]}],
  rem:['us-cpi-2612'],recent:['NWTK','000080'],bkAt:'2026-12-20T00:00:00Z'},
 /* 화면 상태: 이 순서대로 눌러서 도착해요 */
 STATES:[['home',[]],['find',['.tabs [data-tab=find]']],['addc',['.tabs [data-tab=find]','[data-act=addc]']],['results',['.tabs [data-tab=find]','[data-act=results]']],
  ['stock',['.tabs [data-tab=find]','[data-act=results]','[data-act=partial]','.item[data-act=stock] >> nth=0']],['stockus',['.tabs [data-tab=find]','[data-act=mkt][data-m=us]','[data-act=results]','[data-act=partial]','.item[data-act=stock] >> nth=0']],
  ['market',['.tabs [data-tab=market]']],['kospi',['.tabs [data-tab=market]','.item[data-act=inst][data-id=kospi]']],['usd',['.tabs [data-tab=market]','.item[data-act=inst][data-id=usd]']],
  ['cal',['.tabs [data-tab=cal]']],['alert',['.tabs [data-tab=alert]']],['alertcond',['.tabs [data-tab=alert]','[data-act=aseg][data-s=cond]']],['alertnews',['.tabs [data-tab=alert]','[data-act=aseg][data-s=news]']],['alertbrief',['.tabs [data-tab=alert]','[data-act=aseg][data-s=brief]']],
  ['words',['.tabs [data-tab=words]']]],
 async open(b,steps,opt={}){const ctx=await b.newContext({viewport:opt.vp||{width:390,height:844},acceptDownloads:true});await ctx.addInitScript(([s,now])=>{if(now)window.__NOW=now;if(!sessionStorage.getItem('sd')){localStorage.setItem('jusik-gilljabi-v1',JSON.stringify(s));sessionStorage.setItem('sd','1')}},[opt.store||module.exports.STORE,opt.now||'2026-12-21T01:00:00Z']);
  const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.on('dialog',d=>d.accept().catch(()=>{}));await p.goto(module.exports.URL);await p.waitForTimeout(150);
  for(const s of steps){await p.click(s,{timeout:4000});await p.waitForTimeout(60)}return p}};

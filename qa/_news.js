// 뉴스 요약 검사용 가짜 기사. 실제 기사가 아니라 제목의 모양만 본떠 지어낸 거예요. NOW는 2026-12-23(수) 밤 9:40
const NOW=Date.parse('2026-12-23T21:40:00+09:00'),at=h=>new Date(NOW-h*36e5).toUTCString();
const A={ // 언론사: [제목, 몇 시간 전]
 '뉴시스':[['[속보]코스피, 50.10포인트(0.97%) 오른 5223.44 마감',6.1],['코스닥 0.50% 내린 740.53 마감',6],['원·달러 환율, 0.4원 내린 1338.9원 마감',6],['국가신용등급 유지…내년 성장률 3.7% 전망',1.2],['엔비디아 여파에 대만 증시 3.61%↓ 마감',1.3],['[인사]가나은행',1],['반도체 수출 통제에 업계 긴장',4],['금리 동결 뒤 채권시장 안정',5]],
 '연합뉴스':[['코스피 0.97% 상승 마감…기관 매수에 5,220선 회복',6],['기관 매수·대응기금에 코스피 0.97%↑(종합)',5.4],['뉴욕증시, 반도체 규제·엔비디아 강등에 하락…나스닥 1.1%↓(종합)',14.5],['국가신용등급 유지…전망은 안정적',1.1],['반도체 수출통제법에 세계 증시 출렁',3]],
 '인포맥스':[['코스피 0.97% 상승한 5,223.44 마감…코스닥은 약보합',6.1],['[뉴욕증시] 반도체 규제 속 엔비디아 급락에 나스닥 1.08% 하락',15.3],['국가신용등급 유지…성장률 3.7% 전망',1.3],['연준 금리 인하 속도 두고 의견 갈려',4]]};
const xml=(a)=>`<?xml version="1.0" encoding="UTF-8"?><rss><channel>${a.map(([t,h],i)=>`<item><title><![CDATA[${t}]]></title><link>https://news.example.com/a/${encodeURIComponent(t).length}-${i}</link><description>본문은 읽지 않아요</description><pubDate>${at(h)}</pubDate></item>`).join('')}</channel></rss>`;
const FX=JSON.stringify({result:'success',time_last_update_unix:Math.floor(NOW/1000)-9*3600,rates:{USD:1,KRW:1337.2}});
/* 화면 검사: 시각을 멈추고 뉴시스만 받는 상태. mode: ok | down | bad */
/* 화면은 앱과 같은 https 주소로 열어요. 파일(file://)로 열면 검사용 브라우저가 다시 켤 때 저장한 것을 가끔 잃어버려요(16번 중 1~3번, https는 72번 중 0번) */
const HOME='https://allback100.github.io/stock-guide-app/',PAGE=require('fs').readFileSync(require('path').resolve(__dirname,'../index.html'));
async function net(ctx,mode='ok',A2){await ctx.route(HOME+'**',r=>r.request().url().split(/[?#]/)[0]===HOME?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:PAGE}):r.abort());await ctx.addInitScript(n=>{window.__NOW=n;window.__NET=true},NOW);await ctx.route(/newsis\.com|open\.er-api\.com/,r=>{const u=r.request().url();if((ctx._m||mode)==='down')return r.abort();const h={'access-control-allow-origin':'*'};if((ctx._m||mode)==='bad')return r.fulfill({status:200,headers:h,body:'<html>점검 중</html>'});if(/er-api/.test(u))return r.fulfill({status:200,headers:h,contentType:'application/json',body:FX});const all=(A2||[...A['뉴시스'],...A['연합뉴스'].slice(2)]);return r.fulfill({status:200,headers:h,contentType:'text/xml',body:xml(/economy/.test(u)?all:[])})})}
/* 가장 긴 문장이 나오는 상황: 월요일 장중 기사만 있고 화요일 새벽 2시에 켰을 때 */
const LNOW=Date.parse('2026-12-29T02:00:00+09:00'),ago=d=>(NOW-Date.parse(d+'+09:00'))/36e5,LONG=[['코스피 장중 1.35% 하락한 5,173.69…외국인 매도','2026-12-28T14:00:00'],['코스닥 장중 1.35% 하락한 938.69','2026-12-28T14:01:00'],['뉴욕증시 하락 출발…나스닥 1.44%↓ S&P500 1.12%↓','2026-12-28T23:40:00'],['원·달러 환율, 12.4원 오른 1,438.9원 마감','2026-12-28T15:40:00']].map(a=>[a[0],ago(a[1])]);
async function netLong(ctx){await net(ctx,'ok',LONG);await ctx.addInitScript(t=>{window.__NOW=t},LNOW)}
/* 화면·기기 조합 검사에 넣는 화면: 진짜 뉴스가 떠 있는 홈, 긴 문장, 자세히 창 (맨 끝에 두어야 다른 화면에 영향이 없어요) */
const up=async(p,f)=>{await f(p.context());await p.goto(HOME);await p.waitForSelector('.hero [data-nw]',{timeout:8000})};
const SCREENS=[['newshome',async p=>{await up(p,net)}],['newsheet',async p=>{await up(p,net);await p.click('#nwcard [data-act=news]')}],['newslong',async p=>{await up(p,netLong)}],['newslongsheet',async p=>{await up(p,netLong);await p.click('#nwcard [data-act=news]')}]];
module.exports={NOW,A,xml,net,netLong,LONG,LNOW,FX,HOME,SCREENS};

// 실제 시세 받기 (GitHub Actions에서 하루 한 번 돌려요). 키는 환경변수로만 받아요.
//  DATA_GO_KR_KEY  공공데이터포털 (주식·지수 시세)
//  KOREAEXIM_KEY   한국수출입은행 (환율)
//  DART_KEY        OpenDART (공시)
//  ECOS_KEY        한국은행 ECOS (금리·물가)
// 한 곳이 실패해도 나머지는 계속하고, 실패한 곳은 이전에 받은 값을 그대로 둬요. 결과는 data/status.json에 적어요.
// 주소는 환경변수로 바꿀 수 있어요 (시험용 가짜 서버, 주소가 바뀌었을 때).
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const DIR = path.resolve(__dirname, '../data');
const CFG = JSON.parse(fs.readFileSync(path.join(DIR, 'config.json'), 'utf8'));
const U = {
  stock: process.env.URL_STOCK || 'https://apis.data.go.kr/1160100/service/GetStockSecuritiesInfoService/getStockPriceInfo',
  index: process.env.URL_INDEX || 'https://apis.data.go.kr/1160100/service/GetMarketIndexInfoService/getStockMarketIndex',
  fx: process.env.URL_FX || 'https://oapi.koreaexim.go.kr/site/program/financial/exchangeJSON',
  dart: process.env.URL_DART || 'https://opendart.fss.or.kr/api',
  ecos: process.env.URL_ECOS || 'https://ecos.bok.or.kr/api/KeyStatisticList'
};
const KEEP = 520; // 종목·지수 최대 보관 거래일
const num = v => { const n = Number(String(v ?? '').replace(/,/g, '')); return Number.isFinite(n) ? n : null; };
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
const iso = s => `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
const kstNow = () => new Date(Date.now() + 9 * 3600e3 + new Date().getTimezoneOffset() * 60e3);
const read = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); } catch (e) { return d; } };
const write = (f, o) => fs.writeFileSync(path.join(DIR, f), JSON.stringify(o));
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function get(url, tries = 3) {
  let err;
  for (let k = 0; k < tries; k++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'stock-guide-data' } });
      const t = await r.text();
      if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + t.slice(0, 120).replace(/\s+/g, ' '));
      return t;
    } catch (e) { err = e; await sleep(800 * (k + 1)); }
  }
  throw err;
}
// 키가 들어 있는 주소는 로그에 찍지 않아요
const safe = e => String(e && e.message || e).replace(/(serviceKey|authkey|crtfc_key)=[^&\s]+/gi, '$1=***').slice(0, 300);
const arr = x => x == null ? [] : Array.isArray(x) ? x : [x];
const status = {};

/* 공공데이터포털: 주식·지수 시세. 날짜 범위로 한 번에 받아요 */
async function pubRows(base, key, extra, from, to) {
  const q = new URLSearchParams({ serviceKey: key, resultType: 'json', numOfRows: '1000', pageNo: '1', beginBasDt: from, endBasDt: to, ...extra });
  // serviceKey는 이미 인코딩된 키(%2B 등)로 주는 경우도 있어서 한 번 풀어서 넣어요
  const url = base + '?' + q.toString().replace(/serviceKey=[^&]*/, 'serviceKey=' + encodeURIComponent(decodeURIComponent(key)));
  const j = JSON.parse(await get(url));
  const h = j.response && j.response.header;
  if (h && h.resultCode && h.resultCode !== '00') throw new Error('공공데이터포털 응답 ' + h.resultCode + ' ' + h.resultMsg);
  if (!j.response) throw new Error('응답 모양이 달라요: ' + JSON.stringify(j).slice(0, 120));
  return arr(j.response.body && j.response.body.items && j.response.body.items.item);
}
const mergeRows = (old, add) => { const m = new Map((old || []).map(r => [r[0], r])); add.forEach(r => m.set(r[0], r)); return [...m.values()].sort((a, b) => a[0] < b[0] ? -1 : 1).slice(-KEEP); };
const rowOf = r => r.basDt && num(r.clpr) != null ? [iso(r.basDt), num(r.mkp), num(r.hipr), num(r.lopr), num(r.clpr), num(r.trqu), num(r.trPrc)] : null;

async function stocks() {
  const key = process.env.DATA_GO_KR_KEY; if (!key) throw new Error('DATA_GO_KR_KEY 없음');
  const old = read('stocks.json', { items: {} }), items = old.items || {}, t = kstNow();
  const to = ymd(t), f = new Date(t); f.setDate(f.getDate() - 400);
  let ok = 0, fail = [];
  for (const [code, name] of CFG.stocks) {
    try {
      const have = items[code] && items[code].rows || [], last = have.length ? have[have.length - 1][0].replace(/-/g, '') : null;
      let from = ymd(f); if (last) { const d = new Date(+last.slice(0, 4), +last.slice(4, 6) - 1, +last.slice(6, 8)); d.setDate(d.getDate() - 3); from = ymd(d); }
      const rows = (await pubRows(U.stock, key, { likeSrtnCd: code }, from, to)).filter(r => r.srtnCd === code).map(rowOf).filter(Boolean);
      if (!rows.length && !have.length) throw new Error('받은 행이 0개');
      items[code] = { name, rows: mergeRows(have, rows), cap: items[code] && items[code].cap || null, sh: items[code] && items[code].sh || null };
      ok++; await sleep(150);
    } catch (e) { fail.push(code + ': ' + safe(e)); }
  }
  // 시가총액·상장주식수는 가장 최근 행에서 한 번 더 받아요
  try {
    const d = items[CFG.stocks[0][0]] && items[CFG.stocks[0][0]].rows; const day = d && d.length ? d[d.length - 1][0].replace(/-/g, '') : null;
    if (day) for (const [code] of CFG.stocks) {
      try {
        const r = (await pubRows(U.stock, key, { likeSrtnCd: code }, day, day)).find(x => x.srtnCd === code);
        if (r && items[code]) { items[code].cap = num(r.mrktTotAmt); items[code].sh = num(r.lstgStCnt); items[code].mkt = r.mrktCtg || null; }
      } catch (e) { /* 시가총액은 없어도 돼요 */ }
    }
  } catch (e) { }
  if (ok) write('stocks.json', { updated: new Date().toISOString(), items });
  status.stocks = { ok: ok === CFG.stocks.length, count: ok, total: CFG.stocks.length, errors: fail.slice(0, 5) };
  if (!ok) throw new Error(fail[0] || '모두 실패');
}

async function indexes() {
  const key = process.env.DATA_GO_KR_KEY; if (!key) throw new Error('DATA_GO_KR_KEY 없음');
  const old = read('indexes.json', { items: {} }), items = old.items || {}, t = kstNow(), f = new Date(t); f.setDate(f.getDate() - 400);
  let ok = 0, fail = [];
  for (const [id, name] of CFG.indexes) {
    try {
      const have = items[id] && items[id].rows || [];
      const rows = (await pubRows(U.index, key, { idxNm: name }, have.length ? ymd(new Date(Date.parse(have[have.length - 1][0]) - 3 * 864e5)) : ymd(f), ymd(t))).filter(r => r.idxNm === name).map(rowOf).filter(Boolean);
      if (!rows.length && !have.length) throw new Error('받은 행이 0개');
      items[id] = { name, rows: mergeRows(have, rows) }; ok++; await sleep(150);
    } catch (e) { fail.push(id + ': ' + safe(e)); }
  }
  if (ok) write('indexes.json', { updated: new Date().toISOString(), items });
  status.indexes = { ok: ok === CFG.indexes.length, count: ok, total: CFG.indexes.length, errors: fail.slice(0, 5) };
  if (!ok) throw new Error(fail[0] || '모두 실패');
}

/* 한국수출입은행: 하루에 한 번만 조회돼서 날짜마다 따로 받아요. 평일 11시 전·휴일에는 빈 목록이 와요 */
async function fx() {
  const key = process.env.KOREAEXIM_KEY; if (!key) throw new Error('KOREAEXIM_KEY 없음');
  const old = read('fx.json', { days: {} }), days = old.days || {}, t = kstNow();
  const have = Object.keys(days).sort(), last = have.length ? have[have.length - 1] : null;
  const start = new Date(t); start.setDate(start.getDate() - (last ? Math.min(40, Math.ceil((t - Date.parse(last)) / 864e5)) : CFG.fxBackfillDays));
  let calls = 0, got = 0, fail = [];
  for (const d = new Date(start); d <= t && calls < CFG.fxMaxCallsPerRun; d.setDate(d.getDate() + 1)) {
    const w = d.getDay(); if (!w || w === 6) continue;
    const s = ymd(d), k = iso(s); if (days[k]) continue;
    calls++;
    try {
      const j = JSON.parse(await get(`${U.fx}?authkey=${encodeURIComponent(key)}&searchdate=${s}&data=AP01`, 2));
      if (!Array.isArray(j)) throw new Error('응답 모양이 달라요');
      if (j.length && j[0].result && j[0].result !== 1) { if (j[0].result === 3) throw new Error('인증키 오류'); if (j[0].result === 4) throw new Error('호출 한도 초과'); }
      const one = {};
      j.forEach(r => { const hit = CFG.fx.find(([, u]) => u === r.cur_unit); const v = num(r.deal_bas_r); if (hit && v != null) one[hit[0]] = v; });
      if (Object.keys(one).length) { days[k] = one; got++; }
      await sleep(120);
    } catch (e) { fail.push(k + ': ' + safe(e)); if (/인증키|한도/.test(String(e.message))) break; }
  }
  const keys = Object.keys(days).sort().slice(-KEEP); const out = {}; keys.forEach(k => out[k] = days[k]);
  if (got || have.length) write('fx.json', { updated: new Date().toISOString(), days: out });
  status.fx = { ok: !fail.length, newDays: got, calls, errors: fail.slice(0, 3) };
  if (!got && !have.length) throw new Error(fail[0] || '받은 날이 없어요(휴일이거나 11시 전일 수 있어요)');
}

/* OpenDART: 종목코드 → 고유번호(corpCode.xml 압축 파일)로 바꾼 뒤 회사별 공시를 받아요 */
async function dart() {
  const key = process.env.DART_KEY; if (!key) throw new Error('DART_KEY 없음');
  let map = read('dart-corp.json', null);
  if (!map) {
    const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'dart-')), zip = path.join(tmp, 'c.zip');
    const r = await fetch(`${U.dart}/corpCode.xml?crtfc_key=${encodeURIComponent(key)}`); if (!r.ok) throw new Error('corpCode HTTP ' + r.status);
    fs.writeFileSync(zip, Buffer.from(await r.arrayBuffer()));
    const xml = execFileSync('unzip', ['-p', zip], { maxBuffer: 200 * 1024 * 1024 }).toString('utf8');
    if (!/<list>/.test(xml)) throw new Error('고유번호 파일이 이상해요: ' + xml.slice(0, 100));
    map = {}; const want = new Set(CFG.stocks.map(s => s[0]));
    for (const m of xml.matchAll(/<list>([\s\S]*?)<\/list>/g)) { const g = n => (m[1].match(new RegExp(`<${n}>\\s*([^<]*?)\\s*</${n}>`)) || [])[1] || ''; const sc = g('stock_code'); if (want.has(sc)) map[sc] = g('corp_code'); }
    write('dart-corp.json', map);
  }
  const t = kstNow(), f = new Date(t); f.setDate(f.getDate() - CFG.dartDays);
  const out = []; let fail = [];
  for (const [code, name] of CFG.stocks) {
    const cc = map[code]; if (!cc) { fail.push(code + ': 고유번호 없음'); continue; }
    try {
      const j = JSON.parse(await get(`${U.dart}/list.json?crtfc_key=${encodeURIComponent(key)}&corp_code=${cc}&bgn_de=${ymd(f)}&end_de=${ymd(t)}&page_count=30`));
      if (j.status === '013') continue; // 조회된 데이터 없음
      if (j.status !== '000') throw new Error('DART ' + j.status + ' ' + j.message);
      arr(j.list).forEach(x => out.push({ code, name, title: x.report_nm, date: iso(x.rcept_dt), no: x.rcept_no, by: x.flr_nm }));
      await sleep(120);
    } catch (e) { fail.push(code + ': ' + safe(e)); }
  }
  out.sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : (a.no < b.no ? 1 : -1));
  if (!fail.length || out.length) write('disclosures.json', { updated: new Date().toISOString(), items: out.slice(0, 300) });
  status.dart = { ok: !fail.length, count: out.length, errors: fail.slice(0, 5) };
  if (fail.length === CFG.stocks.length) throw new Error(fail[0]);
}

/* 한국은행 ECOS 100대 통계지표: 기준금리·국고채·물가 등 */
async function ecos() {
  const key = process.env.ECOS_KEY; if (!key) throw new Error('ECOS_KEY 없음');
  const j = JSON.parse(await get(`${U.ecos}/${encodeURIComponent(key)}/json/kr/1/100`));
  if (j.RESULT) throw new Error('ECOS ' + j.RESULT.CODE + ' ' + j.RESULT.MESSAGE);
  const rows = arr(j.KeyStatisticList && j.KeyStatisticList.row).map(r => ({ group: r.CLASS_NAME, name: r.KEYSTAT_NAME, value: num(r.DATA_VALUE), unit: r.UNIT_NAME, cycle: r.CYCLE }));
  if (!rows.length) throw new Error('받은 지표가 0개');
  write('keystats.json', { updated: new Date().toISOString(), items: rows });
  status.ecos = { ok: true, count: rows.length };
}

(async () => {
  const only = (process.env.ONLY || '').split(',').filter(Boolean);
  for (const [n, f] of [['stocks', stocks], ['indexes', indexes], ['fx', fx], ['dart', dart], ['ecos', ecos]]) {
    if (only.length && !only.includes(n)) continue;
    try { await f(); console.log(status[n] && status[n].ok === false ? 'WARN' : 'OK  ', n, JSON.stringify(status[n])); }
    catch (e) { status[n] = Object.assign({ ok: false }, status[n], { error: safe(e) }); console.log('FAIL', n, safe(e)); }
  }
  const old = read('status.json', {});
  write('status.json', Object.assign(old, Object.fromEntries(Object.entries(status).map(([k, v]) => [k, Object.assign({ at: new Date().toISOString() }, v)]))));
  const bad = Object.entries(status).filter(([, v]) => !v.ok);
  console.log(bad.length ? `실패 ${bad.length}곳: ${bad.map(b => b[0]).join(', ')}` : '모두 성공');
  process.exit(0); // 일부 실패여도 받은 데이터는 저장해요. 실패는 status.json에서 확인해요.
})();

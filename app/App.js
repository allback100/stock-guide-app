import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, Linking, PixelRatio, Platform, Share, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import * as Notifications from 'expo-notifications';
import PAGE from './page';

// 냉장고 앱처럼 화면(index.html)은 GitHub Pages 주소에서 불러와요. 그래서 index.html을 GitHub에 올리기만 하면 앱에 반영돼요.
// 주소가 아직 안 열렸거나(404) 인터넷이 없으면, 앱 안에 들어 있는 같은 화면(page.js)을 대신 보여 줘요.
// 두 경우 모두 같은 주소(origin)라서 설정·알림 같은 저장 값이 그대로 이어져요.
const BASE_URL = 'https://allback100.github.io/stock-guide-app/';
const LOAD_TIMEOUT_MS = 5000;
const CHANNEL = 'default';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// 뉴스 요약: 화면(웹)에서는 다른 사이트의 글을 직접 받을 수 없어서, 앱이 대신 받아 화면에 넘겨줘요.
// 정해 둔 곳만, 읽기만 해요. 로그인 정보는 보내지 않아요.
const NET_HOSTS = ['www.yna.co.kr', 'news.einfomax.co.kr', 'www.mk.co.kr', 'www.newsis.com', 'www.fnnews.com', 'www.asiae.co.kr',
  'biz.chosun.com', 'news.sbs.co.kr', 'www.hankyung.com', 'news.google.com', 'fred.stlouisfed.org'];
const NET_MAX = 900000;
async function netGet(url) {
  const host = /^https:\/\/([a-z0-9.-]+)\/[^\s\\]*$/i.exec(String(url || ''));
  if (!host || !NET_HOSTS.includes(host[1].toLowerCase())) return { status: 0, body: '' };
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 12000);
  try {
    const r = await fetch(url, { signal: c.signal, credentials: 'omit', headers: { Accept: 'application/rss+xml, text/xml, text/csv, */*', 'Cache-Control': 'no-cache' } });
    // 본문 요약은 쓰지 않으니 빼고 넘겨요 (제목·주소·시각만)
    const body = (await r.text()).replace(/<(description|content:encoded)(?:\s[^>]*)?>[\s\S]*?<\/\1>/g, '');
    return { status: r.status, body: body.slice(0, NET_MAX) };
  } catch {
    return { status: 0, body: '' };
  } finally {
    clearTimeout(t);
  }
}

let permAsked = null;
async function canNotify() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: '주식 길잡이 알림',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  if (!permAsked) permAsked = Notifications.requestPermissionsAsync();
  return (await permAsked).granted;
}

const nowNotify = async (title, body) => {
  if (!(await canNotify())) return;
  await Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: null });
};

// 같은 앞글자(prefix)로 예약한 알림을 새 목록(want)과 맞춰요.
async function syncScheduled(prefix, want) {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  const keep = new Set(want.map((w) => w.identifier));
  for (const n of all) {
    if (n.identifier.startsWith(prefix) && !keep.has(n.identifier)) {
      await Notifications.cancelScheduledNotificationAsync(n.identifier);
    }
  }
  if (!want.length || !(await canNotify())) return;
  const have = new Set(all.map((n) => n.identifier));
  // 곧 울릴 것: 이미 예약돼 있으면 그대로 두고, 새로 예약하지는 않아요 (지난 시각이 되면 오류)
  for (const w of want) if (!have.has(w.identifier) && !(w.trigger.date <= Date.now() + 5000)) await Notifications.scheduleNotificationAsync(w);
}

function syncReminders(items) {
  const now = Date.now();
  const want = (Array.isArray(items) ? items : [])
    .filter((it) => it && typeof it.id === 'string' && Date.parse(it.at) > now)
    .map((it) => ({
      identifier: `rem-${it.id}-${Date.parse(it.at)}`,
      content: { title: '30분 뒤 발표돼요', body: String(it.title || '경제 일정') },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: Date.parse(it.at), channelId: CHANNEL },
    }));
  return syncScheduled('rem-', want);
}

/* 사기 전 점검에서 '하루 더 생각하기'를 고르면, 정한 시각에 다시 물어봐요 (앱을 꺼도 와요) */
function syncChecks(items) {
  const now = Date.now();
  const want = (Array.isArray(items) ? items : [])
    .filter((it) => it && typeof it.id === 'string' && Date.parse(it.at) > now)
    .map((it) => ({
      identifier: `chk-${it.id}-${Date.parse(it.at)}`,
      content: { title: String(it.title || '아직도 사고 싶나요?'), body: String(it.body || '') },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: Date.parse(it.at), channelId: CHANNEL },
    }));
  return syncScheduled('chk-', want);
}

function syncBrief(m) {
  const want = [];
  const hm = (t) => String(t || '').split(':').map(Number);
  if (m.am && m.am.on) {
    const [hour, minute] = hm(m.am.time);
    want.push({
      identifier: `brief-am-${hour}-${minute}`,
      content: { title: '아침 브리핑', body: '오늘 증시 3줄 요약을 확인해 보세요.' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: CHANNEL },
    });
  }
  if (m.pm && m.pm.on) {
    const [hour, minute] = hm(m.pm.time);
    // 1=일요일 … 7=토요일. 평일(월~금)만 보내요.
    for (const weekday of m.pm.weekdaysOnly ? [2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6, 7]) {
      want.push({
        identifier: `brief-pm-${weekday}-${hour}-${minute}`,
        content: { title: '마감 브리핑', body: '오늘 증시가 어떻게 끝났는지 3줄로 정리했어요.' },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday, hour, minute, channelId: CHANNEL },
      });
    }
  }
  return syncScheduled('brief-', want);
}

// 뒤로 가기: 열린 시트를 닫고, 첫 화면이 아니면 첫 화면으로, 첫 화면이면 앱을 닫아요.
const BACK_JS = `(function(){try{
  var sh=document.getElementById('sheet');
  if(sh&&!sh.hidden){var c=sh.querySelector('[data-act=close]');if(c){c.click();return}}
  var bk=document.querySelector('main .back');if(bk){bk.click();return}
  var home=document.querySelector('.tabs [data-tab=home]');
  if(home&&home.getAttribute('aria-current')!=='page'){home.click();scrollTo(0,0);return}
  window.ReactNativeWebView.postMessage(JSON.stringify({type:'back:exit'}));
}catch(e){window.ReactNativeWebView.postMessage(JSON.stringify({type:'back:exit'}))}})();true;`;

function isDark(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return true;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b < 150;
}

export default function App() {
  const web = useRef(null);
  const [bar, setBar] = useState('#fbf5e9');
  const [bottom, setBottom] = useState('#ffffff');
  const [local, setLocal] = useState(false); // true면 앱 안에 들어 있는 화면
  const timer = useRef(null);
  const goLocal = useCallback(() => { clearTimeout(timer.current); setLocal(true); }, []);
  const onStart = useCallback(() => {
    clearTimeout(timer.current);
    if (!local) timer.current = setTimeout(goLocal, LOAD_TIMEOUT_MS);
  }, [local, goLocal]);
  const onEnd = useCallback(() => clearTimeout(timer.current), []);

  const send = useCallback((o) => {
    // U+2028·2029는 자바스크립트 글 안에서 줄바꿈으로 읽혀서 바꿔 넣어요
    const js = JSON.stringify(JSON.stringify(o)).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
    web.current?.injectJavaScript(`window.dispatchEvent(new MessageEvent('message',{data:${js}}));true;`);
  }, []);
  const sendFontScale = useCallback(() => send({ type: 'os:fontScale', value: PixelRatio.getFontScale() }), [send]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && sendFontScale());
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      web.current?.injectJavaScript(BACK_JS);
      return true;
    });
    return () => { sub.remove(); back.remove(); };
  }, [sendFontScale]);

  const onMessage = useCallback((e) => {
    let m;
    try { m = JSON.parse(e.nativeEvent.data); } catch { return; }
    if (!m || typeof m.type !== 'string') return;
    switch (m.type) {
      case 'ready': sendFontScale(); send({ type: 'app:net' }); break;
      case 'net:get': // 뉴스 요약
        if (typeof m.id === 'string') netGet(m.url).then((r) => send({ type: 'net:res', id: m.id, ...r }));
        break;
      case 'ui:sync':
        if (typeof m.bar === 'string') setBar(m.bar);
        setBottom(typeof m.bottom === 'string' ? m.bottom : m.mode === 'dark' ? '#191626' : '#ffffff'); // 아래 막대 색도 화면색을 따라가요
        break;
      case 'alert:fired':
      case 'condalert:fired':
        nowNotify(String(m.title || '주식 길잡이'), String(m.body || '')).catch(() => {});
        break;
      case 'reminders:sync': syncReminders(m.items).catch(() => {}); break;
      case 'checks:sync': syncChecks(m.items).catch(() => {}); break;
      case 'brief:sync': syncBrief(m).catch(() => {}); break;
      case 'back:exit': BackHandler.exitApp(); break;
      case 'backup:share': // 내 기록 옮기기: 카카오톡·메모·드라이브 등으로 공유
        Share.share({ message: String(m.text || ''), title: String(m.title || '주식 길잡이 기록') }).catch(() => {});
        break;
      default: break; // alerts:sync, condalerts:sync, watch:sync 는 서버를 붙일 때 써요.
    }
  }, [send, sendFontScale]);

  // 앱 밖 주소(공시 원문 등)는 휴대폰 브라우저로 열어요.
  const onNav = useCallback((req) => {
    const u = req.url || '';
    if (u.startsWith(BASE_URL) || u.startsWith('about:') || u.startsWith('data:') || u.startsWith('https://fonts.googleapis.com/')) return true;
    Linking.openURL(u).catch(() => {});
    return false;
  }, []);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={[styles.fill, { backgroundColor: bar }]} edges={['top', 'left', 'right']}>
        <StatusBar style={isDark(bar) ? 'light' : 'dark'} />
        <SafeAreaView style={[styles.fill, { backgroundColor: bottom }]} edges={['bottom']}>
          <WebView
            ref={web}
            style={styles.fill}
            key={local ? 'local' : 'remote'}
            source={local ? { html: PAGE, baseUrl: BASE_URL } : { uri: BASE_URL }}
            onLoadStart={onStart}
            onLoadEnd={onEnd}
            onError={goLocal}
            onHttpError={goLocal}
            cacheMode="LOAD_DEFAULT"
            originWhitelist={['*']}
            onMessage={onMessage}
            onShouldStartLoadWithRequest={onNav}
            textZoom={100}
            domStorageEnabled
            javaScriptEnabled
            setBuiltInZoomControls={false}
            overScrollMode="never"
            bounces={false}
            allowsBackForwardNavigationGestures={false}
            setSupportMultipleWindows={false}
          />
        </SafeAreaView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });

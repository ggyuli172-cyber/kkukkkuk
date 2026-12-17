import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StoreProvider, useStore } from './store';
import { ActiveCtx, NavCtx, type Nav, type Route } from './ui';
import { icon3d } from './assets';
import { generateNotifications } from './notify';
import { isNative, syncDeviceNotifications } from './platform';
import { Home } from './screens/Home';
import { Alerts, Settings } from './screens/Misc';
import { NewTrip, Loading } from './screens/NewTrip';
import { SuitcaseSetup } from './screens/SuitcaseSetup';
import { Pack } from './screens/Pack';
import { AddItem } from './screens/AddItem';
import { Compare } from './screens/Compare';
import { Regs, Weight, Recommend } from './screens/Tools';
import { Story, StoryDetail } from './screens/Story';

function Screen({ r }: { r: Route }) {
  switch (r.name) {
    case 'home': return <Home />;
    case 'story': return <Story />;
    case 'alerts': return <Alerts />;
    case 'settings': return <Settings />;
    case 'newtrip': return <NewTrip copyFrom={r.copyFrom} />;
    case 'loading': return <Loading tripId={r.tripId} />;
    case 'suitcase': return <SuitcaseSetup tripId={r.tripId} fromWizard={r.fromWizard} />;
    case 'pack': return <Pack tripId={r.tripId} day={r.day} />;
    case 'additem': return <AddItem tripId={r.tripId} mode={r.mode} />;
    case 'compare': return <Compare tripId={r.tripId} day={r.day} />;
    case 'regs': return <Regs />;
    case 'weight': return <Weight tripId={r.tripId} />;
    case 'recommend': return <Recommend tripId={r.tripId} theme={r.theme} />;
    case 'storyDetail': return <StoryDetail tripId={r.tripId} />;
  }
}

let seq = 0;
interface Entry { key: number; r: Route }
const same = (a: Route, b: Route) => JSON.stringify(a) === JSON.stringify(b);

function Splash({ done }: { done: boolean }) {
  return (
    <div className={`splash ${done ? 'out' : ''}`} aria-label="꾹꾹">
      <span className="k k1">꾹</span>
      <span className="k k2">꾹</span>
    </div>
  );
}

function Shell() {
  const { db, update, persist } = useStore();
  const [stack, setStack] = useState<Entry[]>([{ key: seq++, r: { name: 'home' } }]);
  const [toast, setToast] = useState<string | null>(null);
  const [splash, setSplash] = useState<'on' | 'out' | 'off'>('on');
  const overlays = useRef<{ id: string; close: () => void }[]>([]);
  const lastPush = useRef(0);
  const tt = useRef<number>();
  const stackRef = useRef(stack);
  stackRef.current = stack;

  useEffect(() => {
    const a = setTimeout(() => setSplash('out'), 1500);
    const b = setTimeout(() => setSplash('off'), 1850);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);

  // 일정·패킹 상태 기반 인앱 알림 (중복 없이)
  useEffect(() => {
    if (persist === 'loading') return;
    const fresh = generateNotifications(db).filter((n) => !db.notifications.some((x) => x.id === n.id));
    if (fresh.length) update((d) => ({ ...d, notifications: [...d.notifications, ...fresh] }));
  }, [db.trips, db.snapshots, db.suitcases, db.user.settings.notifications, persist]);

  // 기기 알림 예약 (Android)
  const syncKey = JSON.stringify([db.user.settings, db.trips.map((t) => [t.id, t.startDate, t.endDate, t.status, t.reminder, t.name])]);
  useEffect(() => {
    if (persist === 'loading' || !isNative()) return;
    syncDeviceNotifications(db).catch(() => {});
  }, [syncKey, persist]);

  // 화면 버튼의 '뒤로'는 화면만 닫고, 하드웨어/브라우저 뒤로가기는 열린 시트·대화상자부터 닫음
  const popScreen = useCallback(() => {
    overlays.current = [];
    if (stackRef.current.length > 1) {
      setStack((s) => s.slice(0, -1));
      return true;
    }
    if (stackRef.current[0].r.name !== 'home') {
      setStack([{ key: seq++, r: { name: 'home' } }]);
      return true;
    }
    return false;
  }, []);
  const doBack = useCallback(() => {
    const ov = overlays.current;
    if (ov.length) {
      ov[ov.length - 1].close();
      return true;
    }
    return popScreen();
  }, [popScreen]);

  // 브라우저·PC 뒤로가기(히스토리)와 Android 하드웨어 뒤로가기 연결
  useEffect(() => {
    if (isNative()) {
      let remove: (() => void) | undefined;
      import('@capacitor/app').then(({ App }) => {
        App.addListener('backButton', () => {
          if (!doBack()) App.exitApp();
        }).then((h) => (remove = () => h.remove()));
      });
      return () => remove?.();
    }
    history.replaceState({ kk: 0 }, '');
    history.pushState({ kk: 1 }, '');
    const onPop = () => {
      doBack();
      history.pushState({ kk: 1 }, '');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [doBack]);

  const nav: Nav = useMemo(
    () => ({
      push: (r) => {
        const now = Date.now();
        const top = stackRef.current[stackRef.current.length - 1].r;
        if (same(top, r)) return; // 같은 화면 중복 생성 방지
        if (now - lastPush.current < 350) return; // 연타 방지
        lastPush.current = now;
        setStack((s) => [...s, { key: seq++, r }]);
      },
      back: () => { popScreen(); },
      replace: (r) => setStack((s) => [...s.slice(0, -1), { key: seq++, r }]),
      reset: (r) => setStack([{ key: seq++, r }]),
      toast: (m) => {
        setToast(m);
        window.clearTimeout(tt.current);
        tt.current = window.setTimeout(() => setToast(null), 2400);
      },
      registerOverlay: (id, close) => {
        overlays.current = [...overlays.current.filter((o) => o.id !== id), { id, close }];
        return () => { overlays.current = overlays.current.filter((o) => o.id !== id); };
      },
    }),
    [doBack, popScreen],
  );

  const top = stack[stack.length - 1].r;
  const tab = top.name === 'home' || top.name === 'story';

  return (
    <NavCtx.Provider value={nav}>
      <div className="app">
        {stack.map((e, i) => {
          const active = i === stack.length - 1;
          return (
            <section key={e.key} className={`screen ${active && i > 0 ? 'enter' : ''} ${active ? '' : 'hidden'}`} aria-hidden={!active}>
              <ActiveCtx.Provider value={active}>
                <Screen r={e.r} />
              </ActiveCtx.Provider>
            </section>
          );
        })}
        {tab && (
          <nav className="tabsw" aria-label="주요 메뉴">
            <button className={top.name === 'home' ? 'on' : ''} aria-current={top.name === 'home' ? 'page' : undefined} onClick={() => top.name !== 'home' && nav.reset({ name: 'home' })}>
              <img src={icon3d('cat')} alt="" />내 여행
            </button>
            <button className={top.name === 'story' ? 'on' : ''} aria-current={top.name === 'story' ? 'page' : undefined} onClick={() => top.name !== 'story' && nav.reset({ name: 'story' })}>
              <img src={icon3d('paw')} alt="" />스토리
            </button>
          </nav>
        )}
        {toast && <div className="toast" role="status">{toast}</div>}
        {splash !== 'off' && <Splash done={splash === 'out'} />}
      </div>
    </NavCtx.Provider>
  );
}

export function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}

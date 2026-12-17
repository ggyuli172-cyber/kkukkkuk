import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { createStore, get, set } from 'idb-keyval';
import type { DB, Item, PackingSnapshot, Suitcase, Trip } from './types';
import { snapshotTotals } from './packing';

const EMPTY: DB = {
  user: { id: 'me', name: '', settings: { notifications: true, notifyHour: 9 } },
  trips: [],
  suitcases: [],
  items: [],
  snapshots: [],
  notifications: [],
};

export const uid = (p = '') => p + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

// ---- 날짜 유틸 (로컬 날짜 기준) ----
export const todayStr = () => {
  const d = new Date();
  return fmtISO(d);
};
export const fmtISO = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parseISO = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (s: string, n: number) => {
  const d = parseISO(s);
  d.setDate(d.getDate() + n);
  return fmtISO(d);
};
export const diffDays = (a: string, b: string) => Math.round((parseISO(b).getTime() - parseISO(a).getTime()) / 86400000);
export const tripDays = (t: Pick<Trip, 'startDate' | 'endDate'>) => Math.max(1, diffDays(t.startDate, t.endDate) + 1);
export const fmtDot = (s: string) => s.replace(/-/g, '.');
export const fmtShort = (s: string) => {
  const d = parseISO(s);
  return `${d.getMonth() + 1}.${d.getDate()}`;
};
export const WD = ['일', '월', '화', '수', '목', '금', '토'];

export function derivedStatus(t: Trip): Trip['status'] {
  if (t.status === 'done') return 'done';
  const today = todayStr();
  if (today >= t.startDate && today <= t.endDate) return 'ongoing';
  return 'planned';
}
export function dday(t: Trip) {
  const n = diffDays(todayStr(), t.startDate);
  if (n > 0) return `D-${n}`;
  if (n === 0) return 'D-DAY';
  if (todayStr() <= t.endDate) return '여행 중';
  return '여행 종료';
}

// ---- 컨텍스트 ----
type Persist = 'loading' | 'ready' | 'memory';
interface Ctx {
  db: DB;
  persist: Persist;
  update: (fn: (db: DB) => DB) => void;
}
const StoreCtx = createContext<Ctx | null>(null);

let idb: ReturnType<typeof createStore> | null = null;
try {
  idb = typeof indexedDB !== 'undefined' ? createStore('kkukkkuk-app', 'db') : null;
} catch {
  idb = null;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<DB>(EMPTY);
  const [persist, setPersist] = useState<Persist>('loading');
  const timer = useRef<number | undefined>();
  const loaded = useRef(false);

  useEffect(() => {
    (async () => {
      try {
        if (!idb) throw new Error('no idb');
        const saved = (await get('db', idb)) as DB | undefined;
        if (saved) setDb({ ...EMPTY, ...saved, user: { ...EMPTY.user, ...saved.user, settings: { ...EMPTY.user.settings, ...(saved.user?.settings ?? {}) } } });
        setPersist('ready');
      } catch {
        setPersist('memory');
      }
      loaded.current = true;
    })();
  }, []);

  useEffect(() => {
    if (!loaded.current || persist !== 'ready' || !idb) return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      set('db', db, idb!).catch(() => setPersist('memory'));
    }, 250);
  }, [db, persist]);

  const update = (fn: (db: DB) => DB) => setDb((d) => fn(d));
  return <StoreCtx.Provider value={{ db, persist, update }}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('StoreProvider missing');
  return c;
}

// ---- 조회 헬퍼 ----
export const tripById = (db: DB, id?: string) => db.trips.find((t) => t.id === id);
export const suitcaseOf = (db: DB, tripId: string) => db.suitcases.find((s) => s.tripId === tripId);
export const itemById = (db: DB, id: string) => db.items.find((i) => i.id === id);
export const snapshotsOf = (db: DB, tripId: string) => db.snapshots.filter((s) => s.tripId === tripId).sort((a, b) => a.dayIndex - b.dayIndex);
export const snapshotOf = (db: DB, tripId: string, dayIndex: number) => db.snapshots.find((s) => s.tripId === tripId && s.dayIndex === dayIndex);

// ---- 변경 헬퍼 ----
export const upsert = <T extends { id: string }>(arr: T[], v: T) => (arr.some((x) => x.id === v.id) ? arr.map((x) => (x.id === v.id ? v : x)) : [...arr, v]);

export function saveSnapshot(db: DB, snap: Omit<PackingSnapshot, 'totalWeightG' | 'totalVolumeCm3' | 'savedAt'>): DB {
  const sc = db.suitcases.find((s) => s.id === snap.suitcaseId);
  const totals = snapshotTotals(snap.placements, db.items, sc);
  const full: PackingSnapshot = { ...snap, ...totals, savedAt: Date.now() };
  // 같은 여행·같은 날짜의 기록만 교체 — 다른 날짜 기록은 건드리지 않음
  const others = db.snapshots.filter((s) => !(s.tripId === snap.tripId && s.dayIndex === snap.dayIndex));
  return { ...db, snapshots: [...others, full] };
}

export function deleteTrip(db: DB, tripId: string): DB {
  return {
    ...db,
    trips: db.trips.filter((t) => t.id !== tripId),
    suitcases: db.suitcases.filter((s) => s.tripId !== tripId),
    snapshots: db.snapshots.filter((s) => s.tripId !== tripId),
    notifications: db.notifications.filter((n) => n.tripId !== tripId),
  };
}

export function addItemToTrip(db: DB, tripId: string, item: Item): DB {
  const exists = db.items.some((i) => i.id === item.id);
  return {
    ...db,
    items: exists ? db.items.map((i) => (i.id === item.id ? item : i)) : [...db.items, item],
    trips: db.trips.map((t) => (t.id === tripId && !t.itemIds.includes(item.id) ? { ...t, itemIds: [...t.itemIds, item.id] } : t)),
  };
}

export function setSuitcase(db: DB, s: Suitcase): DB {
  return { ...db, suitcases: [...db.suitcases.filter((x) => x.tripId !== s.tripId), s] };
}

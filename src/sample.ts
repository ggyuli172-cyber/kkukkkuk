import type { DB, Item, Placement, Suitcase, Trip } from './types';
import { CATALOG, SIZE_PRESETS, innerFromOuter, recommend } from './data';
import { addDays, saveSnapshot, todayStr, uid } from './store';
import { autoPack, volumeOf } from './packing';

export function itemFromCatalog(key: string, extra?: Partial<Item>): Item {
  const c = CATALOG.find((x) => x.key === key)!;
  return {
    id: uid('it_'),
    name: c.name,
    category: c.category,
    catalogKey: c.key,
    weightG: c.weightG,
    dim: { ...c.dim },
    volumeCm3: volumeOf(c),
    liquidMl: c.liquidMl,
    estimated: true,
    color: c.color,
    createdAt: Date.now(),
    ...extra,
  };
}

export function makeSuitcase(tripId: string, size = 24, type: Suitcase['type'] = 'clamshell', color: Suitcase['color'] = 'purple'): Suitcase {
  const p = SIZE_PRESETS[size];
  return {
    id: uid('sc_'),
    tripId,
    name: `${size}인치 캐리어`,
    type,
    sizeInch: size,
    color,
    outer: { ...p.outer },
    inner: innerFromOuter(p.outer),
    selfWeightKg: p.selfWeightKg,
    capacityL: p.capacityL,
    use: size <= 20 ? 'cabin' : 'checked',
    allowanceKg: null,
    estimated: true,
  };
}

/** 체험용 예시 데이터 — 화면에 '예시'로 표시됩니다. */
export function loadSample(db: DB): DB {
  const today = todayStr();
  let next = { ...db };

  // 1) 완료된 여행 (스토리용)
  const t1: Trip = {
    id: uid('tr_'), name: '파리 여행', origin: '서울', destination: '파리',
    startDate: addDays(today, -30), endDate: addDays(today, -26), transport: 'plane', airline: '',
    themes: ['shopping', 'tour'], status: 'done', reminder: true, itemIds: [], checklist: [], photos: {},
    createdAt: Date.now() - 40 * 864e5, completedAt: Date.now() - 26 * 864e5, sample: true,
  };
  const s1 = { ...makeSuitcase(t1.id, 24, 'clamshell', 'ivory'), allowanceKg: 23 };
  const keys1 = ['coat', 'pants', 'tee', 'longtee', 'sneakers', 'pouch', 'charger', 'battery', 'adapter', 'toothbrush', 'sunscreen', 'under', 'socks', 'umbrella', 'neckpillow'];
  const items1 = keys1.map((k) => itemFromCatalog(k, { sample: true }));
  const extra = itemFromCatalog('perfume', { sample: true, name: '향수 (쇼핑)' });
  const extra2 = itemFromCatalog('ecobag', { sample: true, name: '에코백 (쇼핑)' });
  t1.itemIds = [...items1, extra, extra2].map((i) => i.id);
  next.items = [...next.items, ...items1, extra, extra2];
  const qty: Record<string, number> = { tee: 3, under: 5, socks: 5, pants: 2 };
  const base: Placement[] = items1.map((it) => ({ uid: uid('p_'), itemId: it.id, qty: qty[it.catalogKey!] ?? 1, pane: 0, x: 0, y: 0, rot: 0 }));
  const d1 = autoPack(base, next.items, s1).placements;
  next = { ...next, trips: [...next.trips, t1], suitcases: [...next.suitcases, s1] };
  const umbrella = items1.find((i) => i.catalogKey === 'umbrella')!;
  const sun = items1.find((i) => i.catalogKey === 'sunscreen')!;
  const days: Placement[][] = [
    d1,
    d1.map((p) => (p.itemId === items1.find((i) => i.catalogKey === 'under')!.id ? { ...p, qty: 4 } : p)).filter((p) => p.itemId !== umbrella.id),
    [...d1.filter((p) => p.itemId !== umbrella.id), { uid: uid('p_'), itemId: extra.id, qty: 1, pane: 1, x: 2, y: 4, rot: 0 }],
    [...d1.filter((p) => p.itemId !== umbrella.id), { uid: uid('p_'), itemId: extra.id, qty: 1, pane: 1, x: 2, y: 4, rot: 0 }, { uid: uid('p_'), itemId: extra2.id, qty: 1, pane: 1, x: 12, y: 4, rot: 0 }],
    [...d1.filter((p) => p.itemId !== umbrella.id && p.itemId !== sun.id), { uid: uid('p_'), itemId: extra.id, qty: 1, pane: 1, x: 2, y: 4, rot: 0 }, { uid: uid('p_'), itemId: extra2.id, qty: 1, pane: 1, x: 12, y: 4, rot: 0 }],
  ];
  days.forEach((pl, i) => {
    next = saveSnapshot(next, { id: uid('sn_'), tripId: t1.id, suitcaseId: s1.id, dayIndex: i, date: addDays(t1.startDate, i), placements: pl });
  });

  // 2) 준비 중인 여행
  const t2: Trip = {
    id: uid('tr_'), name: '오사카 여행', origin: '서울', destination: '오사카',
    startDate: addDays(today, 2), endDate: addDays(today, 5), transport: 'plane', airline: '',
    themes: ['tour', 'shopping'], status: 'planned', reminder: true, itemIds: [], checklist: [], photos: {},
    createdAt: Date.now(), sample: true,
  };
  const month = new Date().getMonth() + 1;
  t2.checklist = recommend({ themes: t2.themes, transport: t2.transport, days: 4, month, dest: t2.destination }).map((r) => ({
    key: r.key, label: CATALOG.find((c) => c.key === r.key)!.name, checked: false, source: 'recommend' as const,
  }));
  const s2 = makeSuitcase(t2.id, 20, 'clamshell', 'purple');
  const keys2 = ['tee', 'pants', 'sneakers', 'charger', 'toothbrush', 'passport'];
  const items2 = keys2.map((k) => itemFromCatalog(k, { sample: true }));
  t2.itemIds = items2.map((i) => i.id);
  t2.checklist = t2.checklist.map((c) => (keys2.includes(c.key) ? { ...c, checked: true } : c));
  next.items = [...next.items, ...items2];
  next = { ...next, trips: [...next.trips, t2], suitcases: [...next.suitcases, s2] };
  const pl2 = autoPack(items2.slice(0, 4).map((it) => ({ uid: uid('p_'), itemId: it.id, qty: it.catalogKey === 'tee' ? 2 : 1, pane: 0, x: 0, y: 0, rot: 0 })), next.items, s2).placements;
  next = saveSnapshot(next, { id: uid('sn_'), tripId: t2.id, suitcaseId: s2.id, dayIndex: 0, date: t2.startDate, placements: pl2 });
  if (!next.user.name) next.user = { ...next.user, name: '여행자' };
  return next;
}

export function clearSample(db: DB): DB {
  const ids = db.trips.filter((t) => t.sample).map((t) => t.id);
  return {
    ...db,
    trips: db.trips.filter((t) => !t.sample),
    suitcases: db.suitcases.filter((s) => !ids.includes(s.tripId)),
    snapshots: db.snapshots.filter((s) => !ids.includes(s.tripId)),
    items: db.items.filter((i) => !i.sample),
    notifications: db.notifications.filter((n) => !ids.includes(n.tripId)),
  };
}

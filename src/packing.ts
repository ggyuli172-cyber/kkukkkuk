import type { Item, PackingSnapshot, Placement, Suitcase } from './types';

export interface Pane { label: string; w: number; h: number; depth: number }

// 펼친 캐리어 이미지 위의 실제 담기 영역 (이미지 대비 비율)
export interface Pane { label: string; w: number; h: number; depth: number; box: { l: number; t: number; w: number; h: number } }

export function panesOf(s?: Suitcase): Pane[] {
  const inner = s?.inner ?? { w: 40, h: 60, d: 22 };
  const r = (n: number) => Math.round(n * 10) / 10;
  if (s?.type === 'front') {
    return [{ label: '본체', w: inner.w, h: inner.h, depth: inner.d, box: { l: 0.255, t: 0.205, w: 0.49, h: 0.66 } }];
  }
  return [
    { label: '왼쪽', w: inner.w, h: inner.h, depth: r(inner.d / 2), box: { l: 0.085, t: 0.145, w: 0.385, h: 0.77 } },
    { label: '오른쪽', w: inner.w, h: inner.h, depth: r(inner.d / 2), box: { l: 0.52, t: 0.185, w: 0.39, h: 0.73 } },
  ];
}

export const volumeOf = (i: Pick<Item, 'dim'>) => Math.round(i.dim.w * i.dim.h * i.dim.d);

export function footprint(item: Item, rot: number) {
  const sw = rot === 90 || rot === 270;
  return { w: sw ? item.dim.h : item.dim.w, h: sw ? item.dim.w : item.dim.h };
}

export function snapshotTotals(placements: Placement[], items: Item[], sc?: Suitcase) {
  let g = 0;
  let v = 0;
  for (const p of placements) {
    const it = items.find((i) => i.id === p.itemId);
    if (!it) continue;
    g += it.weightG * p.qty;
    v += it.volumeCm3 * p.qty;
  }
  return { totalWeightG: Math.round(g + (sc ? sc.selfWeightKg * 1000 : 0)), totalVolumeCm3: Math.round(v) };
}

export function usage(placements: Placement[], items: Item[], sc?: Suitcase) {
  const t = snapshotTotals(placements, items, sc);
  const capCm3 = (sc?.capacityL ?? 60) * 1000;
  return {
    weightKg: t.totalWeightG / 1000,
    itemsWeightKg: (t.totalWeightG - (sc ? sc.selfWeightKg * 1000 : 0)) / 1000,
    volumeL: t.totalVolumeCm3 / 1000,
    pct: Math.round((t.totalVolumeCm3 / capCm3) * 100),
    count: placements.reduce((a, p) => a + p.qty, 0),
  };
}

/** 2D 선반(Shelf) 방식 자동 배치. 무거운 물건부터 바퀴 쪽(아래)에 놓습니다. */
export function autoPack(placements: Placement[], items: Item[], sc?: Suitcase) {
  const panes = panesOf(sc);
  const list = placements
    .map((p) => ({ p, it: items.find((i) => i.id === p.itemId)! }))
    .filter((x) => x.it)
    .sort((a, b) => b.it.weightG * b.p.qty - a.it.weightG * a.p.qty || b.it.dim.w * b.it.dim.h - a.it.dim.w * a.it.dim.h);
  // 각 칸의 깊이(부피)를 고려해 칸별 부피 예산을 나눠 씀
  const budget = panes.map((pn) => pn.w * pn.h * pn.depth);
  const used = panes.map(() => 0);
  const shelves = panes.map(() => ({ x: 0, y: 0, rowH: 0, layer: 0 }));
  let overflow = false;
  const out: Placement[] = [];
  for (const { p, it } of list) {
    const vol = it.volumeCm3 * p.qty;
    // 부피 여유가 가장 많은 칸 순으로 시도
    const order = panes.map((_, i) => i).sort((a, b) => budget[b] - used[b] - (budget[a] - used[a]));
    let placed = false;
    for (const pi of order) {
      const pn = panes[pi];
      for (const rot of [0, 90] as const) {
        const f = footprint(it, rot);
        if (f.w > pn.w || f.h > pn.h) continue;
        const s = shelves[pi];
        let { x, y, rowH } = s;
        if (x + f.w > pn.w) { x = 0; y += rowH; rowH = 0; }
        if (y + f.h > pn.h) continue;
        shelves[pi] = { x: x + f.w, y, rowH: Math.max(rowH, f.h), layer: s.layer };
        out.push({ ...p, pane: pi, rot, x: round1(x), y: round1(pn.h - y - f.h) });
        used[pi] += vol;
        placed = true;
        break;
      }
      if (placed) break;
    }
    if (!placed) {
      // 바닥면이 다 차면 위로 쌓는 것으로 보고 다음 층을 시작
      const pi = order[0];
      const pn = panes[pi];
      const f = footprint(it, 0);
      const s = shelves[pi];
      shelves[pi] = { x: 0, y: 0, rowH: 0, layer: s.layer + 1 };
      const fits = f.w <= pn.w && f.h <= pn.h;
      out.push({ ...p, pane: pi, rot: 0, x: fits ? 0 : 0, y: fits ? round1(pn.h - f.h) : 0 });
      shelves[pi].x = f.w;
      shelves[pi].rowH = f.h;
      used[pi] += vol;
      overflow = true;
    }
  }
  const overVolume = used.some((u, i) => u > budget[i]);
  return { placements: out, layered: overflow, overVolume };
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export interface DayDiff {
  added: { itemId: string; qty: number }[];
  removed: { itemId: string; qty: number }[];
  qtyChanged: { itemId: string; from: number; to: number }[];
  moved: string[]; // itemIds
}
export function aggregate(pl: Placement[]) {
  const m = new Map<string, number>();
  for (const p of pl) m.set(p.itemId, (m.get(p.itemId) ?? 0) + p.qty);
  return m;
}
export function diffSnapshots(a?: PackingSnapshot, b?: PackingSnapshot): DayDiff {
  const A = aggregate(a?.placements ?? []);
  const B = aggregate(b?.placements ?? []);
  const d: DayDiff = { added: [], removed: [], qtyChanged: [], moved: [] };
  for (const [id, q] of B) {
    if (!A.has(id)) d.added.push({ itemId: id, qty: q });
    else if (A.get(id) !== q) d.qtyChanged.push({ itemId: id, from: A.get(id)!, to: q });
  }
  for (const [id, q] of A) if (!B.has(id)) d.removed.push({ itemId: id, qty: q });
  if (a && b) {
    for (const pb of b.placements) {
      const pa = a.placements.find((x) => x.uid === pb.uid);
      if (pa && (pa.pane !== pb.pane || Math.abs(pa.x - pb.x) > 1 || Math.abs(pa.y - pb.y) > 1 || pa.rot !== pb.rot)) {
        if (!d.moved.includes(pb.itemId)) d.moved.push(pb.itemId);
      }
    }
  }
  return d;
}

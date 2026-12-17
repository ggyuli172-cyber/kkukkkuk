import React, { useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, Plus, Sparkles, Trash2, Copy, RotateCw, ArrowLeftRight, Minus, Check, X, Save, CloudOff, FolderOpen, PenLine, Settings2, PackageOpen } from 'lucide-react';
import { useStore, tripById, suitcaseOf, snapshotOf, snapshotsOf, saveSnapshot, addDays, parseISO, tripDays, uid, WD, addItemToTrip, todayStr, diffDays } from '../store';
import { useNav, useActive, Nav, Btn, Chip, ChipRow, CheckRow, Sheet, Dialog, Bar, kg, HScroll } from '../ui';
import { Piece, paneGeom, useWidth, IMG_RATIO } from './CaseView';
import { autoPack, footprint, panesOf, usage } from '../packing';
import { ItemArt } from '../illus';
import { CATALOG, CATEGORIES, caseColor, cityOf } from '../data';
import { IMG, openCase } from '../assets';
import { itemFromCatalog } from '../sample';
import type { Category, Placement } from '../types';

interface Drag { kind: 'piece' | 'new'; uid?: string; itemId: string; offX: number; offY: number; w: number; h: number; x: number; y: number; sx: number; sy: number; moved: boolean }

export function Pack(props: { tripId: string; day?: number }) {
  const { db } = useStore();
  if (!tripById(db, props.tripId)) return <Nav title="여행을 찾을 수 없어요" />;
  return <PackInner {...props} />;
}

function ToolBtn({ icon, label, onClick, disabled, danger }: { icon: React.ReactNode; label: string; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button className="tool" onClick={onClick} disabled={disabled} style={danger ? { color: 'var(--wrong)' } : undefined}>
      {icon}
      <span>{label}</span>
    </button>
  );
}

function PackInner({ tripId, day: initialDay }: { tripId: string; day?: number }) {
  const { db, update } = useStore();
  const nav = useNav();
  const active = useActive();
  const trip = tripById(db, tripId)!;
  const sc = suitcaseOf(db, tripId);
  const nDays = tripDays(trip);
  const todayIdx = Math.min(nDays - 1, Math.max(0, diffDays(trip.startDate, todayStr())));
  const [day, setDay] = useState(initialDay ?? todayIdx);
  const snap = snapshotOf(db, tripId, day);
  const [draft, setDraft] = useState<Placement[] | null>(snap ? snap.placements : null);
  const [sel, setSel] = useState<string | null>(null);
  const [kkuk, setKkuk] = useState<string | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [hoverPane, setHoverPane] = useState<number | null>(null);
  const [sheet, setSheet] = useState<'add' | 'done' | null>(null);
  const [ask, setAsk] = useState<'switch' | 'reset' | 'finish' | 'leave' | null>(null);
  const [pendingDay, setPendingDay] = useState<number | null>(null);
  const [closing, setClosing] = useState(false);
  const [stamp, setStamp] = useState(false);
  const [cat, setCat] = useState<Category | 'all'>('all');
  const [anim, setAnim] = useState(0);
  const [wrapRef, width] = useWidth<HTMLDivElement>();
  const paneRefs = useRef<(HTMLDivElement | null)[]>([]);
  // 선택한 날짜 탭이 화면 밖이면 가로로만 스크롤해서 보이게
  const dtabsRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const box = dtabsRef.current;
    const el = box?.querySelector('.dtab.on') as HTMLElement | null;
    if (!box || !el) return;
    const l = el.offsetLeft - 20, r = el.offsetLeft + el.offsetWidth + 20 - box.clientWidth;
    if (box.scrollLeft > l) box.scrollTo({ left: l, behavior: 'smooth' });
    else if (box.scrollLeft < r) box.scrollTo({ left: r, behavior: 'smooth' });
  }, [day]);

  useEffect(() => {
    setDraft(snap ? snap.placements : null);
    setSel(null);
    setAnim((a) => a + 1);
  }, [day, snap?.savedAt]);

  const type = sc?.type ?? 'clamshell';
  const panes = panesOf(sc);
  const imgW = type === 'front' ? width * 0.62 : width * 1.04;
  const imgH = imgW * IMG_RATIO[type];
  const geoms = panes.map((pn) => paneGeom(pn, imgW, imgH));
  const pl = draft ?? [];
  const u = usage(pl, db.items, sc);
  const dirty = draft !== null && JSON.stringify(draft) !== JSON.stringify(snap?.placements ?? null);
  const prevSnap = day > 0 ? snapshotsOf(db, tripId).filter((s) => s.dayIndex < day).pop() : undefined;
  const date = addDays(trip.startDate, day);
  const city = cityOf(trip.destination);
  const allowance = sc?.allowanceKg ?? null;
  const over = allowance !== null && u.weightKg > allowance;
  const placedIds = new Set(pl.map((p) => p.itemId));
  const pool = trip.itemIds.map((id) => db.items.find((i) => i.id === id)).filter((i): i is NonNullable<typeof i> => !!i && !placedIds.has(i.id));
  const poolShown = cat === 'all' ? pool : pool.filter((i) => i.category === cat);
  const selP = pl.find((p) => p.uid === sel);
  const emptyDay = draft === null;

  const save = (silent = false) => {
    if (!sc) return;
    update((d) => saveSnapshot(d, { id: snap?.id ?? uid('sn_'), tripId, suitcaseId: sc.id, dayIndex: day, date, placements: pl, copiedFrom: snap?.copiedFrom }));
    if (!silent) nav.toast(`DAY ${day + 1} 짐을 저장했어요`);
  };
  const clampTo = (pane: number, itemId: string, rot: number, x: number, y: number) => {
    const it = db.items.find((i) => i.id === itemId)!;
    const f = footprint(it, rot);
    const pn = panes[pane];
    return { x: Math.round(Math.max(0, Math.min(pn.w - f.w, x)) * 10) / 10, y: Math.round(Math.max(0, Math.min(pn.h - f.h, y)) * 10) / 10 };
  };
  const paneAt = (cx: number, cy: number) => {
    for (let i = 0; i < panes.length; i++) {
      const r = paneRefs.current[i]?.getBoundingClientRect();
      if (r && cx >= r.left - 8 && cx <= r.right + 8 && cy >= r.top - 8 && cy <= r.bottom + 8) return { i, r };
    }
    return null;
  };
  const bump = (id: string) => {
    setKkuk(id);
    setTimeout(() => setKkuk(null), 450);
  };
  const placeNew = (itemId: string, pane?: number, x?: number, y?: number) => {
    const it = db.items.find((i) => i.id === itemId)!;
    let pi = pane ?? 0;
    if (pane === undefined && panes.length > 1) {
      const used = panes.map((_, i) => pl.filter((p) => p.pane === i).reduce((a, p) => a + (db.items.find((q) => q.id === p.itemId)?.volumeCm3 ?? 0) * p.qty, 0));
      const room = panes.map((pn, i) => pn.w * pn.h * pn.depth - used[i]);
      pi = room.indexOf(Math.max(...room));
    }
    const f = footprint(it, 0);
    const pos = clampTo(pi, itemId, 0, x ?? (panes[pi].w - f.w) / 2, y ?? (panes[pi].h - f.h) / 2);
    const p: Placement = { uid: uid('p_'), itemId, qty: it.qty ?? 1, pane: pi, rot: 0, ...pos };
    setDraft([...(draft ?? []), p]);
    setSel(p.uid);
    bump(p.uid);
  };

  // ---- 드래그 ----
  const scaleOf = (i: number) => geoms[i]?.scale ?? 1;
  const startPiece = (e: React.PointerEvent, p: Placement) => {
    e.preventDefault();
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setSel(p.uid);
    setDrag({ kind: 'piece', uid: p.uid, itemId: p.itemId, offX: e.clientX - r.left, offY: e.clientY - r.top, w: r.width, h: r.height, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false });
  };
  const startNew = (e: React.PointerEvent, itemId: string) => {
    const it = db.items.find((i) => i.id === itemId)!;
    const f = footprint(it, 0);
    const w = f.w * scaleOf(0), h = f.h * scaleOf(0);
    setDrag({ kind: 'new', itemId, offX: w / 2, offY: h / 2, w, h, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false });
  };
  useEffect(() => {
    if (!drag) return;
    const move = (e: PointerEvent) => {
      const moved = drag.moved || Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6;
      setDrag((d) => (d ? { ...d, x: e.clientX, y: e.clientY, moved } : d));
      setHoverPane(moved ? paneAt(e.clientX, e.clientY)?.i ?? null : null);
    };
    const up = (e: PointerEvent) => {
      const hit = paneAt(e.clientX, e.clientY);
      if (drag.moved && hit) {
        const s = scaleOf(hit.i);
        const x = (e.clientX - drag.offX - hit.r.left) / s;
        const y = (e.clientY - drag.offY - hit.r.top) / s;
        if (drag.kind === 'piece') {
          const p = pl.find((q) => q.uid === drag.uid)!;
          const pos = clampTo(hit.i, p.itemId, p.rot, x, y);
          setDraft(pl.map((q) => (q.uid === p.uid ? { ...q, pane: hit.i, ...pos } : q)));
          bump(p.uid);
        } else placeNew(drag.itemId, hit.i, x, y);
      } else if (!drag.moved && drag.kind === 'new') placeNew(drag.itemId);
      setDrag(null);
      setHoverPane(null);
    };
    const cancel = () => { setDrag(null); setHoverPane(null); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
    };
  });

  // PC 단축키
  useEffect(() => {
    if (!active) return;
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); if (dirty) save(); }
      if (!selP) return;
      if (e.key === 'r' || e.key === 'R') rotate();
      if (e.key === 'Delete' || e.key === 'Backspace') editSel(() => null);
      if (e.key === 'Escape') setSel(null);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });

  const editSel = (fn: (p: Placement) => Placement | null) => {
    if (!selP) return;
    const n = fn(selP);
    setDraft(n ? pl.map((p) => (p.uid === selP.uid ? n : p)) : pl.filter((p) => p.uid !== selP.uid));
    if (!n) setSel(null);
  };
  const rotate = () => editSel((p) => { const rot = ((p.rot + 90) % 360) as Placement['rot']; return { ...p, rot, ...clampTo(p.pane, p.itemId, rot, p.x, p.y) }; });
  const flip = () => editSel((p) => { const pane = (p.pane + 1) % panes.length; return { ...p, pane, ...clampTo(pane, p.itemId, p.rot, p.x, p.y) }; });
  const doAuto = () => {
    const r = autoPack(pl, db.items, sc);
    setDraft(r.placements);
    setAnim((a) => a + 1);
    nav.toast(r.overVolume ? '공간이 부족해요. 일부는 위로 겹쳐 쌓았어요' : r.layered ? '바닥이 다 차서 일부는 위로 쌓았어요' : '무거운 물건부터 바퀴 쪽에 배치했어요');
  };
  const goDay = (i: number) => {
    if (i === day) return;
    if (dirty) { setPendingDay(i); setAsk('switch'); } else setDay(i);
  };
  const startFromPrev = () => {
    if (!prevSnap || !sc) return;
    const copy = prevSnap.placements.map((p) => ({ ...p }));
    setDraft(copy);
    update((d) => saveSnapshot(d, { id: uid('sn_'), tripId, suitcaseId: sc.id, dayIndex: day, date, placements: copy, copiedFrom: prevSnap.dayIndex }));
    nav.toast(`DAY ${prevSnap.dayIndex + 1} 짐을 복사했어요. 바뀐 것만 고쳐 주세요`);
  };
  const finishDay = () => {
    save(true);
    setClosing(true);
    setTimeout(() => setStamp(true), 500);
    setTimeout(() => { setClosing(false); setStamp(false); setSheet('done'); }, 1900);
  };
  const finishTrip = () => {
    if (dirty) save(true);
    update((d) => ({ ...d, trips: d.trips.map((t) => (t.id === tripId ? { ...t, status: 'done', completedAt: Date.now() } : t)) }));
    setAsk(null);
    nav.reset({ name: 'story' });
    setTimeout(() => nav.push({ name: 'storyDetail', tripId }), 30);
    nav.toast('이번 여행도 꾹꾹 잘 담았어요');
  };
  // 체크리스트: 체크하면 '아직 담지 않은 물건'에 추가, 해제하면 아직 담지 않았을 때만 빠짐
  const toggleCheck = (key: string) => {
    const c = trip.checklist.find((x) => x.key === key)!;
    const existing = trip.itemIds.map((id) => db.items.find((i) => i.id === id)).find((i) => i?.catalogKey === key);
    if (!c.checked) {
      update((d) => {
        let nd = d;
        if (!existing && CATALOG.some((x) => x.key === key)) nd = addItemToTrip(d, tripId, itemFromCatalog(key));
        return { ...nd, trips: nd.trips.map((t) => (t.id === tripId ? { ...t, checklist: t.checklist.map((x) => (x.key === key ? { ...x, checked: true } : x)) } : t)) };
      });
    } else {
      const usedAnyDay = existing && (pl.some((p) => p.itemId === existing.id) || db.snapshots.some((s) => s.tripId === tripId && s.placements.some((p) => p.itemId === existing.id)));
      update((d) => ({
        ...d,
        trips: d.trips.map((t) => (t.id === tripId ? { ...t, itemIds: existing && !usedAnyDay ? t.itemIds.filter((i) => i !== existing.id) : t.itemIds, checklist: t.checklist.map((x) => (x.key === key ? { ...x, checked: false } : x)) } : t)),
      }));
      if (usedAnyDay) nav.toast('이미 캐리어에 담긴 물건이라 목록에는 남겨 둘게요');
    }
  };

  const dragItem = drag ? db.items.find((i) => i.id === drag.itemId) : undefined;
  const bg = caseColor(sc?.color).bg;

  return (
    <>
      <Nav title={`${trip.name} · DAY ${day + 1}`} onLeft={() => (dirty ? setAsk('leave') : nav.back())} right={<button className="txtbtn" disabled={!sc || emptyDay} onClick={finishDay}>완료</button>} />
      <div className="scroll" style={{ paddingBottom: 40 }}>
        <HScroll className="hscroll dtabs" role="tablist" label="여행 날짜" innerRef={dtabsRef}>
          {Array.from({ length: nDays }, (_, i) => {
            const dd = parseISO(addDays(trip.startDate, i));
            const saved = !!snapshotOf(db, tripId, i);
            return (
              <button key={i} role="tab" aria-selected={i === day} aria-label={`DAY ${i + 1}, ${dd.getMonth() + 1}월 ${dd.getDate()}일${saved ? ', 저장됨' : ''}`} className={`dtab ${i === day ? 'on' : ''}`} onClick={() => goDay(i)}>
                <small>{WD[dd.getDay()]}</small>
                <b className="num">{dd.getDate()}</b>
                {saved && <i className="sv" />}
              </button>
            );
          })}
        </HScroll>
        <div className="pad row between" style={{ marginTop: 14 }}>
          <span className="row" style={{ gap: 8, minWidth: 0 }}>
            <b className="t-h3b ell" style={{ letterSpacing: '0.02em' }}>{city?.en ?? trip.destination}</b>
            <span className="tag g" title="날씨 API는 아직 연결되지 않았어요"><CloudOff size={12} />날씨 미연결</span>
            {trip.sample && <span className="tag line">예시</span>}
          </span>
          <button className="savebtn" disabled={!dirty} onClick={() => save()} aria-label="현재 배치 저장">
            <Save size={18} strokeWidth={1.7} />
            {dirty ? '저장' : snap ? '저장됨' : '저장'}
          </button>
        </div>

        {!sc ? (
          <div className="pad" style={{ marginTop: 14 }}>
            <div className="box empty">
              <PackageOpen size={40} strokeWidth={1.4} />
              <h3>캐리어를 먼저 설정해 주세요</h3>
              <p>종류와 크기에 맞게 패킹 공간이 만들어져요.</p>
              <Btn kind="primary" onClick={() => nav.push({ name: 'suitcase', tripId })}>캐리어 설정하기</Btn>
            </div>
          </div>
        ) : (
          <div className="pad" style={{ marginTop: 14 }}>
            <div ref={wrapRef} className={`case-area ${closing ? 'closing' : ''}`} style={{ background: bg }} onPointerDown={(e) => { if (!(e.target as HTMLElement).closest('.piece')) setSel(null); }}>
              <div key={anim} className="case-img switch-in" style={{ width: imgW, height: imgH }}>
                <img src={openCase(type)} alt="" />
                {width > 0 && !emptyDay && geoms.map((g, i) => (
                  <div key={i} ref={(el) => (paneRefs.current[i] = el)} className={`pane ${hoverPane === i ? 'drop' : ''}`} style={{ left: g.left, top: g.top, width: g.w, height: g.h }} aria-label={`${panes[i].label} 칸`}>
                    {pl.filter((p) => p.pane === i).map((p) => {
                      const it = db.items.find((x) => x.id === p.itemId);
                      return it ? <Piece key={p.uid} p={p} it={it} scale={g.scale} sel={sel === p.uid} kkuk={kkuk === p.uid} dragging={drag?.uid === p.uid && drag.moved} onPointerDown={(e) => startPiece(e, p)} /> : null;
                    })}
                  </div>
                ))}
              </div>
              {emptyDay && (
                <div className="case-empty">
                  <button className="chip" style={{ position: 'absolute', left: 14, top: 14, boxShadow: 'none', color: 'var(--g4)' }} onClick={() => setDraft([])}>빈 캐리어 펼치기</button>
                  <p className="t-h3b" style={{ margin: 0 }}>{day === 0 ? '캐리어를 채워 주세요' : `DAY ${day + 1} 짐이 아직 없어요`}</p>
                  <p className="t-cap" style={{ margin: '4px 0 14px', color: 'var(--g5)' }}>{day === 0 ? '물건을 찍거나 불러와서 캐리어에 꾹꾹 담아 보세요.' : '전날과 짐이 같다면 복사한 뒤 고쳐 주세요.'}</p>
                  {day > 0 && prevSnap ? (
                    <button className="btn sm primary" onClick={startFromPrev}><Copy size={16} />DAY {prevSnap.dayIndex + 1} 짐 복사해서 시작</button>
                  ) : (
                    <div className="row" style={{ gap: 8 }}>
                      <button className="btn sm primary" onClick={() => { setDraft([]); nav.push({ name: 'additem', tripId, mode: 'camera' }); }}><Camera size={16} />사진 찍기</button>
                      <button className="btn sm white" style={{ borderRadius: 30 }} onClick={() => { setDraft([]); nav.push({ name: 'additem', tripId, mode: 'album' }); }}><ImagePlus size={16} />사진 불러오기</button>
                    </div>
                  )}
                </div>
              )}
              {stamp && (
                <div className="stamp" aria-live="polite">
                  <div className="stamp-in">
                    <img src={IMG.stampLime} alt="" />
                    <span>DAY {day + 1}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {sc && !emptyDay && (
          <>
            <div className={`tools ${selP ? 'compact' : ''}`} role="toolbar" aria-label="배치 도구">
              {selP ? (
                <>
                  <ToolBtn icon={<RotateCw size={20} strokeWidth={1.6} />} label="회전" onClick={rotate} />
                  {panes.length > 1 && <ToolBtn icon={<ArrowLeftRight size={20} strokeWidth={1.6} />} label="반대편" onClick={flip} />}
                  <ToolBtn icon={<Minus size={20} strokeWidth={1.6} />} label="빼기" disabled={selP.qty <= 1} onClick={() => editSel((p) => ({ ...p, qty: p.qty - 1 }))} />
                  <span className="tool qty" aria-live="polite"><b className="num">{selP.qty}</b><span>개</span></span>
                  <ToolBtn icon={<Plus size={20} strokeWidth={1.6} />} label="더하기" onClick={() => editSel((p) => ({ ...p, qty: Math.min(99, p.qty + 1) }))} />
                  <ToolBtn icon={<Trash2 size={20} strokeWidth={1.6} />} label="꺼내기" danger onClick={() => editSel(() => null)} />
                </>
              ) : (
                <>
                  <ToolBtn icon={<Plus size={20} strokeWidth={1.6} />} label="물건추가" onClick={() => setSheet('add')} />
                  <ToolBtn icon={<Sparkles size={20} strokeWidth={1.6} />} label="자동배치" disabled={!pl.length} onClick={doAuto} />
                  <ToolBtn icon={<Trash2 size={20} strokeWidth={1.6} />} label="초기화" disabled={!pl.length} onClick={() => setAsk('reset')} />
                  <ToolBtn icon={<Copy size={20} strokeWidth={1.6} />} label="날짜비교" onClick={() => nav.push({ name: 'compare', tripId, day })} />
                  <ToolBtn icon={<Settings2 size={20} strokeWidth={1.6} />} label="캐리어" onClick={() => nav.push({ name: 'suitcase', tripId })} />
                </>
              )}
            </div>
            {selP && <p className="hint" style={{ marginTop: 8 }}>{db.items.find((i) => i.id === selP.itemId)?.name} 선택됨 · 끌어서 옮기고, 빈 곳을 누르면 선택이 풀려요</p>}
            <div className="pad stats">
              <div className="box stat">
                <span className="t-cap c-g4">공간 사용률 · 추정</span>
                <b className="num" style={{ color: u.pct > 100 ? 'var(--wrong)' : undefined }}>{u.pct}%</b>
                <Bar pct={u.pct} tone={u.pct > 100 ? 'over' : 'lime'} />
                <span className="t-cap c-g4 num">{u.volumeL.toFixed(1)}L / {sc.capacityL}L</span>
              </div>
              <div className="box stat">
                <span className="t-cap c-g4">예상 수하물 무게 · 추정</span>
                <b className="num" style={{ color: over ? 'var(--wrong)' : undefined }}>{kg(u.weightKg)}</b>
                <Bar pct={allowance ? (u.weightKg / allowance) * 100 : 0} tone={over ? 'over' : 'lime'} />
                <span className="t-cap c-g4 ell">{allowance ? `허용 ${allowance}kg` : '허용 무게 미입력'} · 물건 {u.count}개</span>
              </div>
            </div>
            <p className="t-cap pad" style={{ marginTop: 10, color: u.pct > 100 || over ? 'var(--wrong)' : 'var(--g4)', lineHeight: 1.5 }}>
              {u.pct > 100 ? '캐리어 내부 공간을 넘었어요. 압축팩을 쓰거나 물건을 줄여 보세요.' : over ? `캐리어가 조금 무거워졌어요! 허용 무게보다 ${kg(u.weightKg - allowance!)} 무거워요.` : pl.length ? '아직 담을 공간이 남아 있어요. 사용률과 무게는 물건 데이터의 추정값이라 실제 패킹 결과와 다를 수 있어요.' : '오늘의 짐을 채워 주세요.'}
            </p>
          </>
        )}

        <div className="sec-t" style={{ margin: '30px 0 14px', padding: '0 20px' }}>
          <h2 className="t-h3" style={{ fontWeight: 500, fontSize: 16.4 }}>아직 담지 않은 물건</h2>
          <button className="txtbtn" style={{ fontSize: 13 }} onClick={() => setSheet('add')}>+ 물건 추가</button>
        </div>
        <ChipRow activeKey={cat}>
          <Chip role="tab" aria-selected={cat === 'all'} on={cat === 'all'} onClick={() => setCat('all')}>전체 {pool.length}</Chip>
          {CATEGORIES.map((c) => {
            const n = pool.filter((i) => i.category === c.key).length;
            return n ? <Chip key={c.key} role="tab" aria-selected={cat === c.key} on={cat === c.key} onClick={() => setCat(c.key)}>{c.label} {n}</Chip> : null;
          })}
        </ChipRow>
        <div className="pad" style={{ marginTop: 12 }}>
          <div className="box pool">
            {poolShown.length === 0 ? (
              <p className="t-cap c-g4" style={{ textAlign: 'center', margin: '28px 0', lineHeight: 1.6 }}>{trip.itemIds.length ? (pool.length ? '이 분류의 물건은 모두 담았어요.' : '등록한 물건을 모두 담았어요!') : <>등록한 물건이 없어요. 사진을 촬영하거나<br />아래 추천 목록에서 선택해보세요.</>}</p>
            ) : (
              poolShown.map((it) => (
                <button key={it.id} className="pitem" disabled={emptyDay || !sc} onPointerDown={(e) => !emptyDay && sc && startNew(e, it.id)} aria-label={`${it.name} 캐리어에 담기`}>
                  <span className="im"><ItemArt item={it} size={34} /></span>
                  <span className="ell">{it.name}</span>
                </button>
              ))
            )}
          </div>
          {poolShown.length > 0 && <p className="hint" style={{ marginTop: 8 }}>{emptyDay ? '위에서 캐리어를 펼치면 담을 수 있어요.' : '탭하면 빈 곳에 담겨요. 끌어서 원하는 자리에 놓을 수 있어요.'}</p>}
        </div>

        <div className="pad" style={{ marginTop: 24 }}>
          <div className="box" style={{ padding: '28px 20px 20px' }}>
            <p className="t-h3" style={{ margin: 0, fontWeight: 500 }}>필요하신 물품이 있을 것 같아요</p>
            <p className="t-cap" style={{ margin: '4px 0 18px' }}>체크하면 아직 담지 않은 물건으로 추가돼요.</p>
            <div className="col" style={{ gap: 10 }}>
              {trip.checklist.length === 0 && <p className="t-cap c-g4">추천 물품이 없어요.</p>}
              {trip.checklist.map((c) => (
                <CheckRow key={c.key} on={c.checked} label={c.label} onClick={() => toggleCheck(c.key)} />
              ))}
            </div>
            <p className="t-cap c-g4" style={{ marginTop: 12 }}>
              {trip.checklist.filter((c) => c.checked).length}/{trip.checklist.length} 준비 · 여행 테마·기간·이동 수단·계절에 따른 자체 규칙 추천이에요.
            </p>
          </div>
        </div>
      </div>

      {drag?.moved && dragItem && (
        <div className="ghost" style={{ left: drag.x - drag.offX + drag.w / 2, top: drag.y - drag.offY + drag.h / 2, width: Math.max(36, drag.w), height: Math.max(36, drag.h) }}>
          <ItemArt item={dragItem} fill />
        </div>
      )}

      <Sheet open={sheet === 'add'} onClose={() => setSheet(null)} title="물건 등록">
        {[
          { m: 'camera' as const, ic: <Camera size={22} strokeWidth={1.6} />, t: '카메라로 직접 촬영' },
          { m: 'album' as const, ic: <ImagePlus size={22} strokeWidth={1.6} />, t: '앨범에서 사진 선택' },
          { m: 'library' as const, ic: <FolderOpen size={22} strokeWidth={1.6} />, t: '기존에 등록한 물건 불러오기' },
          { m: 'manual' as const, ic: <PenLine size={22} strokeWidth={1.6} />, t: '사진 없이 수동 등록' },
        ].map((o) => (
          <button key={o.m} className="other" style={{ paddingLeft: 4 }} onClick={() => { setSheet(null); if (draft === null) setDraft([]); nav.push({ name: 'additem', tripId, mode: o.m }); }}>
            <span className="lic">{o.ic}{o.t}</span>
          </button>
        ))}
      </Sheet>

      <Sheet open={sheet === 'done'} onClose={() => setSheet(null)} title={`DAY ${day + 1} 짐을 꾹꾹 저장했어요`}>
        {day < nDays - 1 && <button className="other" style={{ paddingLeft: 4 }} onClick={() => { setSheet(null); setDay(day + 1); }}><span className="lic"><Plus size={22} strokeWidth={1.6} />DAY {day + 2} 짐 싸기</span></button>}
        <button className="other" style={{ paddingLeft: 4 }} onClick={() => { setSheet(null); nav.push({ name: 'compare', tripId, day }); }}><span className="lic"><Copy size={22} strokeWidth={1.6} />날짜별 짐 비교하기</span></button>
        <button className="other" style={{ paddingLeft: 4 }} onClick={() => { setSheet(null); setAsk('finish'); }}><span className="lic"><Check size={22} strokeWidth={1.6} />여행 마치고 스토리에 기록하기</span></button>
        <button className="other" style={{ paddingLeft: 4, borderBottom: 0 }} onClick={() => setSheet(null)}><span className="lic"><X size={22} strokeWidth={1.6} />계속 편집하기</span></button>
      </Sheet>

      <Dialog open={ask === 'switch'} onClose={() => setAsk(null)} title="저장하지 않은 변경이 있어요" body={`DAY ${day + 1}에서 바꾼 배치를 저장할까요? 다른 날짜의 기록은 그대로 유지돼요.`} actions={<>
        <Btn kind="primary" onClick={() => { save(); setDay(pendingDay!); setAsk(null); }}>저장하고 이동</Btn>
        <Btn kind="secondary" onClick={() => { setDay(pendingDay!); setAsk(null); }}>저장하지 않고 이동</Btn>
      </>} />
      <Dialog open={ask === 'leave'} onClose={() => setAsk(null)} title="저장하지 않은 변경이 있어요" body="나가기 전에 지금 배치를 저장할까요?" actions={<>
        <Btn kind="primary" onClick={() => { save(); setAsk(null); nav.back(); }}>저장하고 나가기</Btn>
        <Btn kind="secondary" onClick={() => { setDraft(snap ? snap.placements : null); setAsk(null); nav.back(); }}>저장하지 않고 나가기</Btn>
      </>} />
      <Dialog open={ask === 'reset'} onClose={() => setAsk(null)} title="배치를 초기화할까요?" body="이 날짜 캐리어의 물건을 모두 꺼내요. 저장하기 전에는 마지막 저장 상태로 되돌릴 수 있어요." actions={<>
        <Btn kind="danger" onClick={() => { setDraft([]); setSel(null); setAsk(null); }}>모두 꺼내기</Btn>
        {snap && <Btn kind="secondary" onClick={() => { setDraft(snap.placements); setAsk(null); }}>마지막 저장 상태로 되돌리기</Btn>}
      </>} />
      <Dialog open={ask === 'finish'} onClose={() => setAsk(null)} title="여행을 마칠까요?" body="여행이 스토리로 옮겨지고 날짜별 짐 기록을 다시 볼 수 있어요. 스토리에서 완료를 취소할 수도 있어요." actions={<>
        <Btn kind="primary" onClick={finishTrip}>여행 완료</Btn>
        <Btn kind="secondary" onClick={() => { setAsk(null); nav.push({ name: 'compare', tripId }); }}>먼저 짐 비교하기</Btn>
      </>} />
    </>
  );
}

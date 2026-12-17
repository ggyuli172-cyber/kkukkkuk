import { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Minus, RefreshCcw, ArrowLeftRight, CheckCircle2 } from 'lucide-react';
import { useStore, tripById, suitcaseOf, snapshotsOf, tripDays, addDays, fmtShort, derivedStatus } from '../store';
import { useNav, Nav, Btn, Tag, kg, HScroll } from '../ui';
import { CaseMini } from './CaseView';
import { aggregate, diffSnapshots } from '../packing';
import { ItemArt } from '../illus';
import type { DB, PackingSnapshot } from '../types';

export function DayChanges({ db, a, b }: { db: DB; a?: PackingSnapshot; b: PackingSnapshot }) {
  const d = diffSnapshots(a, b);
  const name = (id: string) => db.items.find((i) => i.id === id)?.name ?? '삭제된 물건';
  const rows = [
    ...d.added.map((x) => ({ ic: <Plus size={11} strokeWidth={3} />, tone: 'right', t: `${name(x.itemId)} ${x.qty}개 추가` })),
    ...d.qtyChanged.filter((x) => x.to > x.from).map((x) => ({ ic: <Plus size={11} strokeWidth={3} />, tone: 'right', t: `${name(x.itemId)} ${x.to - x.from}개 추가` })),
    ...d.removed.map((x) => ({ ic: <Minus size={11} strokeWidth={3} />, tone: 'wrong', t: `${name(x.itemId)} ${x.qty}개 빠짐` })),
    ...d.qtyChanged.filter((x) => x.to < x.from).map((x) => ({ ic: <Minus size={11} strokeWidth={3} />, tone: 'wrong', t: `${name(x.itemId)} ${x.from - x.to}개 빠짐` })),
    ...d.moved.map((id) => ({ ic: <ArrowLeftRight size={11} strokeWidth={2.5} />, tone: 'g', t: `${name(id)} 위치 변경` })),
  ];
  if (!a) return <p className="t-cap c-g4" style={{ margin: 0 }}>첫 기록이에요. 이후 날짜와 비교할 기준이 돼요.</p>;
  if (!rows.length) return <p className="t-cap c-g4" style={{ margin: 0 }}>DAY {a.dayIndex + 1}와 똑같아요.</p>;
  return (
    <div className="col" style={{ gap: 6 }}>
      {rows.map((r, i) => (
        <div key={i} className="row t-body" style={{ gap: 6 }}>
          <span className={`chg ${r.tone}`}>{r.ic}</span>
          <span className="ell">{r.t}</span>
        </div>
      ))}
    </div>
  );
}

export function Compare({ tripId, day }: { tripId: string; day?: number }) {
  const { db, update } = useStore();
  const nav = useNav();
  const trip = tripById(db, tripId);
  const snaps = trip ? snapshotsOf(db, tripId) : [];
  const [sel, setSel] = useState<number>(day !== undefined && snaps.some((s) => s.dayIndex === day) ? day : snaps[snaps.length - 1]?.dayIndex ?? 0);
  if (!trip) return <Nav title="여행을 찾을 수 없어요" />;
  const sc = suitcaseOf(db, tripId);
  const n = tripDays(trip);
  const first = snaps[0];
  const last = snaps[snaps.length - 1];
  const selSnap = snaps.find((s) => s.dayIndex === sel);
  const prevOfSel = snaps.filter((s) => s.dayIndex < sel).pop();
  const maxW = Math.max(1, ...snaps.map((s) => s.totalWeightG / 1000));
  const A = aggregate(first?.placements ?? []);
  const B = aggregate(last?.placements ?? []);
  const two = first && last && first !== last;
  const missing = two ? [...A.keys()].filter((id) => (B.get(id) ?? 0) < A.get(id)!) : [];
  const added = two ? [...B.keys()].filter((id) => (A.get(id) ?? 0) < B.get(id)!) : [];
  const checks = trip.lossChecks ?? {};
  const pending = missing.filter((id) => !checks[id]).length;
  const setCheck = (id: string, v?: 'packed' | 'left') => update((d) => ({ ...d, trips: d.trips.map((t) => { if (t.id !== tripId) return t; const lc = { ...(t.lossChecks ?? {}) }; if (v) lc[id] = v; else delete lc[id]; return { ...t, lossChecks: lc }; }) }));
  const savedIdx = snaps.map((s) => s.dayIndex);
  const moveSel = (dir: number) => {
    const i = savedIdx.indexOf(sel) + dir;
    if (i >= 0 && i < savedIdx.length) setSel(savedIdx[i]);
  };
  const cnt = (s?: PackingSnapshot) => (s ? s.placements.reduce((a, p) => a + p.qty, 0) : 0);

  return (
    <>
      <Nav title="날짜별 짐 비교" />
      <div className="scroll" style={{ paddingBottom: 40 }}>
        {snaps.length === 0 ? (
          <div className="pad" style={{ marginTop: 30 }}>
            <div className="box empty">
              <h3>저장된 날짜별 기록이 없어요</h3>
              <p>패킹 화면에서 짐을 담고 저장하면 여기서 비교할 수 있어요.</p>
              <Btn kind="primary" onClick={() => nav.push({ name: 'pack', tripId })}>짐 싸러 가기</Btn>
            </div>
          </div>
        ) : (
          <>
            <div className="sec-t" style={{ marginTop: 22 }}><h2>날짜별 짐 무게</h2></div>
            <div className="pad">
              <HScroll className="wchart" role="list" label="날짜별 예상 무게">
                {Array.from({ length: n }, (_, i) => {
                  const s = snaps.find((x) => x.dayIndex === i);
                  const w = s ? s.totalWeightG / 1000 : 0;
                  return (
                    <button key={i} role="listitem" className={`wb ${sel === i ? 'on' : ''} ${s ? '' : 'none'}`} disabled={!s} onClick={() => setSel(i)} aria-label={s ? `DAY ${i + 1} ${w.toFixed(1)}kg` : `DAY ${i + 1} 기록 없음`}>
                      <span className="num">{s ? (w >= 10 ? Math.round(w) : w.toFixed(1)) : ''}</span>
                      <i style={{ height: s ? `${Math.max(4, (w / maxW) * 82)}px` : 2 }} />
                      <small>D{i + 1}</small>
                    </button>
                  );
                })}
              </HScroll>
              <p className="hint" style={{ marginTop: 10 }}>물건별 평균 무게로 계산한 값이라 실제와 다를 수 있어요.</p>
            </div>

            {selSnap && (
              <div className="pad" style={{ marginTop: 26 }}>
                <div className="box" style={{ padding: '14px 12px 16px' }}>
                  <div className="row between">
                    <button className="icbtn" aria-label="이전 기록" disabled={savedIdx.indexOf(sel) <= 0} onClick={() => moveSel(-1)}><ChevronLeft size={26} strokeWidth={1.6} /></button>
                    <div style={{ textAlign: 'center' }}>
                      <b className="t-h3b num">DAY {sel + 1} <span style={{ color: 'var(--g3)', fontWeight: 400 }}>/ {n}</span></b>
                      <p className="t-body c-g3 num" style={{ margin: '2px 0 0' }}>{fmtShort(addDays(trip.startDate, sel))}</p>
                    </div>
                    <button className="icbtn" aria-label="다음 기록" disabled={savedIdx.indexOf(sel) >= savedIdx.length - 1} onClick={() => moveSel(1)}><ChevronRight size={26} strokeWidth={1.6} /></button>
                  </div>
                  <div style={{ margin: '12px 0 14px' }}><CaseMini s={sc} placements={selSnap.placements} items={db.items} /></div>
                  <b className="t-h3b num">{cnt(selSnap)}개·{kg(selSnap.totalWeightG / 1000)}</b>
                  <div className="row" style={{ gap: 6, margin: '8px 0 12px' }}>
                    {prevOfSel && <Tag tone="g">DAY {prevOfSel.dayIndex + 1} 대비</Tag>}
                    {selSnap.copiedFrom !== undefined && <Tag tone="g">DAY {selSnap.copiedFrom + 1} 복사</Tag>}
                  </div>
                  <DayChanges db={db} a={prevOfSel} b={selSnap} />
                  <div className="row" style={{ justifyContent: 'flex-end', marginTop: 12 }}>
                    <button className="btn xs secondary" onClick={() => nav.push({ name: 'pack', tripId, day: sel })}>이 날짜 짐 편집하기</button>
                  </div>
                </div>
              </div>
            )}

            <div className="sec-t" style={{ marginTop: 34 }}>
              <h2>귀국 전 확인할 물건</h2>
              {pending > 0 && <Tag>확인 필요 {pending}개</Tag>}
            </div>
            <div className="pad">
              {!two ? (
                <p className="t-cap c-g4" style={{ margin: 0 }}>두 날짜 이상 기록하면 출발할 때와 가장 최근 짐을 비교해 드려요.</p>
              ) : (
                <>
                  <p className="t-cap c-g4" style={{ margin: '-6px 0 14px', lineHeight: 1.5 }}>DAY {first.dayIndex + 1}과 비교해 DAY {last.dayIndex + 1}에 달라진 물건이에요.<br />실제로 두고 왔는지는 하나씩 확인해 주세요.</p>
                  {missing.length === 0 && added.length === 0 && (
                    <div className="note ok"><CheckCircle2 size={16} />출발할 때 담았던 물건이 모두 그대로 있어요. 기록하지 않은 물건이 있다면 한 번 더 둘러보세요.</div>
                  )}
                  {missing.length > 0 && (
                    <div className="box chlist">
                      {missing.map((id) => {
                        const it = db.items.find((i) => i.id === id);
                        if (!it) return null;
                        const c = checks[id];
                        return (
                          <div key={id} className="chrow">
                            <span className="sq wrong"><ItemArt item={it} size={28} /></span>
                            <span className="col grow" style={{ minWidth: 0 }}>
                              <b className="t-h6 ell">{it.name}</b>
                              <span className="t-cap c-g4">출발 {A.get(id)}개 → 지금 {B.get(id) ?? 0}개</span>
                            </span>
                            <span className="row" style={{ gap: 4 }}>
                              <button className={`chip ${c === 'packed' ? 'on' : ''}`} style={{ height: 28, padding: '0 9px', fontSize: 12 }} onClick={() => setCheck(id, c === 'packed' ? undefined : 'packed')}>챙김</button>
                              <button className={`chip ${c === 'left' ? 'on' : ''}`} style={{ height: 28, padding: '0 9px', fontSize: 12 }} onClick={() => setCheck(id, c === 'left' ? undefined : 'left')}>두고 옴</button>
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {added.length > 0 && (
                    <div className="box chlist" style={{ marginTop: 14 }}>
                      {added.map((id) => {
                        const it = db.items.find((i) => i.id === id);
                        return it ? (
                          <div key={id} className="chrow">
                            <span className="sq right"><ItemArt item={it} size={28} /></span>
                            <span className="col grow" style={{ minWidth: 0 }}>
                              <b className="t-h6 ell">{it.name}</b>
                              <span className="t-cap c-g4">출발 {A.get(id) ?? 0}개 → 지금 {B.get(id)}개</span>
                            </span>
                          </div>
                        ) : null;
                      })}
                    </div>
                  )}
                </>
              )}
              {derivedStatus(trip) !== 'done' && (
                <Btn kind="secondary" block style={{ marginTop: 26 }} onClick={() => {
                  update((d) => ({ ...d, trips: d.trips.map((t) => (t.id === tripId ? { ...t, status: 'done', completedAt: Date.now() } : t)) }));
                  nav.reset({ name: 'story' });
                  setTimeout(() => nav.push({ name: 'storyDetail', tripId }), 30);
                  nav.toast('이번 여행도 꾹꾹 잘 담았어요');
                }}>여행 마치고 스토리에 기록하기</Btn>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
}

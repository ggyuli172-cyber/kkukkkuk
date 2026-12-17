import { useState } from 'react';
import { Copy, Trash2, ImagePlus, MoreHorizontal, PenLine, CalendarDays, MapPin, Plus, X, RotateCcw, ArrowRight, Image as ImageIc } from 'lucide-react';
import { useStore, derivedStatus, suitcaseOf, snapshotsOf, tripById, deleteTrip, tripDays, addDays, fmtDot } from '../store';
import { useNav, Nav, Btn, Chip, ChipRow, Sheet, Dialog, Tag, kg } from '../ui';
import { CaseMini } from './CaseView';
import { fmtRange } from './Home';
import { IMG } from '../assets';
import { themeLabel, transportLabel } from '../data';
import { downscale } from '../imaging';
import { getPhoto } from '../platform';
import { aggregate } from '../packing';
import type { Trip } from '../types';

function Cover({ trip, h }: { trip: Trip; h: number }) {
  const { db } = useStore();
  const sc = suitcaseOf(db, trip.id);
  const first = snapshotsOf(db, trip.id)[0];
  if (trip.coverImage) return <img src={trip.coverImage} alt="" style={{ width: '100%', height: h, objectFit: 'cover', display: 'block' }} />;
  return (
    <div style={{ height: h, overflow: 'hidden', display: 'grid', placeItems: 'center' }}>
      <div style={{ width: '100%' }}><CaseMini s={sc} placements={first?.placements ?? []} items={db.items} /></div>
    </div>
  );
}

export function Story() {
  const { db } = useStore();
  const nav = useNav();
  const done = db.trips.filter((t) => derivedStatus(t) === 'done').sort((a, b) => b.endDate.localeCompare(a.endDate) || (b.completedAt ?? 0) - (a.completedAt ?? 0));
  return (
    <div className="scroll" style={{ paddingBottom: 130 }}>
      <header className="pad safe-top" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 34px)' }}>
        <h1 className="t-h1" style={{ margin: 0 }}>스토리</h1>
        <p className="t-h6r" style={{ margin: '8px 0 20px' }}>다녀온 여행의 캐리어와 짐 기록이에요.</p>
      </header>
      <div className="pad col" style={{ gap: 24 }}>
        {done.length === 0 ? (
          <div className="box empty" style={{ padding: '36px 20px' }}>
            <img src={IMG.catSleep} alt="" width={170} />
            <h3>아직 기록한 여행이 없어요</h3>
            <p>여행을 마치고 ‘완료’를 누르면 날짜별 짐 기록이 여기에 모여요.</p>
            <Btn kind="secondary" className="sm" onClick={() => nav.reset({ name: 'home' })}>내 여행으로 가기</Btn>
          </div>
        ) : (
          done.map((t) => {
            const n = snapshotsOf(db, t.id).length;
            return (
              <div key={t.id} className="box storycard">
                <button className="col" style={{ textAlign: 'left', gap: 0, width: '100%' }} onClick={() => nav.push({ name: 'storyDetail', tripId: t.id })} aria-label={`${t.name} 기록 보기`}>
                  <div className="sc-img">
                    <Cover trip={t} h={182} />
                    <span className="tag w" style={{ position: 'absolute', left: 10, top: 10 }}>{t.coverImage ? '대표 이미지' : '기본: 캐리어 이미지'}</span>
                    {t.sample && <span className="tag b" style={{ position: 'absolute', right: 10, top: 10 }}>예시</span>}
                  </div>
                  <b className="t-h3" style={{ marginTop: 14 }}>{t.name}</b>
                  <span className="t-cap c-g4 num" style={{ marginTop: 2 }}>{fmtRange(t.startDate, t.endDate)}</span>
                  <span className="t-body c-g4" style={{ marginTop: 2 }}>{t.origin} → {t.destination}</span>
                  <span className="row" style={{ gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
                    <Tag>날짜별 짐 기록 {n}일</Tag>
                    {t.themes.map((th) => <Tag key={th} tone="g">{themeLabel(th)}</Tag>)}
                  </span>
                </button>
                <button className="btn xs secondary" style={{ marginTop: 14, alignSelf: 'flex-start' }} onClick={() => nav.push({ name: 'newtrip', copyFrom: t.id })}><Copy size={16} strokeWidth={1.6} />이 준비물로 새 여행 만들기</button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export function StoryDetail({ tripId }: { tripId: string }) {
  const { db, update } = useStore();
  const nav = useNav();
  const trip = tripById(db, tripId);
  const [more, setMore] = useState(false);
  const [askDel, setAskDel] = useState(false);
  const [edit, setEdit] = useState(false);
  const [name, setName] = useState(trip?.name ?? '');
  const [expand, setExpand] = useState(false);
  const [photoDay, setPhotoDay] = useState(0);
  const [busy, setBusy] = useState(false);
  if (!trip) return <Nav title="기록을 찾을 수 없어요" />;
  const sc = suitcaseOf(db, tripId);
  const snaps = snapshotsOf(db, tripId);
  const n = tripDays(trip);
  const patch = (p: Partial<Trip>) => update((d) => ({ ...d, trips: d.trips.map((t) => (t.id === tripId ? { ...t, ...p } : t)) }));
  const first = snaps[0];
  const last = snaps[snaps.length - 1];
  const cnt = (i: number) => snaps.find((s) => s.dayIndex === i);
  const total = (s?: typeof first) => (s ? s.placements.reduce((a, p) => a + p.qty, 0) : 0);

  const pickPhoto = async (cb: (d: string) => void) => {
    try {
      setBusy(true);
      const raw = await getPhoto('album');
      if (raw) cb(await downscale(raw, 1000));
    } catch (e) {
      nav.toast((e as Error).message || '사진을 불러오지 못했어요');
    }
    setBusy(false);
  };

  return (
    <>
      <Nav right={<button className="icbtn" aria-label="더보기" onClick={() => setMore(true)}><MoreHorizontal size={26} strokeWidth={1.6} /></button>} />
      <div className="scroll" style={{ paddingBottom: 40 }}>
        <div className="pad">
          <div className="sd-cover">
            <Cover trip={trip} h={200} />
            <button className="imgplus" aria-label="대표 이미지 변경" disabled={busy} onClick={() => pickPhoto((d) => { patch({ coverImage: d }); nav.toast('대표 이미지를 바꿨어요'); })}>
              {busy ? <span className="spin" /> : <ImagePlus size={24} strokeWidth={1.6} />}
            </button>
          </div>
          <div className="box sd-info">
            {edit ? (
              <div className="row" style={{ gap: 8 }}>
                <label className="inp grow" style={{ height: 38 }}><input autoFocus value={name} maxLength={20} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { patch({ name: name.trim() || trip.name }); setEdit(false); } }} /></label>
                <button className="btn xs primary" onClick={() => { patch({ name: name.trim() || trip.name }); setEdit(false); nav.toast('여행 이름을 바꿨어요'); }}>저장</button>
              </div>
            ) : (
              <div className="row between">
                <b className="t-h3 ell">{trip.name}</b>
                <button className="icbtn" style={{ width: 32, height: 32 }} aria-label="여행 이름 수정" onClick={() => { setName(trip.name); setEdit(true); }}><PenLine size={18} strokeWidth={1.6} /></button>
              </div>
            )}
            <span className="row t-body c-g4" style={{ gap: 6, marginTop: 6 }}><CalendarDays size={18} strokeWidth={1.5} color="#3a3a3a" /><span className="num">{fmtRange(trip.startDate, trip.endDate)}</span></span>
            <span className="row t-body c-g4" style={{ gap: 6, marginTop: 6 }}><MapPin size={18} strokeWidth={1.5} color="#3a3a3a" />{trip.origin} → {trip.destination}</span>
            <span className="t-body c-g4" style={{ marginTop: 12 }}>이동수단 : {transportLabel(trip.transport)}</span>
            <span className="t-body c-g4">테마 : {trip.themes.map(themeLabel).join(', ')}</span>
          </div>
        </div>

        <div className="sec-t" style={{ marginTop: 34 }}>
          <h2>날짜별 짐 기록</h2>
          {snaps.length > 0 && <button className="chip" style={{ height: 30 }} aria-expanded={expand} onClick={() => setExpand(!expand)}>{expand ? '접기' : '모두 펼치기'}</button>}
        </div>
        <div className="pad">
          {snaps.length === 0 ? (
            <p className="t-cap c-g4">저장된 날짜별 기록이 없어요.</p>
          ) : (
            <div className="trend">
              <div className="row" style={{ justifyContent: 'space-around', alignItems: 'flex-start' }}>
                <div className="col" style={{ alignItems: 'center', gap: 8 }}>
                  <span className="t-body c-g4">Day {first.dayIndex + 1}·출발</span>
                  <span className="bub"><b className="num">{total(first)}개</b><small className="num">{kg(first.totalWeightG / 1000)}</small></span>
                </div>
                <ArrowRight size={24} strokeWidth={1.5} style={{ marginTop: 52 }} />
                <div className="col" style={{ alignItems: 'center', gap: 8 }}>
                  <span className="t-body c-g4">Day {last.dayIndex + 1}·{last.dayIndex === n - 1 ? '도착' : '마지막 기록'}</span>
                  <span className="bub" style={{ background: first === last ? 'var(--g2)' : 'var(--lime)' }}><b className="num">{total(last)}개</b><small className="num">{kg(last.totalWeightG / 1000)}</small></span>
                </div>
              </div>
              <button className="btn white block" style={{ marginTop: 16, fontSize: 14 }} onClick={() => nav.push({ name: 'compare', tripId })}>자세히 비교하기</button>
            </div>
          )}
          {expand && (
            <div className="daygrid">
              {Array.from({ length: n }, (_, i) => {
                const s = cnt(i);
                if (!s) return null;
                const prev = snaps.filter((x) => x.dayIndex < i).pop();
                const delta = prev ? total(s) - total(prev) : 0;
                return (
                  <button key={i} className="card daycard" onClick={() => nav.push({ name: 'compare', tripId, day: i })}>
                    <CaseMini s={sc} placements={s.placements} items={db.items} />
                    <span className="row between" style={{ marginTop: 8 }}>
                      <b className="t-h3">Day {i + 1}</b>
                      {i === first.dayIndex ? <Tag>출발</Tag> : delta < 0 ? <Tag tone="wrong">− {-delta}개</Tag> : delta > 0 ? <Tag tone="right">+ {delta}개</Tag> : <Tag tone="g">같음</Tag>}
                    </span>
                    <span className="t-cap c-g3 num">{fmtDot(addDays(trip.startDate, i)).replace(/\./g, '. ')}</span>
                    <span className="t-body num" style={{ marginTop: 4 }}>{kg(s.totalWeightG / 1000)}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="sec-t" style={{ marginTop: 34 }}><h2>여행 날짜별 사진첩</h2></div>
        <ChipRow activeKey={photoDay}>
          {Array.from({ length: n }, (_, i) => <Chip key={i} on={photoDay === i} onClick={() => setPhotoDay(i)}>DAY {i + 1}{trip.photos[i]?.length ? ` · ${trip.photos[i].length}` : ''}</Chip>)}
        </ChipRow>
        <div className="pad photos" style={{ marginTop: 16 }}>
          {(trip.photos[photoDay] ?? []).map((src, k) => (
            <div key={k} className="ph">
              <img src={src} alt={`DAY ${photoDay + 1} 사진 ${k + 1}`} />
              <button className="phx" aria-label="사진 삭제" onClick={() => patch({ photos: { ...trip.photos, [photoDay]: trip.photos[photoDay].filter((_, j) => j !== k) } })}><X size={14} /></button>
            </div>
          ))}
          <button className="ph add" disabled={busy} onClick={() => pickPhoto((d) => patch({ photos: { ...trip.photos, [photoDay]: [...(trip.photos[photoDay] ?? []), d] } }))}>
            <span className="pl">{busy ? <span className="spin" /> : <Plus size={24} strokeWidth={1.6} />}</span>
            <span className="t-cap c-g4" style={{ textAlign: 'center', lineHeight: 1.4 }}>버튼을 눌러 사진을<br />추가해요.</span>
          </button>
        </div>
        <p className="t-cap c-g4 pad" style={{ marginTop: 10 }}>사진은 이 기기에만 저장돼요.</p>
      </div>

      <Sheet open={more} onClose={() => setMore(false)}>
        <button className="other" style={{ paddingLeft: 4 }} onClick={() => { setMore(false); patch({ status: 'planned', completedAt: undefined }); nav.reset({ name: 'home' }); setTimeout(() => nav.push({ name: 'pack', tripId }), 30); nav.toast('완료를 취소했어요. 이어서 짐을 싸 보세요'); }}>
          <span className="lic"><RotateCcw size={24} strokeWidth={1.6} />완료 취소하고 다시 짐 싸러 가기</span>
        </button>
        <button className="other" style={{ paddingLeft: 4 }} onClick={() => { setMore(false); nav.push({ name: 'newtrip', copyFrom: tripId }); }}>
          <span className="lic"><Copy size={24} strokeWidth={1.6} />이 준비물로 새 여행 만들기</span>
        </button>
        {trip.coverImage && (
          <button className="other" style={{ paddingLeft: 4 }} onClick={() => { setMore(false); patch({ coverImage: undefined }); }}>
            <span className="lic"><ImageIc size={24} strokeWidth={1.6} />대표 이미지 기본으로 되돌리기</span>
          </button>
        )}
        <button className="other" style={{ paddingLeft: 4, borderBottom: 0 }} onClick={() => { setMore(false); setAskDel(true); }}>
          <span className="lic"><Trash2 size={24} strokeWidth={1.6} />여행 기록 삭제</span>
        </button>
      </Sheet>
      <Dialog open={askDel} onClose={() => setAskDel(false)} title="여행 기록을 삭제할까요?" body="캐리어, 날짜별 짐 기록, 사진이 모두 사라지고 되돌릴 수 없어요." actions={<>
        <Btn kind="danger" onClick={() => { update((d) => deleteTrip(d, tripId)); setAskDel(false); nav.back(); nav.toast('여행 기록을 삭제했어요'); }}>삭제</Btn>
        <Btn kind="secondary" onClick={() => setAskDel(false)}>취소</Btn>
      </>} />
    </>
  );
}

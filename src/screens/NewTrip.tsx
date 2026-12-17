import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Plane, TrainFront, Bus, Car, Ship, MoreHorizontal, PenLine } from 'lucide-react';
import { useStore, fmtISO, fmtDot, tripDays, todayStr, uid, tripById, WD, parseISO } from '../store';
import { useNav, Nav, Stepper, Btn, Dropdown, TextInput, Dialog, type Opt, LoopVideo, Toggle } from '../ui';
import { CATALOG, CITIES, THEMES, TRANSPORTS, recommend, transportLabel, themeLabel } from '../data';
import { IMG, themeIcon } from '../assets';
import type { Theme, Transport, Trip } from '../types';

export const TRANSPORT_ICON: Record<Transport, typeof Plane> = { plane: Plane, train: TrainFront, bus: Bus, car: Car, ship: Ship, etc: MoreHorizontal };
const CITY_OPTS: Opt[] = [
  ...CITIES.filter((c) => !c.intl).map((c) => ({ value: c.name, label: c.name, group: '국내' })),
  ...CITIES.filter((c) => c.intl).map((c) => ({ value: c.name, label: `${c.name} · ${c.country}`, group: '해외' })),
];
const dotDate = (s: string) => fmtDot(s).replace(/\./g, '. ');

export function Calendar({ start, end, onPick }: { start?: string; end?: string; onPick: (s?: string, e?: string) => void }) {
  const base = start ? parseISO(start) : new Date();
  const [ym, setYm] = useState({ y: base.getFullYear(), m: base.getMonth() });
  const first = new Date(ym.y, ym.m, 1);
  const n = new Date(ym.y, ym.m + 1, 0).getDate();
  const today = todayStr();
  const cells: (string | null)[] = [...Array(first.getDay()).fill(null), ...Array.from({ length: n }, (_, i) => fmtISO(new Date(ym.y, ym.m, i + 1)))];
  const mv = (d: number) => setYm(({ y, m }) => (m + d < 0 ? { y: y - 1, m: 11 } : m + d > 11 ? { y: y + 1, m: 0 } : { y, m: m + d }));
  const pick = (d: string) => {
    // 종료일이 시작일보다 빠르면 새 시작일로 처리
    if (!start || end || d < start) onPick(d, undefined);
    else onPick(start, d);
  };
  return (
    <div className="cal">
      <div className="row between">
        <span className="cal-m num">{ym.y}년 {ym.m + 1}월</span>
        <span className="row" style={{ gap: 0 }}>
          <button className="icbtn" style={{ width: 36, height: 36 }} aria-label="이전 달" onClick={() => mv(-1)}><ChevronLeft size={22} strokeWidth={1.6} /></button>
          <button className="icbtn" style={{ width: 36, height: 36 }} aria-label="다음 달" onClick={() => mv(1)}><ChevronRight size={22} strokeWidth={1.6} /></button>
        </span>
      </div>
      <div className="cal-g wd">{WD.map((w) => <span key={w}>{w}</span>)}</div>
      <div className="cal-g">
        {cells.map((d, i) => {
          if (!d) return <span key={'e' + i} />;
          const sel = d === start || d === end || (start && end && d > start && d < end);
          return (
            <button key={d} className={`cal-d ${sel ? 'on' : ''} ${d < today ? 'past' : ''} ${d === today ? 'today' : ''}`} aria-pressed={!!sel} aria-label={`${d}${d === today ? ' 오늘' : ''}`} onClick={() => pick(d)}>
              {Number(d.slice(8))}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface Draft {
  reminder: boolean;
  transport?: Transport;
  origin: string;
  destination: string;
  start?: string;
  end?: string;
  themes: Theme[];
  name: string;
  nameTouched: boolean;
}

export function NewTrip({ copyFrom }: { copyFrom?: string }) {
  const { db, update } = useStore();
  const nav = useNav();
  const src = tripById(db, copyFrom);
  const [step, setStep] = useState(0);
  const [askClose, setAskClose] = useState(false);
  const [tried, setTried] = useState(false);
  const [d, setD] = useState<Draft>({ transport: src?.transport, origin: src?.origin ?? '서울', destination: '', themes: src?.themes ?? [], name: '', nameTouched: false, reminder: true });
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));
  useEffect(() => {
    if (!d.nameTouched) set({ name: d.destination ? `${d.destination} 여행` : '' });
  }, [d.destination]);
  useEffect(() => setTried(false), [step]);

  const days = d.start && d.end ? tripDays({ startDate: d.start, endDate: d.end }) : 0;
  const ok = [!!d.transport, !!(d.origin.trim() && d.destination.trim() && d.start && d.end), d.themes.length > 0, !!d.name.trim()][step];
  const missing = ['이동 수단을 골라 주세요.', !d.origin.trim() || !d.destination.trim() ? '출발지와 도착지를 골라 주세요.' : !d.start ? '출발일을 눌러 주세요.' : '귀국일을 눌러 주세요.', '테마를 하나 이상 골라 주세요.', '여행 이름을 작성해 주세요.'][step];

  const create = () => {
    const id = uid('tr_');
    const month = parseISO(d.start!).getMonth() + 1;
    let checklist: Trip['checklist'] = recommend({ themes: d.themes, transport: d.transport!, days, month, dest: d.destination }).map((r) => ({ key: r.key, label: CATALOG.find((c) => c.key === r.key)!.name, checked: false, source: 'recommend' as const }));
    let itemIds: string[] = [];
    let items = db.items;
    if (src) {
      for (const c of src.checklist) if (!checklist.some((x) => x.key === c.key)) checklist.push({ ...c, checked: false, source: 'copied' });
      // 지난 여행의 물건은 새 여행용으로 복사 (독립 관리)
      const copies = src.itemIds.map((iid) => db.items.find((i) => i.id === iid)).filter(Boolean).map((i) => ({ ...i!, id: uid('it_'), createdAt: Date.now(), sample: undefined }));
      itemIds = copies.map((c) => c.id);
      items = [...items, ...copies];
      const keys = new Set(copies.map((c) => c.catalogKey));
      checklist = checklist.map((c) => ({ ...c, checked: keys.has(c.key) }));
    }
    const trip: Trip = { id, name: d.name.trim(), origin: d.origin.trim(), destination: d.destination.trim(), startDate: d.start!, endDate: d.end!, transport: d.transport!, themes: d.themes, status: 'planned', reminder: d.reminder, itemIds, checklist, photos: {}, createdAt: Date.now() };
    update((db0) => ({ ...db0, items, trips: [...db0.trips, trip] }));
    nav.replace({ name: 'loading', tripId: id });
  };
  const next = () => {
    if (!ok) return setTried(true);
    step < 3 ? setStep(step + 1) : create();
  };
  const dirty = !!(d.transport || d.destination || d.start || d.themes.length);

  return (
    <>
      <Nav title={src ? '지난 준비물로 새 여행' : '새로운 여행'} left="close" onLeft={() => (dirty ? setAskClose(true) : nav.back())} />
      <Stepper cur={step} />
      <div className="scroll" style={{ padding: '24px 20px 20px' }}>
        <div className="box nt-box">
          {step === 0 && (
            <>
              <p className="nt-q">여행은 어떻게 가시나요?</p>
              <div className="col" style={{ gap: 14 }} role="radiogroup">
                {TRANSPORTS.map((t) => {
                  const Ic = TRANSPORT_ICON[t.key];
                  return (
                    <button key={t.key} role="radio" aria-checked={d.transport === t.key} className={`ttile ${d.transport === t.key ? 'on' : ''}`} onClick={() => set({ transport: t.key })}>
                      <Ic size={22} strokeWidth={1.5} />
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {step === 1 && (
            <>
              <p className="nt-q">여행 정보를 입력해 주세요</p>
              <div className="row" style={{ gap: 20, alignItems: 'flex-start' }}>
                <div className="field grow"><span className="lb" style={{ textAlign: 'center' }}>출발지</span><Dropdown value={d.origin} placeholder="출발지 선택" options={CITY_OPTS} allowCustom onChange={(v) => set({ origin: v })} /></div>
                <div className="field grow"><span className="lb" style={{ textAlign: 'center' }}>도착지</span><Dropdown value={d.destination} placeholder="도착지 선택" options={CITY_OPTS} allowCustom onChange={(v) => set({ destination: v })} /></div>
              </div>
              <Calendar start={d.start} end={d.end} onPick={(s, e) => set({ start: s, end: e })} />
              <p className="hint" style={{ margin: '4px 0 12px' }}>출발일과 귀국일을 차례로 눌러주세요.</p>
              <div className="nt-sum">
                <span className="num">{d.start ? dotDate(d.start) : '출발일'} ~ {d.end ? dotDate(d.end) : '귀국일'}</span>
                <span className="num">{days ? `${days - 1}박 ${days}일` : ''}</span>
              </div>
            </>
          )}
          {step === 2 && (
            <>
              <p className="nt-q" style={{ marginBottom: 6 }}>여행 테마를 골라주세요</p>
              <p className="hint" style={{ marginBottom: 20, lineHeight: 1.5 }}>여러 개 선택할 수 있어요.<br />테마에 맞는 준비물을 추천해 드려요.</p>
              <div className="nt-themes" role="group" aria-label="여행 테마">
                {THEMES.map((t) => {
                  const on = d.themes.includes(t.key);
                  return (
                    <button key={t.key} aria-pressed={on} className={`theme lg ${on ? 'on' : ''}`} onClick={() => set({ themes: on ? d.themes.filter((x) => x !== t.key) : [...d.themes, t.key] })}>
                      <span className="c"><img src={themeIcon(t.key)} alt="" /></span>
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <p className="nt-q">여행 이름</p>
              <TextInput value={d.name} placeholder="여행 이름을 작성해 주세요" maxLength={20} err={tried && !d.name.trim()} onChange={(v) => set({ name: v, nameTouched: true })} />
              <p className="hint" style={{ marginTop: 8 }}>도착지로 자동으로 지었어요. 자유롭게 바꿔도 돼요.</p>
            </>
          )}
        </div>
        {step === 3 && (
          <div className="box nt-info">
            {[
              ['여행기간', `${dotDate(d.start!).slice(2)} ~ ${dotDate(d.end!).slice(2)} (${days - 1}박 ${days}일)`, 1, true],
              ['출발·도착', `${d.origin} → ${d.destination}`, 1, false],
              ['이동수단', transportLabel(d.transport!), 0, false],
              ['여행 테마', d.themes.map(themeLabel).join(', '), 2, false],
            ].map(([k, v, s, u]) => (
              <div key={k as string} className="nt-row">
                <span className="t-cap c-g4">{k}</span>
                <b className="t-h6" style={{ textDecoration: u ? 'underline' : undefined, lineHeight: 1.45, wordBreak: 'keep-all' }}>{v}</b>
                <button className="icbtn" style={{ width: 32, height: 32 }} aria-label={`${k} 수정`} onClick={() => setStep(s as number)}>
                  <PenLine size={18} strokeWidth={1.6} />
                </button>
              </div>
            ))}
            <div className="nt-row nt-noti">
              <span className="t-cap c-g4">알림 설정</span>
              <span className="col" style={{ alignItems: 'center', gap: 2 }}>
                <b className="t-h6">{d.reminder ? '알림 받기' : '알림 끔'}</b>
                <small className="t-cap c-g4" style={{ textAlign: 'center', wordBreak: 'keep-all' }}>출발 하루 전 · 마지막 날 짐 확인</small>
              </span>
              <Toggle on={d.reminder} label="이 여행 알림 받기" onChange={(v) => set({ reminder: v })} />
            </div>
            {d.reminder && !db.user.settings.notifications && (
              <p className="t-cap c-g4" style={{ margin: '0 0 10px', textAlign: 'center', wordBreak: 'keep-all' }}>전체 알림이 꺼져 있어 지금은 알림이 오지 않아요. 설정에서 켤 수 있어요.</p>
            )}
          </div>
        )}
        {src && step === 0 && <p className="hint" style={{ marginTop: 14 }}>‘{src.name}’의 물건 {src.itemIds.length}개와 체크리스트를 새 여행으로 복사해요.</p>}
      </div>
      <div className="foot cap">
        {tried && !ok && <p className="errmsg" style={{ textAlign: 'center' }} role="alert">{missing}</p>}
        {step === 3 && !tried && <p className="hint">위 정보가 맞으면 완료를 눌러주세요.</p>}
        <div className="row" style={{ gap: 10 }}>
          {step > 0 && <Btn kind="secondary" className="prev" onClick={() => setStep(step - 1)}>이전</Btn>}
          <Btn kind="primary" className="grow" aria-disabled={!ok} style={!ok ? { background: 'var(--g2)' } : undefined} onClick={next}>
            {step < 3 ? '다음' : '여행 생성 완료'}
          </Btn>
        </div>
      </div>
      <Dialog
        open={askClose}
        onClose={() => setAskClose(false)}
        title="여행 등록을 그만할까요?"
        body="지금까지 입력한 내용은 저장되지 않아요."
        actions={
          <>
            <Btn kind="primary" onClick={() => { setAskClose(false); nav.back(); }}>그만하기</Btn>
            <Btn kind="secondary" onClick={() => setAskClose(false)}>계속 작성하기</Btn>
          </>
        }
      />
    </>
  );
}

export function Loading({ tripId }: { tripId: string }) {
  const nav = useNav();
  useEffect(() => {
    const t = setTimeout(() => nav.replace({ name: 'suitcase', tripId, fromWizard: true }), 1400);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="loading">
      <LoopVideo className="loading-bg" src={IMG.loadingVideo} poster={IMG.loadingPoster} />
      <div className="loading-c" role="status">
        <img className="loading-sp" src={IMG.spinner} alt="" width={72} height={72} />
        <p className="t-h3b" style={{ margin: '22px 0 6px' }}>잠시만 기다려주세요.</p>
        <p className="t-body" style={{ margin: 0 }}>짐싸기 도우미 꾹꾹이 준비중이에요.</p>
      </div>
    </div>
  );
}

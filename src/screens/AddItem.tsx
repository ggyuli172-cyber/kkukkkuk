import { useState } from 'react';
import { Camera, Check, ImagePlus, Loader2, Search, X, Cpu, Sun, Square, Hand } from 'lucide-react';
import { useStore, tripById, addItemToTrip, uid } from '../store';
import { useNav, Nav, Btn, Chip, ChipRow, NumInput, TextInput, Dropdown, Note, HScroll } from '../ui';
import { ItemArt, ShapeArt } from '../illus';
import { CATALOG, CATEGORIES, catLabel, type CatalogItem } from '../data';
import { downscale, removeBackground, tryClip } from '../imaging';
import { getPhoto, PhotoError, isNative } from '../platform';
import { volumeOf } from '../packing';
import type { Category, Item } from '../types';

type StepState = 'wait' | 'run' | 'done' | 'skip' | 'fail';
const STEP_LABELS = ['이미지 불러오기', '배경 자동 제거 (색상 기반)', '물건 종류 인식 (AI, 선택)', '여행용 카테고리 분류', '기본 정보 추천', '확인하고 수정하기'];

interface Form { name: string; category: Category; catalogKey?: string; qty: number; weightG: number | null; w: number | null; h: number | null; d: number | null; liquidMl: number | null; measured: boolean }
const fromCatalog = (c: CatalogItem, q = 1): Form => ({ name: c.name, category: c.category, catalogKey: c.key, qty: q, weightG: c.weightG, w: c.dim.w, h: c.dim.h, d: c.dim.d, liquidMl: c.liquidMl ?? null, measured: false });
const blank = (name = ''): Form => ({ name, category: 'belongings', qty: 1, weightG: 100, w: 10, h: 10, d: 5, liquidMl: null, measured: false });

export function AddItem({ tripId, mode }: { tripId: string; mode: 'camera' | 'album' | 'library' | 'manual' }) {
  const { db, update } = useStore();
  const nav = useNav();
  const trip = tripById(db, tripId);
  const [steps, setSteps] = useState<StepState[]>(STEP_LABELS.map(() => 'wait'));
  const [phase, setPhase] = useState<'pick' | 'analyze' | 'form'>('pick');
  const [orig, setOrig] = useState<string>();
  const [cut, setCut] = useState<string>();
  const [color, setColor] = useState<string>();
  const [tol, setTol] = useState(38);
  const [useCut, setUseCut] = useState(true);
  const [err, setErr] = useState<{ msg: string; denied?: boolean }>();
  const [bgErr, setBgErr] = useState<string>();
  const [ai, setAi] = useState<{ state: 'off' | 'run' | 'fail' | 'ok'; top?: { key: string; score: number }[] }>({ state: 'off' });
  const [form, setForm] = useState<Form>(blank());
  const [tried, setTried] = useState(false);
  const [q, setQ] = useState('');
  const [mcat, setMcat] = useState<Category | 'all'>('all');
  const [custom, setCustom] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!trip) return <Nav title="여행을 찾을 수 없어요" />;
  const setStep = (i: number, s: StepState) => setSteps((x) => x.map((v, k) => (k === i ? s : v)));
  const setF = (p: Partial<Form>) => setForm((f) => ({ ...f, ...p }));

  const runBg = async (src: string, t: number) => {
    setStep(1, 'run');
    setBgErr(undefined);
    try {
      const r = await removeBackground(src, t);
      setCut(r.cutout);
      setColor(r.color);
      setUseCut(true);
      setStep(1, 'done');
    } catch (e) {
      setCut(undefined);
      setUseCut(false);
      setBgErr(`${(e as Error).message}. 원본 사진으로 등록할 수 있어요.`);
      setStep(1, 'fail');
    }
  };

  const take = async (src: 'camera' | 'album') => {
    setErr(undefined);
    setBusy(true);
    try {
      const raw = await getPhoto(src);
      setBusy(false);
      if (!raw) return;
      if (!raw.startsWith('data:image')) return setErr({ msg: '이미지 파일만 등록할 수 있어요. (JPG, PNG, WEBP)' });
      setPhase('analyze');
      setSteps(STEP_LABELS.map(() => 'wait'));
      setStep(0, 'run');
      const small = await downscale(raw, 720);
      setOrig(small);
      setStep(0, 'done');
      await runBg(small, tol);
      setStep(2, 'skip');
      setStep(3, 'run');
      setTimeout(() => { setStep(3, 'done'); setStep(4, 'done'); setStep(5, 'run'); setPhase('form'); }, 300);
    } catch (e) {
      setBusy(false);
      if (e instanceof PhotoError) setErr({ msg: e.message, denied: e.code === 'denied' });
      else setErr({ msg: (e as Error).message || '사진을 불러오지 못했어요' });
      setPhase('pick');
    }
  };

  const runAi = async () => {
    if (!orig) return;
    setAi({ state: 'run' });
    setStep(2, 'run');
    try {
      const top = await tryClip(orig);
      if (!top.length) throw new Error();
      setAi({ state: 'ok', top });
      setStep(2, 'done');
      const c = CATALOG.find((x) => x.key === top[0].key);
      if (c) setForm((f) => ({ ...fromCatalog(c, f.qty), name: f.name || c.name }));
    } catch {
      setAi({ state: 'fail' });
      setStep(2, 'fail');
    }
  };

  const valid = !!form.name.trim() && !!form.w && !!form.h && !!form.d && form.weightG !== null;
  const register = () => {
    if (!valid) return setTried(true);
    const it: Item = {
      id: uid('it_'), name: form.name.trim(), category: form.category, catalogKey: form.catalogKey, originalImage: orig, cutoutImage: useCut ? cut : undefined,
      weightG: form.weightG!, dim: { w: form.w!, h: form.h!, d: form.d! }, volumeCm3: Math.round(form.w! * form.h! * form.d!), liquidMl: form.liquidMl ?? undefined,
      estimated: !form.measured, color: color ?? CATALOG.find((c) => c.key === form.catalogKey)?.color, qty: form.qty, createdAt: Date.now(),
    };
    update((d) => {
      const nd = addItemToTrip(d, tripId, it);
      return form.catalogKey ? { ...nd, trips: nd.trips.map((t) => (t.id === tripId ? { ...t, checklist: t.checklist.map((c) => (c.key === form.catalogKey ? { ...c, checked: true } : c)) } : t)) } : nd;
    });
    nav.back();
    nav.toast(`${it.name} 등록 완료! 아직 담지 않은 물건에서 캐리어로 옮겨 주세요`);
  };

  const candidates = ai.state === 'ok' && ai.top ? ai.top.map((t) => CATALOG.find((c) => c.key === t.key)!).filter(Boolean) : CATALOG.filter((c) => c.category === form.category).slice(0, 10);

  // ---------- 기존 물건 불러오기 ----------
  if (mode === 'library') {
    const mine = new Set(trip.itemIds);
    const norm = (s: string) => s.replace(/\s/g, '').toLowerCase();
    const seen = new Set<string>();
    const list = db.items.filter((i) => !mine.has(i.id) && (!q || norm(i.name + catLabel(i.category)).includes(norm(q)))).filter((i) => {
      const k = i.name + (i.cutoutImage ?? i.originalImage ?? '').slice(-40);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    return (
      <>
        <Nav title="기존 물건 불러오기" />
        <div className="pad" style={{ paddingBottom: 10 }}>
          <label className="inp"><Search size={18} color="#727272" /><input value={q} placeholder="물건 이름으로 검색" onChange={(e) => setQ(e.target.value)} />{q && <button aria-label="검색어 지우기" onClick={() => setQ('')}><X size={16} /></button>}</label>
        </div>
        <div className="scroll pad">
          {list.length === 0 ? (
            <div className="empty"><h3>{q ? '검색 결과가 없어요' : '불러올 물건이 없어요'}</h3><p>다른 여행에서 등록한 물건이 여기에 모여요.</p><Btn kind="secondary" onClick={() => nav.replace({ name: 'additem', tripId, mode: 'manual' })}>수동 등록하기</Btn></div>
          ) : (
            list.map((i) => (
              <button key={i.id} className="other" style={{ height: 64, paddingLeft: 4 }} onClick={() => {
                update((d) => addItemToTrip(d, tripId, { ...i, id: uid('it_'), createdAt: Date.now(), sample: undefined }));
                nav.toast(`${i.name}을(를) 불러왔어요`);
              }}>
                <span className="lic"><span className="thumb"><ItemArt item={i} size={36} /></span><span className="col" style={{ minWidth: 0 }}><b className="t-h6 ell">{i.name}</b><span className="t-cap c-g4">{catLabel(i.category)} · {i.weightG}g</span></span></span>
                <span className="tag lime">불러오기</span>
              </button>
            ))
          )}
          <p className="t-cap c-g4" style={{ margin: '14px 0 30px' }}>불러온 물건은 이 여행용으로 복사돼요. 수정해도 다른 여행에는 영향이 없어요.</p>
        </div>
        <div className="foot"><Btn kind="primary" block onClick={nav.back}>완료</Btn></div>
      </>
    );
  }

  // ---------- 수동 등록: 물건 데이터베이스 ----------
  if (mode === 'manual' && phase === 'pick') {
    const norm = (s: string) => s.replace(/\s/g, '').toLowerCase();
    const list = CATALOG.filter((c) => (mcat === 'all' || c.category === mcat) && (!q || norm(c.name + (c.aliases ?? []).join('') + catLabel(c.category)).includes(norm(q))));
    return (
      <>
        <Nav title="사진 없이 등록" />
        <div className="pad" style={{ paddingBottom: 10 }}>
          <label className="inp"><Search size={18} color="#727272" /><input value={q} placeholder="예: 선크림, 충전기" onChange={(e) => setQ(e.target.value)} />{q && <button aria-label="검색어 지우기" onClick={() => setQ('')}><X size={16} /></button>}</label>
        </div>
        <ChipRow activeKey={mcat}>
          <Chip on={mcat === 'all'} onClick={() => setMcat('all')}>전체</Chip>
          {CATEGORIES.map((c) => <Chip key={c.key} on={mcat === c.key} onClick={() => setMcat(c.key)}>{c.label}</Chip>)}
        </ChipRow>
        <div className="scroll pad" style={{ paddingTop: 8 }}>
          {list.map((c) => (
            <button key={c.key} className="other" style={{ height: 60, paddingLeft: 4 }} onClick={() => { setForm(fromCatalog(c)); setPhase('form'); }}>
              <span className="lic"><span className="thumb"><ShapeArt shape={c.shape} color={c.color} size={34} /></span><span className="col"><b className="t-h6">{c.name}</b><span className="t-cap c-g4">{catLabel(c.category)} · 약 {c.weightG}g</span></span></span>
            </button>
          ))}
          {list.length === 0 && <p className="t-cap c-g4" style={{ padding: '20px 0' }}>‘{q}’에 맞는 물건이 데이터베이스에 없어요.</p>}
          <Btn kind="outline" block style={{ margin: '16px 0 30px' }} onClick={() => { setForm(blank(q)); setCustom(true); setPhase('form'); }}>목록에 없어요 · 직접 입력하기</Btn>
        </div>
      </>
    );
  }

  return (
    <>
      <Nav title={phase === 'form' ? '물건 정보 확인' : mode === 'camera' ? '물건 촬영' : '사진 불러오기'} />
      <div className="scroll pad col" style={{ gap: 16, paddingTop: 8, paddingBottom: 24 }}>
        {phase === 'pick' && (
          <>
            {mode === 'camera' ? (
              <div className="camguide">
                <div className="frame">물건 <b>한 개</b>를<br />이 안에 맞춰 찍어 주세요</div>
                <span className="cg-cap">단색 바닥 · 밝은 곳 · 그림자 적게</span>
              </div>
            ) : (
              <div className="box empty" style={{ border: '1.5px dashed var(--g2)', boxShadow: 'none', padding: '50px 20px' }}>
                <ImagePlus size={40} strokeWidth={1.3} color="#727272" />
                <h3>사진을 골라 주세요</h3>
                <p>물건 한 개가 크게 나온 사진이 좋아요.</p>
              </div>
            )}
            <div className="grid3">
              {[{ ic: <Square size={18} />, t: '단색 배경' }, { ic: <Sun size={18} />, t: '밝은 곳' }, { ic: <Hand size={18} />, t: '한 번에 한 개' }].map((x) => (
                <div key={x.t} className="tipcard">{x.ic}<span>{x.t}</span></div>
              ))}
            </div>
            {err && (
              <Note tone="err">
                {err.msg}
                {err.denied && <><br />{isNative() ? '휴대폰 설정 > 애플리케이션 > 꾹꾹 > 권한에서 허용할 수 있어요.' : '브라우저 주소창의 권한 설정에서 허용할 수 있어요.'} 대신 수동으로 등록해도 돼요.</>}
              </Note>
            )}
            {mode === 'camera' && !isNative() && <p className="t-cap c-g4" style={{ margin: 0, lineHeight: 1.5 }}>카메라를 바로 열 수 없는 환경(PC 등)에서는 사진 선택 창이 열려요.</p>}
          </>
        )}

        {phase !== 'pick' && (
          <div className="box" style={{ padding: '16px 18px' }}>
            <div className="row between"><b className="t-h6">자동 분석</b><span className="tag g">기기 안에서 처리</span></div>
            {STEP_LABELS.map((l, i) => (
              <div key={l} className={`astep ${steps[i]}`}>
                <span className="ic">{steps[i] === 'done' ? <Check size={13} /> : steps[i] === 'run' ? <Loader2 size={13} className="rot" /> : steps[i] === 'fail' ? <X size={13} /> : steps[i] === 'skip' ? '–' : i + 1}</span>
                <span className="grow">{l}</span>
                {i === 2 && steps[i] === 'skip' && <span className="t-cap c-g4">꺼짐</span>}
                {i === 2 && steps[i] === 'fail' && <span className="t-cap" style={{ color: 'var(--wrong)' }}>사용 불가</span>}
              </div>
            ))}
          </div>
        )}

        {phase === 'form' && (
          <>
            {orig && (
              <div className="box col" style={{ padding: 16, gap: 12 }}>
                <div className={useCut && cut ? 'checker' : ''} style={{ height: 210, borderRadius: 8, display: 'grid', placeItems: 'center', overflow: 'hidden', background: useCut && cut ? undefined : 'var(--g1)' }}>
                  <img src={useCut && cut ? cut : orig} alt="등록할 물건" style={{ maxWidth: '90%', maxHeight: 190, objectFit: 'contain' }} />
                </div>
                <div className="row" style={{ gap: 8 }}>
                  <Chip className="grow" on={!!(useCut && cut)} disabled={!cut} onClick={() => setUseCut(true)}>배경 제거 이미지</Chip>
                  <Chip className="grow" on={!useCut || !cut} onClick={() => setUseCut(false)}>원본</Chip>
                </div>
                {bgErr && <Note tone="warn">{bgErr}</Note>}
                <label className="field">
                  <span className="lb">배경 제거 강도 {tol}</span>
                  <input type="range" min={12} max={90} value={tol} onChange={(e) => setTol(Number(e.target.value))} onPointerUp={() => runBg(orig, tol)} onKeyUp={() => runBg(orig, tol)} />
                </label>
                <p className="t-cap c-g4" style={{ margin: 0, lineHeight: 1.5 }}>사진 가장자리 색을 배경으로 보고 지우는 간이 방식이에요(AI 아님). 단색 배경에서 가장 잘 동작해요.</p>
                {color && <p className="row t-cap" style={{ margin: 0 }}><i style={{ width: 16, height: 16, borderRadius: 4, background: color, boxShadow: 'inset 0 0 0 1px #0002' }} />대표 색상 <span className="num c-g4">{color}</span></p>}
              </div>
            )}
            {orig && (
              <div className="box col" style={{ padding: 16, gap: 10 }}>
                <div className="row between"><b className="t-h6 row" style={{ gap: 6 }}><Cpu size={16} />AI 물건 인식</b><span className="tag g">{ai.state === 'ok' ? '사용됨' : ai.state === 'fail' ? '사용 불가' : ai.state === 'run' ? '불러오는 중' : '꺼짐'}</span></div>
                {ai.state === 'off' && <><p className="t-cap c-g4" style={{ margin: 0, lineHeight: 1.5 }}>CLIP 모델(약 90MB 이상)을 내려받아 기기 안에서 인식해요. 데이터를 많이 쓰고, 인터넷이 없거나 외부 접속이 막힌 환경에서는 동작하지 않아요.</p><Btn kind="outline" className="sm" onClick={runAi}>AI 인식 시도하기</Btn></>}
                {ai.state === 'run' && <p className="row t-cap c-g4" style={{ margin: 0 }}><Loader2 size={14} className="rot" /> 모델을 내려받는 중이에요…</p>}
                {ai.state === 'fail' && <Note tone="warn">AI 모델을 불러오지 못했어요. 인터넷 연결이나 기기 성능을 확인해 주세요. 아래 후보에서 직접 골라도 돼요.</Note>}
                {ai.state === 'ok' && ai.top && <p className="t-cap c-g4" style={{ margin: 0 }}>유사도 상위: {ai.top.map((t) => `${CATALOG.find((c) => c.key === t.key)?.name} ${Math.round(t.score * 100)}%`).join(' · ')} — 확인 후 고쳐 주세요.</p>}
              </div>
            )}
            <div className="box col" style={{ padding: '20px 18px', gap: 14 }}>
              <div className="row between"><b className="t-h3" style={{ fontWeight: 500 }}>물건 정보</b><span className="tag line">추정값 · 모두 수정 가능</span></div>
              <div className="field"><span className="lb">물건 이름 (필수)</span><TextInput value={form.name} placeholder="예: 파란 반팔 티셔츠" err={tried && !form.name.trim()} onChange={(v) => setF({ name: v })} /></div>
              <div className="field"><span className="lb">카테고리</span><Dropdown value={form.category} placeholder="카테고리 선택" options={CATEGORIES.map((c) => ({ value: c.key, label: c.label }))} onChange={(v) => setF({ category: v as Category })} /></div>
              {!custom && (
                <div className="field">
                  <span className="lb">{ai.state === 'ok' ? 'AI가 찾은 유사한 물건' : '유사한 물건 후보'} — 누르면 기본 정보를 채워요</span>
                  <HScroll wrapStyle={{ margin: '0 -20px' }}>
                    {candidates.map((c) => (
                      <Chip key={c.key} on={form.catalogKey === c.key} onClick={() => setForm((f) => ({ ...fromCatalog(c, f.qty), name: !f.name || f.name === CATALOG.find((x) => x.key === f.catalogKey)?.name ? c.name : f.name }))}>
                        <ShapeArt shape={c.shape} color={c.color} size={18} /> {c.name}
                      </Chip>
                    ))}
                  </HScroll>
                </div>
              )}
              <div className="grid2">
                <NumInput label="수량" unit="개" decimals={0} value={form.qty} onChange={(v) => setF({ qty: Math.max(1, v ?? 1) })} />
                <NumInput label="개당 예상 무게" unit="g" decimals={0} value={form.weightG} onChange={(v) => setF({ weightG: v })} />
              </div>
              <div className="grid3">
                <NumInput label="가로" unit="cm" value={form.w} onChange={(v) => setF({ w: v })} />
                <NumInput label="세로" unit="cm" value={form.h} onChange={(v) => setF({ h: v })} />
                <NumInput label="높이" unit="cm" value={form.d} onChange={(v) => setF({ d: v })} />
              </div>
              <div className="row between nt-sum" style={{ width: '100%' }}><span>예상 부피</span><b className="num">{((volumeOf({ dim: { w: form.w ?? 0, h: form.h ?? 0, d: form.d ?? 0 } })) / 1000).toFixed(2)}L</b></div>
              {(form.liquidMl !== null || ['toiletries', 'cosmetics'].includes(form.category)) && <NumInput label="내용물 용량 (액체·젤류)" unit="ml" decimals={0} value={form.liquidMl} onChange={(v) => setF({ liquidMl: v })} />}
              <label className="row t-body" style={{ gap: 10, minHeight: 40 }}>
                <input type="checkbox" checked={form.measured} onChange={(e) => setF({ measured: e.target.checked })} style={{ width: 20, height: 20, accentColor: '#131313' }} />
                무게와 크기를 직접 재서 입력했어요 (추정 표시 끄기)
              </label>
              <p className="t-cap c-g4" style={{ margin: 0, lineHeight: 1.5 }}>무게와 크기는 사진으로 측정한 값이 아니라 물건 데이터베이스의 일반적인 제품 기준 추정값이에요.</p>
              {tried && !valid && <p className="errmsg" role="alert">물건 이름과 무게, 가로·세로·높이를 입력해 주세요.</p>}
            </div>
          </>
        )}
      </div>
      <div className="foot">
        {phase === 'pick' && mode === 'camera' && (<><Btn kind="secondary" className="prev" onClick={() => take('album')}>앨범</Btn><Btn kind="primary" className="grow" loading={busy} onClick={() => take('camera')}><Camera size={18} />촬영하기</Btn></>)}
        {phase === 'pick' && mode === 'album' && (<><Btn kind="secondary" onClick={() => nav.replace({ name: 'additem', tripId, mode: 'manual' })}>수동 등록</Btn><Btn kind="primary" className="grow" loading={busy} onClick={() => take('album')}><ImagePlus size={18} />사진 선택</Btn></>)}
        {phase === 'analyze' && <Btn kind="primary" block loading>분석 중</Btn>}
        {phase === 'form' && <Btn kind="primary" block onClick={register}>물건 등록</Btn>}
      </div>
    </>
  );
}

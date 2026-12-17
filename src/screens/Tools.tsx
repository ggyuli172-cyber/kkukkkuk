import { useMemo, useState } from 'react';
import { ExternalLink, Search, Plus, Trash2, Info, X, AlertTriangle } from 'lucide-react';
import { useStore, tripById, suitcaseOf, snapshotsOf, tripDays, parseISO, addItemToTrip, derivedStatus } from '../store';
import { useNav, Nav, Btn, Chip, ChipRow, CheckRow, NumInput, Tag, kg, HScroll } from '../ui';
import { CATALOG, OFFICIAL_LINKS, REGULATIONS, REG_CATS, REG_CHECKED_AT, THEMES, TRANSPORTS, recommend, themeLabel, transportLabel } from '../data';
import { themeIcon } from '../assets';
import { itemFromCatalog } from '../sample';
import { openExternal } from '../platform';
import type { Theme, Transport } from '../types';

const MARK = { yes: { t: '가능', c: 'right' }, cond: { t: '조건부', c: 'w' }, no: { t: '불가', c: 'wrong' } } as const;

export function LinkRow({ label, url }: { label: string; url: string }) {
  return (
    <a
      href={url}
      className="linkrow"
      onClick={(e) => { e.preventDefault(); openExternal(url); }}
      title={url}
    >
      <span className="t-h6r ell" style={{ flex: '0 1 auto', minWidth: 60 }}>{label}</span>
      <span className="lk ell">{url.replace(/^https?:\/\//, '')}</span>
      <ExternalLink size={16} strokeWidth={1.6} style={{ flex: 'none' }} />
    </a>
  );
}

export function Regs() {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('전체');
  const norm = (s: string) => s.replace(/\s/g, '').toLowerCase();
  const list = REGULATIONS.filter((r) => (cat === '전체' || r.cat === cat) && (!q || norm(r.name + r.cat + r.keywords.join(' ') + r.condition).includes(norm(q))));
  return (
    <>
      <Nav title="기내 반입 가능 물품 조회" />
      <div className="pad" style={{ paddingTop: 14 }}>
        <label className="inp" style={{ borderRadius: 8 }}>
          <Search size={20} strokeWidth={1.6} color="#3a3a3a" />
          <input value={q} placeholder="물건 이름으로 검색 (예: 보조배터리)" onChange={(e) => setQ(e.target.value)} />
          {q && <button aria-label="검색어 지우기" onClick={() => setQ('')}><X size={18} color="#727272" /></button>}
        </label>
      </div>
      <div style={{ margin: '14px 0 4px' }}>
        <ChipRow activeKey={cat}>
          {['전체', ...REG_CATS].map((c) => <Chip key={c} role="tab" aria-selected={cat === c} on={cat === c} onClick={() => setCat(c)}>{c}</Chip>)}
        </ChipRow>
      </div>
      <div className="scroll pad col" style={{ gap: 18, paddingTop: 14, paddingBottom: 40 }}>
        {list.length === 0 && (
          <div className="empty"><h3>검색 결과가 없어요</h3><p>다른 이름으로 검색하거나 아래 공식 안내를 확인해 주세요.</p></div>
        )}
        {list.map((r) => (
          <div key={r.id} className="regcard">
            <b className="t-h3b" style={{ fontWeight: 500, fontSize: 17 }}>{r.name}</b>
            <div className="row" style={{ gap: 6, margin: '8px 0 14px' }}>
              <Tag tone={MARK[r.cabin].c as 'w'}>기내 {MARK[r.cabin].t}</Tag>
              <Tag tone={MARK[r.checked].c as 'w'}>위탁 {MARK[r.checked].t}</Tag>
            </div>
            <p className="t-cap c-g4" style={{ margin: '0 0 4px' }}>제한 조건</p>
            <p className="t-body" style={{ margin: 0, lineHeight: 1.55 }}>{r.condition}</p>
            {r.caution && (
              <>
                <p className="t-cap c-g4" style={{ margin: '10px 0 4px' }}>주의사항</p>
                <p className="t-body" style={{ margin: 0, lineHeight: 1.55 }}>{r.caution}</p>
              </>
            )}
          </div>
        ))}
        <div className="note warn"><AlertTriangle size={16} /><div><b>예시 데이터예요.</b> 실제 규정 데이터는 아직 연결되지 않았어요. 규정은 항공사·노선·출발 국가마다 달라요. 정확한 규정은 이용하는 항공사와 공항의 공식 안내를 꼭 확인해 주세요.</div></div>
        <div className="box" style={{ padding: '20px 18px 16px' }}>
          <b className="t-h3b">공식 정보 출처</b>
          <div className="col" style={{ marginTop: 10 }}>
            {OFFICIAL_LINKS.map((l) => <LinkRow key={l.url} label={l.label} url={l.url} />)}
          </div>
          <p className="t-cap c-g4" style={{ margin: '12px 0 0' }}>정보확인 기준일: {REG_CHECKED_AT}</p>
        </div>
      </div>
    </>
  );
}

interface Row { id: string; name: string; qty: number | null; g: number | null; itemId?: string }

export function Weight({ tripId }: { tripId?: string }) {
  const { db, update } = useStore();
  const nav = useNav();
  const trip = tripById(db, tripId);
  const sc = trip ? suitcaseOf(db, trip.id) : undefined;
  const last = trip ? snapshotsOf(db, trip.id).pop() : undefined;
  const [bagKg, setBagKg] = useState<number | null>(sc?.selfWeightKg ?? null);
  const [allow, setAllow] = useState<number | null>(sc?.allowanceKg ?? null);
  const [actual, setActual] = useState<number | null>(null);
  const [rows, setRows] = useState<Row[]>(() =>
    last && last.placements.length
      ? [...new Set(last.placements.map((p) => p.itemId))].map((iid) => {
          const it = db.items.find((i) => i.id === iid);
          const qty = last.placements.filter((x) => x.itemId === iid).reduce((a, x) => a + x.qty, 0);
          return { id: iid, name: it?.name ?? '물건', qty, g: it?.weightG ?? 0, itemId: iid };
        })
      : [{ id: 'r1', name: '', qty: 1, g: null }],
  );
  const itemsKg = rows.reduce((a, r) => a + (r.qty ?? 0) * (r.g ?? 0), 0) / 1000;
  const est = (bagKg ?? 0) + itemsKg;
  const total = actual ?? est;
  const pct = allow ? Math.round((total / allow) * 100) : 0;
  const diff = allow ? allow - total : 0;
  const setRow = (id: string, p: Partial<Row>) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...p } : r)));
  const changed = !!trip && (rows.some((r) => r.itemId && db.items.find((i) => i.id === r.itemId)?.weightG !== r.g) || (!!sc && (sc.selfWeightKg !== bagKg || sc.allowanceKg !== allow)));

  return (
    <>
      <Nav title="위탁 수하물 무게 예측" />
      <div className="scroll pad col" style={{ gap: 20, paddingTop: 20, paddingBottom: 40 }}>
        <div className="box" style={{ padding: '18px 14px' }}>
          <p className="t-body" style={{ margin: '0 0 14px' }}>{trip ? (last?.placements.length ? `${trip.name} DAY ${last.dayIndex + 1} 기록에서 물건을 불러왔어요` : `${trip.name}에 저장된 짐 기록이 없어 직접 입력해요`) : '여행 없이 직접 입력해서 계산해요'}</p>
          <div className="grid2">
            <NumInput label="캐리어 자체 무게" unit="kg" center placeholder="00" value={bagKg} onChange={setBagKg} />
            <NumInput label="항공권 허용 무게" unit="kg" center placeholder="00" value={allow} onChange={setAllow} />
          </div>
          <div className="wtable">
            <div className="wh"><span>물건</span><span>수량</span><span>무게 (개당/g)</span><span /></div>
            {rows.map((r) => (
              <div key={r.id} className="wr">
                <label className="inp" style={{ padding: '0 10px' }}><input value={r.name} placeholder="물건 이름" aria-label="물건 이름" onChange={(e) => setRow(r.id, { name: e.target.value })} /></label>
                <NumInput decimals={0} placeholder="0" ariaLabel="수량" value={r.qty} onChange={(v) => setRow(r.id, { qty: v })} />
                <NumInput decimals={0} placeholder="0" ariaLabel="개당 무게(g)" value={r.g} onChange={(v) => setRow(r.id, { g: v })} />
                <button className="icbtn" style={{ width: 32 }} aria-label="행 삭제" onClick={() => setRows((rs) => rs.filter((x) => x.id !== r.id))}><Trash2 size={18} strokeWidth={1.6} /></button>
              </div>
            ))}
            <button className="btn xs outline" style={{ alignSelf: 'flex-start', marginTop: 4 }} onClick={() => setRows((rs) => [...rs, { id: 'r' + Date.now(), name: '', qty: 1, g: null }])}><Plus size={14} />물건 추가</button>
          </div>
          <div className="formula">
            <Info size={16} strokeWidth={1.8} />
            <div>
              <b>계산식</b>
              <p>예상 수하물 무게 = 캐리어 자체 무게 + Σ (개별 물건 무게 *수량)</p>
              <p className="num">{(bagKg ?? 0).toFixed(1)}kg + {itemsKg.toFixed(2)}kg = <b>{est.toFixed(2)}kg</b></p>
            </div>
          </div>
          <div style={{ marginTop: 16 }}>
            <NumInput label="선택 · 저울로 잰 실제 전체 무게 (입력하면 추정값 대신 사용)" unit="kg" center placeholder="00" value={actual} onChange={setActual} />
          </div>
        </div>

        <div className="box col" style={{ padding: '26px 20px 22px', alignItems: 'center', textAlign: 'center' }}>
          <p className="t-h3" style={{ margin: 0 }}>{actual !== null ? '저울로 잰 수하물 무게는' : '수하물 무게는 약'}</p>
          <p className="bigw num" style={{ color: allow && diff < 0 ? 'var(--wrong)' : undefined }}>{kg(total)}</p>
          {allow ? (
            <>
              <div style={{ width: '100%' }}><div className={`bar ${diff < 0 ? 'over' : 'lime'}`}><i style={{ width: `${Math.min(100, pct)}%` }} /></div></div>
              <div className="grid3" style={{ width: '100%', marginTop: 14 }}>
                <div><p className="t-cap c-g4" style={{ margin: 0 }}>허용</p><b className="num">{kg(allow)}</b></div>
                <div><p className="t-cap c-g4" style={{ margin: 0 }}>{diff >= 0 ? '남은 무게' : '초과한 무게'}</p><b className="num" style={{ color: diff < 0 ? 'var(--wrong)' : 'var(--right)' }}>{kg(Math.abs(diff))}</b></div>
                <div><p className="t-cap c-g4" style={{ margin: 0 }}>사용률</p><b className="num">{pct}%</b></div>
              </div>
              {diff < 0 && <p className="t-cap" style={{ color: 'var(--wrong)', margin: '12px 0 0' }}>캐리어가 조금 무거워졌어요! 무거운 물건을 기내 가방으로 옮기거나 줄여 보세요.</p>}
            </>
          ) : (
            <p className="t-cap c-g4" style={{ margin: 0 }}>허용 무게를 입력하면 남은/초과 무게를 계산해요.</p>
          )}
        </div>
        {changed && <Btn kind="primary" onClick={() => {
          update((d) => ({
            ...d,
            items: d.items.map((i) => { const r = rows.find((x) => x.itemId === i.id); return r && r.g !== null && r.g !== i.weightG ? { ...i, weightG: r.g, estimated: false } : i; }),
            suitcases: d.suitcases.map((s) => (s.id === sc?.id ? { ...s, selfWeightKg: bagKg ?? s.selfWeightKg, allowanceKg: allow } : s)),
          }));
          nav.toast('입력한 무게를 물건 정보에 반영했어요');
        }}>고친 무게를 물건 정보에 반영</Btn>}
        <div className="box" style={{ padding: '20px 18px 16px' }}>
          <b className="t-h3b">공식 정보 출처</b>
          <div className="col" style={{ marginTop: 10 }}>
            {OFFICIAL_LINKS.map((l) => <LinkRow key={l.url} label={l.label} url={l.url} />)}
          </div>
          <p className="t-cap c-g4" style={{ margin: '12px 0 0', lineHeight: 1.5 }}>꾹꾹은 항공사의 허용 무게를 임의로 정하지 않아요. 항공권에 적힌 값을 입력해 주세요.</p>
        </div>
      </div>
    </>
  );
}

export function Recommend({ tripId, theme }: { tripId?: string; theme?: Theme }) {
  const { db, update } = useStore();
  const nav = useNav();
  const trip = tripById(db, tripId);
  const useTrip = trip && derivedStatus(trip) !== 'done' ? trip : undefined;
  const [themes, setThemes] = useState<Theme[]>(theme ? [theme] : useTrip?.themes.length ? useTrip.themes : ['tour']);
  const [days, setDays] = useState<number | null>(useTrip ? tripDays(useTrip) : 4);
  const [transport, setTransport] = useState<Transport>(useTrip?.transport ?? 'plane');
  const month = useTrip ? parseISO(useTrip.startDate).getMonth() + 1 : new Date().getMonth() + 1;
  const recs = useMemo(() => recommend({ themes, transport, days: days ?? 1, month, dest: useTrip?.destination }), [themes, transport, days, month, useTrip?.destination]);
  const last = useTrip ? snapshotsOf(db, useTrip.id).pop() : undefined;
  const inCase = new Set(last?.placements.map((p) => db.items.find((i) => i.id === p.itemId)?.catalogKey));
  const inPool = new Set(useTrip?.itemIds.map((id) => db.items.find((i) => i.id === id)?.catalogKey));
  const status = (k: string) => (inCase.has(k) ? 2 : inPool.has(k) ? 1 : 0);
  const sorted = [...recs].sort((a, b) => status(a.key) - status(b.key));

  const toggle = (k: string, qty?: number) => {
    if (!useTrip) return;
    const st = status(k);
    if (st === 2) return nav.toast('이미 캐리어에 담긴 물건이에요');
    const c = CATALOG.find((x) => x.key === k)!;
    if (st === 1) {
      const it = useTrip.itemIds.map((id) => db.items.find((i) => i.id === id)).find((i) => i?.catalogKey === k)!;
      update((d) => ({ ...d, trips: d.trips.map((t) => (t.id === useTrip.id ? { ...t, itemIds: t.itemIds.filter((x) => x !== it.id), checklist: t.checklist.map((x) => (x.key === k ? { ...x, checked: false } : x)) } : t)) }));
      return;
    }
    const it = itemFromCatalog(k, { qty });
    update((d) => {
      const nd = addItemToTrip(d, useTrip.id, it);
      return { ...nd, trips: nd.trips.map((t) => (t.id === useTrip.id ? { ...t, checklist: t.checklist.some((x) => x.key === k) ? t.checklist.map((x) => (x.key === k ? { ...x, checked: true } : x)) : [...t.checklist, { key: k, label: c.name, checked: true, source: 'recommend' }] } : t)) };
    });
  };

  return (
    <>
      <Nav title="여행 준비물 추천" />
      <div className="scroll" style={{ paddingTop: 14, paddingBottom: 40 }}>
        <HScroll style={{ gap: 13, paddingBottom: 6 }} role="group" label="테마" arrowTop={37}>
          {THEMES.map((t) => {
            const on = themes.includes(t.key);
            return (
              <button key={t.key} className={`theme ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => setThemes((x) => (on ? (x.length > 1 ? x.filter((y) => y !== t.key) : x) : [...x, t.key]))}>
                <span className="c"><img src={themeIcon(t.key)} alt="" /></span>
                {t.label}
              </button>
            );
          })}
        </HScroll>
        <div className="pad col" style={{ gap: 14, marginTop: 18 }}>
          {useTrip ? (
            <p className="t-body" style={{ margin: 0, padding: '12px 14px', background: 'var(--g1)', borderRadius: 8 }}>
              <b>{useTrip.name}</b> 기준 · {days}일 · {transportLabel(transport)} · {themes.map(themeLabel).join(', ')} · {month}월
            </p>
          ) : (
            <div className="box col" style={{ padding: 16, gap: 12 }}>
              <p className="t-cap c-g4" style={{ margin: 0 }}>등록된 여행이 없어 조건을 직접 골라 미리 볼 수 있어요. 여행을 등록하면 내 짐과 비교해 드려요.</p>
              <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>{TRANSPORTS.map((t) => <Chip key={t.key} on={transport === t.key} onClick={() => setTransport(t.key)}>{t.label}</Chip>)}</div>
              <NumInput label="여행 일수" unit="일" decimals={0} max={60} value={days} onChange={setDays} />
            </div>
          )}
          <p className="t-cap c-g4" style={{ margin: 0 }}>AI 생성이 아닌, 여행 기간·목적·이동 수단·계절·여행지 특성에 따른 자체 규칙으로 추천해요.{useTrip ? ' 체크하면 아직 담지 않은 물건에 추가돼요.' : ''}</p>
          <div className="col" style={{ gap: 10 }}>
            {sorted.map((r) => {
              const c = CATALOG.find((x) => x.key === r.key)!;
              const st = status(r.key);
              return useTrip ? (
                <CheckRow key={r.key} on={st > 0} label={`${c.name}${r.qty && r.qty > 1 ? ` ×${r.qty}` : ''}`} sub={st === 2 ? `캐리어에 있음 · ${r.reason}` : r.reason} onClick={() => toggle(r.key, r.qty)} />
              ) : (
                <div key={r.key} className="ckrow" style={{ height: 'auto', minHeight: 44, padding: '8px 15px' }}>
                  <span className="col" style={{ gap: 2 }}><span>{c.name}{r.qty && r.qty > 1 ? ` ×${r.qty}` : ''}</span><span className="t-cap c-g4">{r.reason}</span></span>
                </div>
              );
            })}
          </div>
          {useTrip && <Btn kind="primary" onClick={() => nav.push({ name: 'pack', tripId: useTrip.id })}>캐리어로 가기</Btn>}
          {!useTrip && <Btn kind="primary" onClick={() => nav.push({ name: 'newtrip' })}>이 준비물로 여행 등록하기</Btn>}
        </div>
      </div>
    </>
  );
}

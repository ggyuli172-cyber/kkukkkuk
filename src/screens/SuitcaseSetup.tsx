import { useState } from 'react';
import { Check } from 'lucide-react';
import { useStore, suitcaseOf, tripById, setSuitcase } from '../store';
import { useNav, Nav, Btn, Chip, NumInput, TextInput, Tag } from '../ui';
import { closedCase } from '../assets';
import { CASE_COLORS, SIZE_PRESETS, SUITCASE_TYPES, innerFromOuter, typeLabel } from '../data';
import { makeSuitcase } from '../sample';
import { panesOf } from '../packing';
import type { Dim, Suitcase } from '../types';

const SIZES = [16, 18, 20, 22, 24, 26, 28, 30];

export function SuitcaseSetup({ tripId, fromWizard }: { tripId: string; fromWizard?: boolean }) {
  const { db, update } = useStore();
  const nav = useNav();
  const trip = tripById(db, tripId);
  const [tried, setTried] = useState(false);
  const [s, setS] = useState<Suitcase>(() => {
    const ex = suitcaseOf(db, tripId);
    if (ex) return { ...ex, type: ex.type === 'front' ? 'front' : 'clamshell', color: CASE_COLORS.some((c) => c.key === ex.color) ? ex.color : 'purple' };
    const n = makeSuitcase(tripId, 24);
    return { ...n, name: '', allowanceKg: null };
  });
  if (!trip) return <Nav title="여행을 찾을 수 없어요" />;

  const set = (p: Partial<Suitcase>, edited = true) => setS((x) => ({ ...x, ...p, estimated: edited ? false : x.estimated }));
  const pickSize = (n: number | null) => {
    if (n === null) return setS((x) => ({ ...x, sizeInch: null, estimated: false }));
    const p = SIZE_PRESETS[n];
    setS((x) => ({ ...x, sizeInch: n, outer: { ...p.outer }, inner: innerFromOuter(p.outer), selfWeightKg: p.selfWeightKg, capacityL: p.capacityL, estimated: true }));
  };
  const dim = (k: 'outer' | 'inner', f: keyof Dim, v: number | null) => set({ [k]: { ...s[k], [f]: v ?? 0 } } as Partial<Suitcase>);
  const valid = s.inner.w > 0 && s.inner.h > 0 && s.inner.d > 0 && s.capacityL > 0;
  const preset = s.sizeInch ? SIZE_PRESETS[s.sizeInch] : null;

  const save = () => {
    if (!valid) return setTried(true);
    const final: Suitcase = { ...s, name: s.name.trim() || `${s.sizeInch ? s.sizeInch + '인치 ' : ''}${typeLabel(s.type)} 캐리어` };
    const panes = panesOf(final).length;
    update((d) => {
      const nd = setSuitcase(d, final);
      return { ...nd, snapshots: nd.snapshots.map((sn) => (sn.tripId === tripId ? { ...sn, suitcaseId: final.id, placements: sn.placements.map((p) => (p.pane >= panes ? { ...p, pane: 0 } : p)) } : sn)) };
    });
    nav.toast('캐리어를 저장했어요');
    if (fromWizard) nav.replace({ name: 'pack', tripId });
    else nav.back();
  };

  return (
    <>
      <Nav title="캐리어 설정" />
      <div className="scroll pad" style={{ paddingTop: 14, paddingBottom: 24 }}>
        <div className="box cs-prev">
          <span className="cs-tag"><Tag>{typeLabel(s.type)}·{s.sizeInch ? `${s.sizeInch}인치` : '직접 입력'}</Tag></span>
          <img key={s.type + s.color} src={closedCase(s.type, s.color)} alt={`${CASE_COLORS.find((c) => c.key === s.color)?.label} ${typeLabel(s.type)} 캐리어`} />
        </div>

        <div className="box cs-card">
          <p className="t-h3 cs-h">캐리어 개인 설정</p>
          <div className="col" style={{ gap: 10 }} role="radiogroup" aria-label="캐리어 종류">
            {SUITCASE_TYPES.map((t) => (
              <button key={t.key} role="radio" aria-checked={s.type === t.key} className={`opt ${s.type === t.key ? 'on' : ''}`} onClick={() => set({ type: t.key }, false)}>
                <span className="col" style={{ gap: 2 }}>
                  <b className="t-h6">{t.label}</b>
                  <span className="t-cap c-g4">{t.desc}</span>
                </span>
                <span className={`ckdot ${s.type === t.key ? 'on' : ''}`}>{s.type === t.key && <Check size={15} strokeWidth={2.4} />}</span>
              </button>
            ))}
          </div>
          <div className="field" style={{ marginTop: 22 }}>
            <span className="lb">캐리어 이름</span>
            <TextInput value={s.name} maxLength={20} placeholder="캐리어 이름을 작성해 주세요" onChange={(v) => set({ name: v }, false)} />
          </div>
          <div className="field" style={{ marginTop: 22 }}>
            <span className="lb">색상</span>
            <div className="swatches" role="radiogroup" aria-label="캐리어 색상">
              {CASE_COLORS.map((c) => (
                <button key={c.key} role="radio" aria-checked={s.color === c.key} aria-label={c.label} className={`sw ${s.color === c.key ? 'on' : ''}`} onClick={() => set({ color: c.key }, false)}>
                  <i style={{ background: c.swatch }} />
                </button>
              ))}
            </div>
          </div>
          <div className="field" style={{ marginTop: 22 }}>
            <span className="lb">용도</span>
            <div className="row" style={{ gap: 10 }} role="radiogroup">
              {(['cabin', 'checked'] as const).map((u) => (
                <Chip key={u} role="radio" aria-checked={s.use === u} on={s.use === u} onClick={() => set({ use: u, allowanceKg: s.allowanceKg ?? (u === 'cabin' ? trip.cabinAllowanceKg ?? null : trip.checkedAllowanceKg ?? null) }, false)}>
                  {u === 'cabin' ? '휴대용·기내용' : '수하물·위탁용'}
                </Chip>
              ))}
            </div>
          </div>
        </div>

        <div className="box cs-card">
          <p className="t-h3 cs-h" style={{ marginBottom: 4 }}>캐리어 사이즈(인치)</p>
          <p className="t-cap c-g4" style={{ margin: '0 0 14px' }}>인치를 고르면 기본 사이즈를 불러와요</p>
          <div className="row" style={{ flexWrap: 'wrap', gap: 10 }} role="radiogroup" aria-label="캐리어 사이즈">
            {SIZES.map((n) => <Chip key={n} role="radio" aria-checked={s.sizeInch === n} on={s.sizeInch === n} onClick={() => pickSize(n)}>{n}</Chip>)}
            <Chip className="dashed" on={s.sizeInch === null} role="radio" aria-checked={s.sizeInch === null} onClick={() => pickSize(null)}>직접 입력</Chip>
          </div>
          {preset && s.estimated && (
            <div className="cs-info">
              <b className="t-h6">{s.sizeInch}인치 기본 사이즈를 불러왔어요</b>
              <b className="t-h6 num">{preset.outer.w}×{preset.outer.h}×{preset.outer.d}cm · {preset.capacityL}L · {preset.selfWeightKg}kg</b>
              <span className="t-cap c-g4">일반적인 제품 기준이라 실제와 다를 수 있어요. 아래에서 정확한 값으로 고쳐 주세요.</span>
            </div>
          )}
          <p className="t-h3 cs-sub">외부 크기</p>
          <div className="grid3">
            <NumInput label="가로" unit="cm" value={s.outer.w} onChange={(v) => dim('outer', 'w', v)} />
            <NumInput label="세로" unit="cm" value={s.outer.h} onChange={(v) => dim('outer', 'h', v)} />
            <NumInput label="높이" unit="cm" value={s.outer.d} onChange={(v) => dim('outer', 'd', v)} />
          </div>
          <p className="t-h3 cs-sub">내부 크기</p>
          <div className="grid3">
            <NumInput label="가로" unit="cm" value={s.inner.w} onChange={(v) => dim('inner', 'w', v)} />
            <NumInput label="세로" unit="cm" value={s.inner.h} onChange={(v) => dim('inner', 'h', v)} />
            <NumInput label="높이" unit="cm" value={s.inner.d} onChange={(v) => dim('inner', 'd', v)} />
          </div>
          <div className="grid2" style={{ marginTop: 16 }}>
            <NumInput label="캐리어 자체 무게" unit="kg" placeholder="숫자를 입력해 주세요" value={s.selfWeightKg} onChange={(v) => set({ selfWeightKg: v ?? 0 })} />
            <NumInput label="내부 용량" unit="L" decimals={0} placeholder="숫자를 입력해 주세요" value={s.capacityL} onChange={(v) => set({ capacityL: v ?? 0 })} />
          </div>
          <div className="field" style={{ marginTop: 22 }}>
            <span className="t-h6" style={{ fontWeight: 500 }}>허용 수하물 무게(항공권 기준, 선택입력)</span>
            <span className="t-cap c-g4" style={{ lineHeight: 1.5 }}>허용 무게는 항공권·예약 내역에서 확인한 값을 입력해주세요. 비워두면 무게 초과 경고를 하지 않아요.</span>
            <NumInput unit="kg" placeholder="숫자를 입력해 주세요" ariaLabel="허용 수하물 무게" value={s.allowanceKg} onChange={(v) => set({ allowanceKg: v }, false)} />
          </div>
          {tried && !valid && <p className="errmsg" style={{ marginTop: 10 }} role="alert">내부 가로·세로·높이와 내부 용량을 입력해 주세요.</p>}
        </div>
      </div>
      <div className="foot">
        <Btn kind="primary" block onClick={save}>{fromWizard ? '저장하고 짐 싸러 가기' : '저장하기'}</Btn>
      </div>
    </>
  );
}

import { Bell, ChevronRight, Plus } from 'lucide-react';
import { useStore, derivedStatus, dday, fmtDot, suitcaseOf, snapshotsOf } from '../store';
import { useNav, Tag, HScroll, LoopVideo } from '../ui';
import { IMG, closedCase, themeIcon } from '../assets';
import { THEMES } from '../data';
import { loadSample } from '../sample';
import type { DB, Trip } from '../types';

export function tripProgress(db: DB, t: Trip) {
  if (t.checklist.length) return Math.round((t.checklist.filter((c) => c.checked).length / t.checklist.length) * 100);
  const s = snapshotsOf(db, t.id)[0];
  if (!t.itemIds.length) return 0;
  const placed = new Set(s?.placements.map((p) => p.itemId));
  return Math.round((t.itemIds.filter((i) => placed.has(i)).length / t.itemIds.length) * 100);
}
export const fmtRange = (a: string, b: string) => `${fmtDot(a).replace(/\./g, '. ')} ~ ${fmtDot(b).replace(/\./g, '. ')}`;

export function TripCard({ t, onClick }: { t: Trip; onClick: () => void }) {
  const { db } = useStore();
  const sc = suitcaseOf(db, t.id);
  const st = derivedStatus(t);
  const pct = tripProgress(db, t);
  return (
    <button className="card tripcard" onClick={onClick} aria-label={`${t.name} 짐 싸기`}>
      <div className="tc-img">
        <span className="tag b tc-tag">{st === 'ongoing' ? '여행중' : dday(t)}</span>
        {t.sample && <span className="tag w tc-sample">예시</span>}
        {sc ? <img src={closedCase(sc.type, sc.color)} alt="" /> : <img src={closedCase('clamshell', 'ivory')} alt="" style={{ opacity: 0.35, filter: 'grayscale(1)' }} />}
      </div>
      <div className="tc-meta">
        <p className="t-h3 ell">{t.name}</p>
        <p className="t-cap c-g4 num">{fmtRange(t.startDate, t.endDate)}</p>
        <p className="t-cap c-g4 ell">{t.origin} → {t.destination}</p>
        <div className="row" style={{ gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
          <Tag tone={pct >= 100 ? 'g' : 'lime'}>{pct >= 100 ? '패킹 완료' : `패킹 진행중 ${pct}%`}</Tag>
          {!sc && <Tag tone="wrong">캐리어 설정 필요</Tag>}
        </div>
      </div>
    </button>
  );
}

export function Home() {
  const { db, update, persist } = useStore();
  const nav = useNav();
  const active = db.trips.filter((t) => derivedStatus(t) !== 'done').sort((a, b) => a.startDate.localeCompare(b.startDate));
  const unread = db.notifications.filter((n) => !n.read).length;
  const name = db.user.name.trim();

  return (
    <div className="scroll" style={{ paddingBottom: 130 }}>
      <section className="hero">
        <div className="hero-media">
          <LoopVideo className="hero-img" src={IMG.heroVideo} poster={IMG.heroPoster} />
        </div>
        <button className="bell" aria-label={unread ? `알림, 읽지 않은 알림 ${unread}개` : '알림'} onClick={() => nav.push({ name: 'alerts' })}>
          <Bell size={26} strokeWidth={1.7} />
          {unread > 0 && <span className="badge">{unread > 9 ? '9+' : unread}</span>}
        </button>
        <button className="btn white hero-btn" onClick={() => (active[0] ? nav.push({ name: 'pack', tripId: active[0].id }) : nav.push({ name: 'newtrip' }))}>
          꾹꾹 짐 싸기
        </button>
      </section>

      <div className="sec-t" style={{ marginTop: 36 }}>
        <h2 className="ell">{name ? `${name}님의 캐리어` : '나의 캐리어'}</h2>
      </div>
      <HScroll className="hscroll trips" label="등록한 여행" arrowTop={92}>
        {active.map((t) => (
          <TripCard key={t.id} t={t} onClick={() => nav.push({ name: 'pack', tripId: t.id })} />
        ))}
        <button className="card tripcard addtrip" onClick={() => nav.push({ name: 'newtrip' })}>
          <div className="tc-img add">
            <span className="plus"><Plus size={26} strokeWidth={1.6} /></span>
          </div>
          <div className="tc-meta">
            <p className="t-h3">새로운 여행 추가</p>
            <p className="t-cap c-g4">{active.length ? '여행을 하나 더 등록해요' : '첫 여행을 등록하고 짐을 싸 보세요'}</p>
          </div>
        </button>
      </HScroll>
      {active.length === 0 && !db.trips.some((t) => t.sample) && (
        <div className="pad" style={{ marginTop: 10 }}>
          <button className="btn xs outline" onClick={() => { update(loadSample); nav.toast('예시 여행 2개를 불러왔어요. 설정에서 지울 수 있어요'); }}>
            예시 여행으로 먼저 둘러보기
          </button>
        </div>
      )}

      <div className="sec-t">
        <h2>테마별 여행 준비물</h2>
      </div>
      <HScroll style={{ gap: 13, paddingBottom: 6 }} label="테마별 여행 준비물" arrowTop={37}>
        {THEMES.filter((t) => t.key !== 'etc').map((t) => (
          <button key={t.key} className="theme" onClick={() => nav.push({ name: 'recommend', theme: t.key, tripId: active[0]?.id })}>
            <span className="c"><img src={themeIcon(t.key)} alt="" /></span>
            {t.label}
          </button>
        ))}
      </HScroll>

      <div className="sec-t">
        <h2>둘러보세요</h2>
      </div>
      <div className="pad">
        {[
          { t: '기내 반입 가능 물품 조회', go: () => nav.push({ name: 'regs' }) },
          { t: '위탁 수화물 무게 예측', go: () => nav.push({ name: 'weight', tripId: active[0]?.id }) },
          { t: '여행 준비물 추천', go: () => nav.push({ name: 'recommend', tripId: active[0]?.id }) },
          { t: '이름·알림·데이터 설정', go: () => nav.push({ name: 'settings' }) },
        ].map((r) => (
          <button key={r.t} className="other" onClick={r.go}>
            {r.t}
            <ChevronRight size={30} strokeWidth={1.5} />
          </button>
        ))}
        {persist === 'memory' && <p className="t-cap" style={{ color: 'var(--wrong)', marginTop: 12 }}>이 환경에서는 저장소를 쓸 수 없어 새로고침하면 입력한 내용이 사라져요.</p>}
      </div>
    </div>
  );
}

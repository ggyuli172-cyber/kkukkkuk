import { useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useStore, tripById, derivedStatus } from '../store';
import { useNav, Nav, Btn, Toggle, TextInput, Dialog, Dropdown, Tag } from '../ui';
import { IMG } from '../assets';
import { clearSample } from '../sample';
import { exportBackup, isNative, parseBackup, platformName } from '../platform';

function ago(ts: number) {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 1) return '방금';
  if (m < 60) return `${m}분 전`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}시간 전`;
  return `${Math.floor(h / 24)}일 전`;
}

export function Alerts() {
  const { db, update } = useStore();
  const nav = useNav();
  const list = [...db.notifications].sort((a, b) => Number(a.read) - Number(b.read) || b.createdAt - a.createdAt);
  const unread = list.filter((n) => !n.read).length;
  return (
    <>
      <Nav
        gray
        title="알림 목록"
        right={
          <button className="chip" style={{ height: 30, marginRight: 6, boxShadow: 'none', color: unread ? '#000' : 'var(--g3)' }} disabled={!unread} onClick={() => update((d) => ({ ...d, notifications: d.notifications.map((n) => ({ ...n, read: true })) }))}>
            모두 읽음
          </button>
        }
      />
      <div className="scroll">
        {!db.user.settings.notifications && <p className="t-cap c-g4" style={{ padding: '12px 20px 0' }}>알림이 꺼져 있어요. 설정에서 다시 켤 수 있어요.</p>}
        {list.length === 0 ? (
          <div className="empty" style={{ marginTop: 180 }}>
            <img src={IMG.catSleep} alt="" width={212} height={141} />
            <h3>새 알림이 없어요</h3>
            <p>출발 직전, 짐 무게 초과, 여행 마지막 날에 알려드려요.</p>
          </div>
        ) : (
          list.map((n) => {
            const t = tripById(db, n.tripId);
            return (
              <div key={n.id} className={`alert ${n.read ? 'read' : ''}`}>
                <button
                  className="alert-main"
                  onClick={() => {
                    update((d) => ({ ...d, notifications: d.notifications.map((x) => (x.id === n.id ? { ...x, read: true } : x)) }));
                    if (!t) return nav.toast('삭제된 여행의 알림이에요');
                    nav.push(n.kind === 'lastday' ? { name: 'compare', tripId: t.id } : n.kind === 'overweight' ? { name: 'weight', tripId: t.id } : { name: 'pack', tripId: t.id });
                  }}
                >
                  <span className="row between" style={{ gap: 8 }}>
                    <b className="t-h6 ell">{n.title}</b>
                    {!n.read && <Tag>새알림</Tag>}
                  </span>
                  <span className="t-body c-g4 clamp2">{n.body}</span>
                  <span className="t-cap c-g4">{t?.name ?? '삭제된 여행'} · {ago(n.createdAt)}</span>
                </button>
                <button className="icbtn" aria-label="알림 삭제" onClick={() => update((d) => ({ ...d, notifications: d.notifications.filter((x) => x.id !== n.id) }))}>
                  <Trash2 size={18} strokeWidth={1.6} color="#727272" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </>
  );
}

export function Settings() {
  const { db, update, persist } = useStore();
  const nav = useNav();
  const [name, setName] = useState(db.user.name);
  const [ask, setAsk] = useState<'all' | 'sample' | 'import' | null>(null);
  const [pending, setPending] = useState<ReturnType<typeof parseBackup> | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const hasSample = db.trips.some((t) => t.sample);
  const s = db.user.settings;
  const setS = (p: Partial<typeof s>) => update((d) => ({ ...d, user: { ...d.user, settings: { ...d.user.settings, ...p } } }));

  return (
    <>
      <Nav title="이름·알림·데이터 설정" />
      <div className="scroll pad col" style={{ gap: 20, paddingTop: 20, paddingBottom: 40 }}>
        <div className="box col" style={{ padding: '24px 20px 16px', gap: 12, alignItems: 'stretch' }}>
          <p className="t-h3" style={{ textAlign: 'center', margin: 0 }}>사용자 이름</p>
          <TextInput value={name} maxLength={12} placeholder="이름을 작성해 주세요" onChange={setName} onEnter={() => { update((d) => ({ ...d, user: { ...d.user, name: name.trim() } })); nav.toast('이름을 저장했어요'); }} />
          <p className="hint">홈 화면에 표시돼요</p>
          <Btn kind="primary" disabled={name.trim() === db.user.name} onClick={() => { update((d) => ({ ...d, user: { ...d.user, name: name.trim() } })); nav.toast('이름을 저장했어요'); }}>저장</Btn>
        </div>

        <div className="box col" style={{ padding: '16px 20px', gap: 14 }}>
          <div className="row between">
            <div>
              <p className="t-h3" style={{ margin: 0 }}>준비 알림 받기</p>
              <p className="t-cap c-g4" style={{ margin: '2px 0 0' }}>출발 하루 전, 여행 마지막 날에</p>
            </div>
            <Toggle label="준비 알림 받기" on={s.notifications} onChange={(v) => setS({ notifications: v })} />
          </div>
          {s.notifications && (
            <div className="row between">
              <span className="t-h6r">알림 시간</span>
              <div style={{ width: 130 }}>
                <Dropdown value={String(s.notifyHour)} placeholder="시간" options={[7, 8, 9, 10, 12, 18, 20, 21].map((h) => ({ value: String(h), label: `${h < 12 ? '오전' : '오후'} ${h > 12 ? h - 12 : h}시` }))} onChange={(v) => setS({ notifyHour: Number(v) })} />
              </div>
            </div>
          )}
          {s.notifications && db.trips.some((t) => derivedStatus(t) !== 'done') && (
            <div className="col" style={{ gap: 10, borderTop: '1px solid var(--g1)', paddingTop: 12 }}>
              <span className="t-cap c-g4">여행별 알림</span>
              {db.trips.filter((t) => derivedStatus(t) !== 'done').map((t) => (
                <div key={t.id} className="row between" style={{ gap: 10 }}>
                  <span className="t-h6r ell" style={{ minWidth: 0 }}>{t.name}</span>
                  <Toggle label={`${t.name} 알림 받기`} on={t.reminder} onChange={(v) => update((d) => ({ ...d, trips: d.trips.map((x) => (x.id === t.id ? { ...x, reminder: v } : x)) }))} />
                </div>
              ))}
            </div>
          )}
          <p className="t-cap c-g4" style={{ margin: 0 }}>{isNative() ? '휴대폰 알림으로도 받아요. 처음 한 번 알림 권한을 허용해 주세요.' : '이 환경에서는 앱 안의 알림 목록으로만 알려 드려요. 휴대폰 알림은 Android 앱에서 받을 수 있어요.'}</p>
        </div>

        <div className="box col" style={{ padding: '20px', gap: 12 }}>
          <p className="t-h2" style={{ margin: 0 }}>데이터</p>
          <p className="t-body" style={{ margin: 0, lineHeight: 1.6 }}>
            모든 정보는 이 기기에만 저장돼요. 서버로 보내지 않아요.
            <br />현재 상태: {persist === 'ready' ? '저장 중' : persist === 'memory' ? '저장소 사용 불가 (새로고침 시 사라짐)' : '불러오는 중'} · {platformName() === 'android' ? 'Android 앱' : platformName() === 'desktop' ? 'PC 앱' : '웹'}
          </p>
          <div className="row" style={{ gap: 8 }}>
            <Btn kind="secondary" className="grow" loading={busy} onClick={async () => { setBusy(true); try { nav.toast(await exportBackup(db)); } catch { nav.toast('백업 파일을 만들지 못했어요'); } setBusy(false); }}>백업 내보내기</Btn>
            <Btn kind="secondary" className="grow" onClick={() => fileRef.current?.click()}>백업 가져오기</Btn>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              try {
                setPending(parseBackup(await f.text()));
                setAsk('import');
              } catch (er) {
                nav.toast((er as Error).message || '파일을 읽지 못했어요');
              }
            }}
          />
          {hasSample && <Btn kind="outline" onClick={() => setAsk('sample')}>예시 여행 지우기</Btn>}
          <Btn kind="primary" onClick={() => setAsk('all')}>모든 데이터 지우기</Btn>
        </div>
      </div>
      <Dialog
        open={!!ask}
        onClose={() => setAsk(null)}
        title={ask === 'all' ? '모든 데이터를 지울까요?' : ask === 'sample' ? '예시 여행을 지울까요?' : '백업으로 덮어쓸까요?'}
        body={ask === 'all' ? '여행, 캐리어, 물건, 날짜별 기록이 모두 사라지고 되돌릴 수 없어요.' : ask === 'sample' ? '직접 등록한 여행은 그대로 남아요.' : `백업 파일의 여행 ${pending?.trips.length ?? 0}개로 지금 데이터를 바꿔요. 지금 데이터는 사라져요.`}
        actions={
          <>
            <Btn
              kind={ask === 'import' ? 'primary' : 'danger'}
              onClick={() => {
                if (ask === 'all') update((d) => ({ user: d.user, trips: [], suitcases: [], items: [], snapshots: [], notifications: [] }));
                else if (ask === 'sample') update(clearSample);
                else if (pending) update((d) => ({ ...pending, user: { ...d.user, ...pending.user, settings: { ...d.user.settings, ...(pending.user?.settings ?? {}) } } }));
                nav.toast(ask === 'import' ? '백업을 불러왔어요' : '삭제했어요');
                setAsk(null);
              }}
            >
              {ask === 'import' ? '불러오기' : '지우기'}
            </Btn>
            <Btn kind="secondary" onClick={() => setAsk(null)}>취소</Btn>
          </>
        }
      />
    </>
  );
}

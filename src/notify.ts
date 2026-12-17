import type { DB, Notification } from './types';
import { derivedStatus, diffDays, snapshotsOf, suitcaseOf, todayStr } from './store';

/** 실제 여행 일정과 패킹 상태를 바탕으로 알림을 만듭니다. 같은 알림은 한 번만 생성돼요. */
export function generateNotifications(db: DB): Notification[] {
  if (!db.user.settings.notifications) return [];
  const today = todayStr();
  const out: Notification[] = [];
  const now = Date.now();
  for (const t of db.trips) {
    if (t.sample && t.status === 'done') continue;
    const st = derivedStatus(t);
    if (st === 'done') continue;
    const until = diffDays(today, t.startDate);
    if (t.reminder && until >= 0 && until <= 3) {
      out.push({
        id: `${t.id}:pre:${t.startDate}:${until}`,
        tripId: t.id,
        kind: 'predeparture',
        title: until === 0 ? '오늘 출발이에요!' : `여행 ${until}일 전이에요!`,
        body: '잠깐! 짐은 검토하셨어요? 체크리스트를 한 번 더 확인해 보세요.',
        createdAt: now,
        read: false,
      });
    }
    const left = t.checklist.filter((c) => !c.checked).length;
    if (t.reminder && left > 0 && until >= 0 && until <= 7) {
      out.push({
        id: `${t.id}:unreg:${today}`,
        tripId: t.id,
        kind: 'unregistered',
        title: `아직 준비하지 않은 물품이 ${left}개 있어요`,
        body: `${t.name} 체크리스트에서 확인해 보세요.`,
        createdAt: now,
        read: false,
      });
    }
    const sc = suitcaseOf(db, t.id);
    const snaps = snapshotsOf(db, t.id);
    const last = snaps[snaps.length - 1];
    if (sc?.allowanceKg && last && last.totalWeightG / 1000 > sc.allowanceKg) {
      const kg = Math.round(last.totalWeightG / 100) / 10;
      out.push({
        id: `${t.id}:over:${last.dayIndex}:${kg}`,
        tripId: t.id,
        kind: 'overweight',
        title: '캐리어가 조금 무거워졌어요!',
        body: `DAY ${last.dayIndex + 1} 예상 무게 ${kg}kg — 입력한 허용 무게 ${sc.allowanceKg}kg를 넘었어요.`,
        createdAt: now,
        read: false,
      });
    }
    if (t.reminder && today === t.endDate) {
      out.push({
        id: `${t.id}:last:${t.endDate}`,
        tripId: t.id,
        kind: 'lastday',
        title: '여행 마지막 날! 즐거우셨나요?',
        body: '놓고 온 물건은 없는지 출발 날 짐과 비교해 보세요.',
        createdAt: now,
        read: false,
      });
    }
  }
  return out;
}

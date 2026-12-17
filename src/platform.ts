// 실행 환경별 기능 (웹 / Android(Capacitor) / PC(Tauri))
import { Capacitor } from '@capacitor/core';
import type { DB, Trip } from './types';
import { addDays, derivedStatus } from './store';

export const isNative = () => Capacitor.isNativePlatform();
export const isTauri = () => typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
export const platformName = () => (isNative() ? 'android' : isTauri() ? 'desktop' : 'web');

/** 웹에서는 숨겨진 파일 입력으로 사진을 고른다 */
function pickViaInput(capture: boolean): Promise<string | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    if (capture) input.setAttribute('capture', 'environment');
    input.style.display = 'none';
    let done = false;
    input.onchange = () => {
      done = true;
      const f = input.files?.[0];
      if (!f) return resolve(null);
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = () => resolve(null);
      r.readAsDataURL(f);
      input.remove();
    };
    // 취소 감지 (지원 브라우저)
    input.addEventListener('cancel', () => { if (!done) resolve(null); input.remove(); });
    document.body.appendChild(input);
    input.click();
  });
}

export class PhotoError extends Error {
  constructor(public code: 'denied' | 'unavailable' | 'cancelled', msg: string) { super(msg); }
}

export async function getPhoto(source: 'camera' | 'album'): Promise<string | null> {
  if (isNative()) {
    const { Camera, CameraResultType, CameraSource } = await import('@capacitor/camera');
    try {
      const perm = await Camera.checkPermissions();
      const key = source === 'camera' ? 'camera' : 'photos';
      if (perm[key] !== 'granted') {
        const req = await Camera.requestPermissions({ permissions: [key] });
        if (req[key] === 'denied') throw new PhotoError('denied', source === 'camera' ? '카메라 권한이 거부되었어요.' : '사진 접근 권한이 거부되었어요.');
      }
      const p = await Camera.getPhoto({
        source: source === 'camera' ? CameraSource.Camera : CameraSource.Photos,
        resultType: CameraResultType.DataUrl,
        quality: 80,
        width: 1200,
        correctOrientation: true,
      });
      return p.dataUrl ?? null;
    } catch (e) {
      if (e instanceof PhotoError) throw e;
      const m = String((e as Error)?.message ?? e);
      if (/cancel/i.test(m)) return null;
      if (/denied|permission/i.test(m)) throw new PhotoError('denied', '권한이 거부되었어요. 설정에서 권한을 허용해 주세요.');
      throw new PhotoError('unavailable', '사진을 가져오지 못했어요.');
    }
  }
  return pickViaInput(source === 'camera');
}

export async function openExternal(url: string) {
  if (isTauri()) {
    const { openUrl } = await import('@tauri-apps/plugin-opener');
    return openUrl(url);
  }
  if (isNative()) {
    // Capacitor는 앱 밖 주소로 이동하면 기본 브라우저로 연다
    window.location.href = url;
    return;
  }
  window.open(url, '_blank', 'noopener');
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** 백업 파일 내보내기 */
export async function exportBackup(db: DB): Promise<string> {
  const name = `kkukkkuk-backup-${new Date().toISOString().slice(0, 10)}.json`;
  const json = JSON.stringify({ app: 'kkukkkuk', version: 1, exportedAt: new Date().toISOString(), db });
  if (isNative()) {
    const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
    const { Share } = await import('@capacitor/share');
    const r = await Filesystem.writeFile({ path: name, data: json, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: '꾹꾹 백업', files: [r.uri] });
    return '공유 화면에서 저장할 곳을 골라 주세요';
  }
  const blob = new Blob([json], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  return `${name} 파일로 저장했어요`;
}

export function parseBackup(text: string): DB {
  const o = JSON.parse(text);
  if (o?.app !== 'kkukkkuk' || !o.db?.trips) throw new Error('꾹꾹 백업 파일이 아니에요');
  return o.db as DB;
}

// ---- 기기 알림 (Android 로컬 알림) ----
const idOf = (tripId: string, k: number) => {
  let h = 0;
  for (const c of tripId) h = (h * 31 + c.charCodeAt(0)) | 0;
  return Math.abs(h % 100000) * 10 + k;
};

export async function syncDeviceNotifications(db: DB) {
  if (!isNative()) return { ok: false, reason: 'web' as const };
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  const pending = await LocalNotifications.getPending();
  if (pending.notifications.length) await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
  if (!db.user.settings.notifications) return { ok: true };
  let perm = await LocalNotifications.checkPermissions();
  if (perm.display !== 'granted') perm = await LocalNotifications.requestPermissions();
  if (perm.display !== 'granted') return { ok: false, reason: 'denied' as const };
  const hour = db.user.settings.notifyHour ?? 9;
  const now = Date.now();
  const at = (date: string) => {
    const [y, m, d] = date.split('-').map(Number);
    return new Date(y, m - 1, d, hour, 0, 0);
  };
  const list: { id: number; title: string; body: string; schedule: { at: Date; allowWhileIdle: boolean } }[] = [];
  db.trips
    .filter((t: Trip) => t.reminder && derivedStatus(t) !== 'done')
    .forEach((t) => {
      const before = at(addDays(t.startDate, -1));
      if (before.getTime() > now) list.push({ id: idOf(t.id, 1), title: '여행 하루 전이에요!', body: `잠깐! ${t.name} 짐은 검토하셨어요?`, schedule: { at: before, allowWhileIdle: true } });
      const last = at(t.endDate);
      if (last.getTime() > now) list.push({ id: idOf(t.id, 2), title: '여행 마지막 날! 즐거우셨나요?', body: '빠진 짐이 있는지 확인해 볼까요?', schedule: { at: last, allowWhileIdle: true } });
    });
  if (list.length) await LocalNotifications.schedule({ notifications: list });
  return { ok: true, count: list.length };
}

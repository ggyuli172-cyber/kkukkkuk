export type Transport = 'plane' | 'train' | 'bus' | 'car' | 'ship' | 'etc';
export type Theme = 'rest' | 'tour' | 'shopping' | 'business' | 'activity' | 'camping' | 'hiking' | 'long' | 'medical' | 'etc';
export type TripStatus = 'planned' | 'ongoing' | 'done';
export type SuitcaseType = 'clamshell' | 'front';
export type CaseColor = 'red' | 'green' | 'ivory' | 'blue' | 'mint' | 'yellow' | 'black' | 'purple' | 'pink';
export type Category = 'clothes' | 'shoes' | 'electronics' | 'toiletries' | 'cosmetics' | 'belongings' | 'travel';

export interface Dim { w: number; h: number; d: number } // cm

export interface User {
  id: string;
  name: string;
  settings: { notifications: boolean; notifyHour: number };
}

export interface ChecklistEntry {
  key: string; // catalog key or custom id
  label: string;
  checked: boolean;
  source: 'recommend' | 'user' | 'copied';
}

export interface Trip {
  id: string;
  name: string;
  origin: string;
  destination: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;
  transport: Transport;
  airline?: string;
  cabinAllowanceKg?: number;
  checkedAllowanceKg?: number;
  themes: Theme[];
  status: TripStatus;
  coverImage?: string; // dataURL
  reminder: boolean;
  itemIds: string[]; // 이 여행에 등록된 물건 (담을 물건 풀)
  checklist: ChecklistEntry[];
  photos: Record<number, string[]>; // dayIndex → dataURLs
  lossChecks?: Record<string, 'packed' | 'left'>; // 귀국 전 확인 결과 (사용자가 직접 확인)
  createdAt: number;
  completedAt?: number;
  sample?: boolean;
}

export interface Suitcase {
  id: string;
  tripId: string;
  name: string;
  type: SuitcaseType;
  sizeInch: number | null; // null = 직접 입력
  color: CaseColor;
  outer: Dim;
  inner: Dim;
  selfWeightKg: number;
  capacityL: number;
  use: 'cabin' | 'checked';
  allowanceKg: number | null; // 사용자가 입력한 허용 수하물 무게 (항공권 기준)
  estimated: boolean; // 기본값(추정값)을 그대로 쓰는지
}

export interface Item {
  id: string;
  name: string;
  category: Category;
  catalogKey?: string;
  originalImage?: string;
  cutoutImage?: string;
  weightG: number;
  dim: Dim;
  volumeCm3: number;
  liquidMl?: number;
  estimated: boolean; // 추정값 여부
  color?: string; // 대표 색상 (hex)
  qty?: number; // 캐리어에 담을 때 기본 수량
  createdAt: number;
  sample?: boolean;
}

export interface Placement {
  uid: string;
  itemId: string;
  qty: number;
  pane: number; // 캐리어 내부 칸 index (양문형: 0 왼쪽, 1 오른쪽)
  x: number; // cm, 칸 기준 좌상단
  y: number;
  rot: 0 | 90 | 180 | 270;
}

export interface PackingSnapshot {
  id: string;
  tripId: string;
  suitcaseId: string;
  dayIndex: number; // 0 = DAY 1
  date: string;
  placements: Placement[];
  totalWeightG: number;
  totalVolumeCm3: number;
  savedAt: number;
  copiedFrom?: number; // 복사해 온 dayIndex
}

export type NotiKind = 'predeparture' | 'unregistered' | 'overweight' | 'lastday';

export interface Notification {
  id: string; // tripId:kind:stamp — 중복 생성을 막는 키
  tripId: string;
  kind: NotiKind;
  title: string;
  body: string;
  createdAt: number;
  read: boolean;
}

export interface DB {
  user: User;
  trips: Trip[];
  suitcases: Suitcase[];
  items: Item[];
  snapshots: PackingSnapshot[];
  notifications: Notification[];
}

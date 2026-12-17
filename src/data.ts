import type { CaseColor, Category, Dim, SuitcaseType, Theme, Transport } from './types';

export const CATEGORIES: { key: Category; label: string }[] = [
  { key: 'clothes', label: '의류' },
  { key: 'shoes', label: '신발' },
  { key: 'electronics', label: '전자기기' },
  { key: 'toiletries', label: '세면용품' },
  { key: 'cosmetics', label: '화장품' },
  { key: 'belongings', label: '기타 소지품' },
  { key: 'travel', label: '여행용품' },
];
export const catLabel = (c: Category) => CATEGORIES.find((x) => x.key === c)?.label ?? c;

export type Shape =
  | 'tee' | 'long' | 'shirt' | 'pants' | 'coat' | 'under' | 'socks' | 'sneaker' | 'shoe' | 'sandal' | 'slipper'
  | 'charger' | 'battery' | 'laptop' | 'earphone' | 'brush' | 'tube' | 'bottle' | 'lipstick' | 'compact' | 'perfume'
  | 'passport' | 'wallet' | 'umbrella' | 'pouch' | 'pill' | 'bag' | 'pillow' | 'mask' | 'adapter' | 'hat' | 'glasses' | 'box';

export interface CatalogItem {
  key: string;
  name: string;
  category: Category;
  shape: Shape;
  color: string;
  dim: Dim; // 접거나 넣었을 때 기준 추정 크기(cm)
  weightG: number; // 추정 무게
  liquidMl?: number;
  aliases?: string[];
}

// 모든 수치는 일반적인 제품 기준의 '추정값'입니다. 실측값이 아닙니다.
export const CATALOG: CatalogItem[] = [
  { key: 'tee', name: '반팔 티셔츠', category: 'clothes', shape: 'tee', color: '#F3EDE2', dim: { w: 25, h: 30, d: 2 }, weightG: 150, aliases: ['반팔', '티셔츠'] },
  { key: 'longtee', name: '긴팔 티셔츠', category: 'clothes', shape: 'long', color: '#C9D6CF', dim: { w: 25, h: 30, d: 3 }, weightG: 250, aliases: ['긴팔'] },
  { key: 'shirt', name: '셔츠', category: 'clothes', shape: 'shirt', color: '#D8E2EE', dim: { w: 25, h: 32, d: 2 }, weightG: 200 },
  { key: 'pants', name: '바지', category: 'clothes', shape: 'pants', color: '#5C6B82', dim: { w: 28, h: 35, d: 4 }, weightG: 450, aliases: ['청바지', '슬랙스'] },
  { key: 'coat', name: '코트', category: 'clothes', shape: 'coat', color: '#9C7A5B', dim: { w: 35, h: 45, d: 8 }, weightG: 1200, aliases: ['외투', '패딩'] },
  { key: 'under', name: '속옷', category: 'clothes', shape: 'under', color: '#EBD3CC', dim: { w: 12, h: 12, d: 2 }, weightG: 50 },
  { key: 'socks', name: '양말', category: 'clothes', shape: 'socks', color: '#E7E2D8', dim: { w: 10, h: 12, d: 3 }, weightG: 50 },
  { key: 'swim', name: '수영복', category: 'clothes', shape: 'under', color: '#4FA3B8', dim: { w: 20, h: 15, d: 2 }, weightG: 150 },
  { key: 'rainwear', name: '방수 재킷', category: 'clothes', shape: 'coat', color: '#3F6E5A', dim: { w: 30, h: 35, d: 5 }, weightG: 400, aliases: ['바람막이', '우비'] },
  { key: 'suit', name: '정장 세트', category: 'clothes', shape: 'coat', color: '#2F3440', dim: { w: 35, h: 45, d: 6 }, weightG: 900 },
  { key: 'gloves', name: '방한 장갑', category: 'clothes', shape: 'socks', color: '#7E5B52', dim: { w: 12, h: 22, d: 3 }, weightG: 120 },
  { key: 'pajama', name: '잠옷', category: 'clothes', shape: 'long', color: '#E6D9EE', dim: { w: 25, h: 30, d: 4 }, weightG: 300 },

  { key: 'sneakers', name: '운동화', category: 'shoes', shape: 'sneaker', color: '#F4F1EA', dim: { w: 30, h: 20, d: 12 }, weightG: 700 },
  { key: 'dress-shoes', name: '구두', category: 'shoes', shape: 'shoe', color: '#4A3428', dim: { w: 30, h: 20, d: 11 }, weightG: 800 },
  { key: 'sandals', name: '샌들', category: 'shoes', shape: 'sandal', color: '#C89B6D', dim: { w: 28, h: 18, d: 6 }, weightG: 400 },
  { key: 'slippers', name: '슬리퍼', category: 'shoes', shape: 'slipper', color: '#8FB3C8', dim: { w: 28, h: 18, d: 5 }, weightG: 250 },
  { key: 'hiking-boots', name: '등산화', category: 'shoes', shape: 'sneaker', color: '#8A6E4B', dim: { w: 32, h: 22, d: 14 }, weightG: 1100 },

  { key: 'charger', name: '충전기', category: 'electronics', shape: 'charger', color: '#F6F6F4', dim: { w: 8, h: 5, d: 3 }, weightG: 100 },
  { key: 'battery', name: '보조배터리', category: 'electronics', shape: 'battery', color: '#3B3F46', dim: { w: 14, h: 7, d: 2 }, weightG: 250 },
  { key: 'laptop', name: '노트북', category: 'electronics', shape: 'laptop', color: '#B9BCC2', dim: { w: 31, h: 22, d: 2 }, weightG: 1400 },
  { key: 'earphones', name: '이어폰', category: 'electronics', shape: 'earphone', color: '#FFFFFF', dim: { w: 6, h: 5, d: 3 }, weightG: 60 },
  { key: 'camera', name: '카메라', category: 'electronics', shape: 'box', color: '#2E2E33', dim: { w: 13, h: 9, d: 8 }, weightG: 500 },

  { key: 'toothbrush', name: '칫솔', category: 'toiletries', shape: 'brush', color: '#8CC5B5', dim: { w: 19, h: 2, d: 2 }, weightG: 20 },
  { key: 'toothpaste', name: '치약', category: 'toiletries', shape: 'tube', color: '#E9F1F7', dim: { w: 18, h: 4, d: 3 }, weightG: 110, liquidMl: 100 },
  { key: 'shampoo', name: '샴푸', category: 'toiletries', shape: 'bottle', color: '#D6E6F2', dim: { w: 6, h: 18, d: 4 }, weightG: 300, liquidMl: 250 },
  { key: 'bodywash', name: '바디워시', category: 'toiletries', shape: 'bottle', color: '#F2DDE4', dim: { w: 6, h: 18, d: 4 }, weightG: 300, liquidMl: 250 },
  { key: 'towel', name: '수건', category: 'toiletries', shape: 'pouch', color: '#F2E9D8', dim: { w: 20, h: 15, d: 5 }, weightG: 200 },

  { key: 'sunscreen', name: '선크림', category: 'cosmetics', shape: 'tube', color: '#FCE7B2', dim: { w: 5, h: 15, d: 3 }, weightG: 70, liquidMl: 50 },
  { key: 'lipstick', name: '립스틱', category: 'cosmetics', shape: 'lipstick', color: '#C2414B', dim: { w: 2, h: 8, d: 2 }, weightG: 20 },
  { key: 'cushion', name: '쿠션 팩트', category: 'cosmetics', shape: 'compact', color: '#EAD7C3', dim: { w: 9, h: 9, d: 2 }, weightG: 80 },
  { key: 'foundation', name: '파운데이션', category: 'cosmetics', shape: 'bottle', color: '#E3C3A5', dim: { w: 4, h: 12, d: 4 }, weightG: 110, liquidMl: 30 },
  { key: 'perfume', name: '향수', category: 'cosmetics', shape: 'perfume', color: '#F1D9A8', dim: { w: 6, h: 10, d: 3 }, weightG: 150, liquidMl: 50 },

  { key: 'passport', name: '여권', category: 'belongings', shape: 'passport', color: '#2F4A7A', dim: { w: 9, h: 13, d: 1 }, weightG: 40 },
  { key: 'wallet', name: '지갑', category: 'belongings', shape: 'wallet', color: '#6B4A3A', dim: { w: 11, h: 10, d: 2 }, weightG: 150 },
  { key: 'umbrella', name: '우산', category: 'belongings', shape: 'umbrella', color: '#3E5C76', dim: { w: 25, h: 6, d: 5 }, weightG: 300 },
  { key: 'pouch', name: '파우치', category: 'belongings', shape: 'pouch', color: '#D9C2A7', dim: { w: 22, h: 14, d: 6 }, weightG: 120 },
  { key: 'medicine', name: '상비약', category: 'belongings', shape: 'pill', color: '#F7F3EC', dim: { w: 12, h: 8, d: 5 }, weightG: 100, aliases: ['의약품', '약'] },
  { key: 'sunglasses', name: '선글라스', category: 'belongings', shape: 'glasses', color: '#2B2B2B', dim: { w: 15, h: 6, d: 5 }, weightG: 60 },
  { key: 'hat', name: '모자', category: 'belongings', shape: 'hat', color: '#E3D3B8', dim: { w: 25, h: 18, d: 10 }, weightG: 120 },
  { key: 'cardcase', name: '명함 지갑', category: 'belongings', shape: 'wallet', color: '#2E2E2E', dim: { w: 10, h: 7, d: 1 }, weightG: 60 },

  { key: 'compress', name: '압축팩', category: 'travel', shape: 'bag', color: '#E6EEF2', dim: { w: 30, h: 40, d: 1 }, weightG: 80 },
  { key: 'neckpillow', name: '목베개', category: 'travel', shape: 'pillow', color: '#B7A7D6', dim: { w: 28, h: 25, d: 10 }, weightG: 250 },
  { key: 'eyemask', name: '안대', category: 'travel', shape: 'mask', color: '#34405A', dim: { w: 20, h: 9, d: 1 }, weightG: 20 },
  { key: 'adapter', name: '멀티 어댑터', category: 'travel', shape: 'adapter', color: '#F4F4F2', dim: { w: 7, h: 6, d: 5 }, weightG: 150 },
  { key: 'hotpack', name: '핫팩', category: 'travel', shape: 'pouch', color: '#F0B87A', dim: { w: 13, h: 10, d: 1 }, weightG: 50 },
  { key: 'lantern', name: '캠핑 랜턴', category: 'travel', shape: 'box', color: '#3D5A4C', dim: { w: 10, h: 15, d: 10 }, weightG: 350 },
  { key: 'trekpole', name: '등산 스틱', category: 'travel', shape: 'umbrella', color: '#5A5F66', dim: { w: 65, h: 6, d: 6 }, weightG: 450 },
  { key: 'ecobag', name: '접이식 장바구니', category: 'travel', shape: 'bag', color: '#E4D8BF', dim: { w: 12, h: 10, d: 3 }, weightG: 60 },
];
export const catalogByKey = (k?: string) => CATALOG.find((c) => c.key === k);

export const TRANSPORTS: { key: Transport; label: string }[] = [
  { key: 'plane', label: '비행기' },
  { key: 'train', label: '기차' },
  { key: 'bus', label: '버스' },
  { key: 'car', label: '자동차' },
  { key: 'ship', label: '선박' },
  { key: 'etc', label: '기타' },
];
export const transportLabel = (t: Transport) => TRANSPORTS.find((x) => x.key === t)?.label ?? t;

export const THEMES: { key: Theme; label: string; hint: string }[] = [
  { key: 'rest', label: '휴양', hint: '수영복 · 선크림' },
  { key: 'tour', label: '관광', hint: '편한 신발 · 보조배터리' },
  { key: 'shopping', label: '쇼핑', hint: '장바구니 · 여유 공간' },
  { key: 'business', label: '출장', hint: '정장 · 노트북' },
  { key: 'activity', label: '액티비티', hint: '운동화 · 방수 재킷' },
  { key: 'camping', label: '캠핑', hint: '랜턴 · 방한 장갑' },
  { key: 'hiking', label: '등산', hint: '등산화 · 방수 의류' },
  { key: 'long', label: '장기여행', hint: '압축팩 · 세면용품' },
  { key: 'medical', label: '병원', hint: '상비약 · 서류' },
  { key: 'etc', label: '기타', hint: '기본 준비물' },
];
export const themeLabel = (t: Theme) => THEMES.find((x) => x.key === t)?.label ?? t;

export type Climate = 'tropical' | 'temperate' | 'cold';
export interface City { name: string; country: string; intl: boolean; climate: Climate; en: string }
export const CITIES: City[] = [
  { name: '서울', country: '대한민국', intl: false, climate: 'temperate', en: 'SEOUL' },
  { name: '부산', country: '대한민국', intl: false, climate: 'temperate', en: 'BUSAN' },
  { name: '제주', country: '대한민국', intl: false, climate: 'temperate', en: 'JEJU' },
  { name: '강릉', country: '대한민국', intl: false, climate: 'temperate', en: 'GANGNEUNG' },
  { name: '여수', country: '대한민국', intl: false, climate: 'temperate', en: 'YEOSU' },
  { name: '도쿄', country: '일본', intl: true, climate: 'temperate', en: 'TOKYO' },
  { name: '오사카', country: '일본', intl: true, climate: 'temperate', en: 'OSAKA' },
  { name: '후쿠오카', country: '일본', intl: true, climate: 'temperate', en: 'FUKUOKA' },
  { name: '삿포로', country: '일본', intl: true, climate: 'cold', en: 'SAPPORO' },
  { name: '타이베이', country: '대만', intl: true, climate: 'temperate', en: 'TAIPEI' },
  { name: '방콕', country: '태국', intl: true, climate: 'tropical', en: 'BANGKOK' },
  { name: '다낭', country: '베트남', intl: true, climate: 'tropical', en: 'DANANG' },
  { name: '싱가포르', country: '싱가포르', intl: true, climate: 'tropical', en: 'SINGAPORE' },
  { name: '발리', country: '인도네시아', intl: true, climate: 'tropical', en: 'BALI' },
  { name: '파리', country: '프랑스', intl: true, climate: 'temperate', en: 'PARIS' },
  { name: '런던', country: '영국', intl: true, climate: 'temperate', en: 'LONDON' },
  { name: '로마', country: '이탈리아', intl: true, climate: 'temperate', en: 'ROME' },
  { name: '바르셀로나', country: '스페인', intl: true, climate: 'temperate', en: 'BARCELONA' },
  { name: '뉴욕', country: '미국', intl: true, climate: 'temperate', en: 'NEW YORK' },
  { name: '호놀룰루', country: '미국', intl: true, climate: 'tropical', en: 'HONOLULU' },
  { name: '시드니', country: '호주', intl: true, climate: 'temperate', en: 'SYDNEY' },
  { name: '헬싱키', country: '핀란드', intl: true, climate: 'cold', en: 'HELSINKI' },
];
export const cityOf = (name: string) => CITIES.find((c) => c.name === name);

export const SUITCASE_TYPES: { key: SuitcaseType; label: string; desc: string }[] = [
  { key: 'clamshell', label: '양문형', desc: '좌우 두 칸으로 펼쳐져요.' },
  { key: 'front', label: '단문형', desc: '한 쪽 덮개를 열어 한칸으로 사용해요.' },
];
export const typeLabel = (t: SuitcaseType) => SUITCASE_TYPES.find((x) => x.key === t)?.label ?? '양문형';

// 캐리어 색상: swatch = 선택 버튼 색, bg = 패킹 화면 배경색 (Figma 캐리어 이미지 9종과 짝)
export const CASE_COLORS: { key: CaseColor; label: string; swatch: string; bg: string }[] = [
  { key: 'red', label: '레드', swatch: '#E0704F', bg: '#EE8462' },
  { key: 'green', label: '그린', swatch: '#33473C', bg: '#5B7465' },
  { key: 'ivory', label: '아이보리', swatch: '#E5D9C2', bg: '#E5D9C2' },
  { key: 'blue', label: '블루', swatch: '#52668B', bg: '#6E80A2' },
  { key: 'mint', label: '민트', swatch: '#A9C7BA', bg: '#A9C7BA' },
  { key: 'yellow', label: '옐로', swatch: '#E5B94B', bg: '#E8C566' },
  { key: 'black', label: '블랙', swatch: '#232323', bg: '#4A4A4A' },
  { key: 'purple', label: '퍼플', swatch: '#A06AD9', bg: '#8F74C6' },
  { key: 'pink', label: '핑크', swatch: '#F3A6BC', bg: '#F0A9BC' },
];
export const caseColor = (c?: string) => CASE_COLORS.find((x) => x.key === c) ?? CASE_COLORS[7];

// 인치별 추정값. 제조사·모델마다 다르므로 반드시 사용자가 수정할 수 있어야 합니다.
export const SIZE_PRESETS: Record<number, { outer: Dim; capacityL: number; selfWeightKg: number }> = {
  16: { outer: { w: 29, h: 42, d: 20 }, capacityL: 22, selfWeightKg: 2.2 },
  18: { outer: { w: 33, h: 48, d: 21 }, capacityL: 30, selfWeightKg: 2.6 },
  20: { outer: { w: 38, h: 55, d: 22 }, capacityL: 38, selfWeightKg: 2.9 },
  22: { outer: { w: 40, h: 60, d: 24 }, capacityL: 48, selfWeightKg: 3.3 },
  24: { outer: { w: 44, h: 66, d: 26 }, capacityL: 62, selfWeightKg: 3.7 },
  26: { outer: { w: 47, h: 70, d: 28 }, capacityL: 78, selfWeightKg: 4.1 },
  28: { outer: { w: 50, h: 76, d: 30 }, capacityL: 95, selfWeightKg: 4.5 },
  30: { outer: { w: 53, h: 80, d: 32 }, capacityL: 110, selfWeightKg: 5.0 },
};
export const innerFromOuter = (o: Dim): Dim => ({ w: Math.max(5, o.w - 4), h: Math.max(5, o.h - 8), d: Math.max(5, o.d - 4) });

// 공식 출처 링크(홈페이지). 세부 규정 페이지 주소는 바뀔 수 있어 홈페이지로 연결합니다.
export const OFFICIAL_LINKS = [
  { label: '대한항공', url: 'https://www.koreanair.com' },
  { label: '아시아나항공', url: 'https://flyasiana.com' },
  { label: '인천국제공항', url: 'https://www.airport.kr' },
  { label: '한국공항공사', url: 'https://www.airport.co.kr' },
];

export interface RegEntry {
  id: string;
  cat: string;
  name: string;
  keywords: string[];
  cabin: 'yes' | 'cond' | 'no';
  checked: 'yes' | 'cond' | 'no';
  condition: string;
  caution: string;
}
export const REG_CATS = ['액체류', '보조배터리', '전자기기', '화장품', '음식물', '의약품', '날카로운 물건', '기타'];
export const REG_CHECKED_AT = '2026-06 (작성 기준, 실시간 연동 아님)';

// 예시 데이터: 국제선에서 일반적으로 안내되는 내용을 요약한 것입니다.
// 항공사·노선·출발 국가에 따라 다르며, 실제 규정 데이터는 연결되어 있지 않습니다.
export const REGULATIONS: RegEntry[] = [
  { id: 'liq', cat: '액체류', name: '액체·젤·스프레이', keywords: ['샴푸', '로션', '물', '음료', '치약', '바디워시'], cabin: 'cond', checked: 'yes', condition: '국제선 기내: 개별 용기 100ml 이하, 1L 이하 투명 지퍼백 1개에 담는 방식이 일반적', caution: '용기 크기 기준이라 내용물이 조금 남은 큰 용기도 제한될 수 있어요. 국내선은 기준이 다를 수 있어요.' },
  { id: 'pb', cat: '보조배터리', name: '보조배터리(리튬)', keywords: ['배터리', '보조배터리', '파워뱅크'], cabin: 'cond', checked: 'no', condition: '기내 휴대만 가능한 경우가 일반적. 용량(Wh)에 따라 개수 제한·항공사 승인 필요', caution: '위탁 수하물에 넣으면 안 돼요. 단자 보호, 기내 사용 금지 등 항공사별 추가 규정을 확인하세요.' },
  { id: 'laptop', cat: '전자기기', name: '노트북·태블릿', keywords: ['노트북', '태블릿', '아이패드'], cabin: 'yes', checked: 'cond', condition: '기내 휴대 권장. 위탁 시 전원을 완전히 끄고 파손 방지 포장', caution: '보안검색 때 가방에서 꺼내야 할 수 있어요.' },
  { id: 'ecig', cat: '전자기기', name: '전자담배', keywords: ['전자담배', '베이프'], cabin: 'cond', checked: 'no', condition: '몸에 지니거나 기내 휴대만 허용되는 경우가 일반적', caution: '기내 사용·충전은 금지돼요. 도착 국가 반입 규정도 확인하세요.' },
  { id: 'cos', cat: '화장품', name: '스킨·로션·선크림', keywords: ['선크림', '로션', '스킨', '파운데이션'], cabin: 'cond', checked: 'yes', condition: '액체류 기준 적용 (국제선 기내 100ml 이하 용기)', caution: '쿠션·파운데이션처럼 크림 형태도 액체류로 보는 경우가 많아요.' },
  { id: 'spray', cat: '화장품', name: '헤어 스프레이·향수', keywords: ['스프레이', '향수', '미스트'], cabin: 'cond', checked: 'cond', condition: '기내: 액체류 기준. 위탁: 개당·총량 제한이 있는 경우가 많음', caution: '인화성 표시가 있는 스프레이는 반입이 안 될 수 있어요.' },
  { id: 'food-solid', cat: '음식물', name: '과자·빵 등 고체 음식', keywords: ['과자', '빵', '간식'], cabin: 'yes', checked: 'yes', condition: '일반적으로 반입 가능', caution: '도착 국가의 검역 규정(육류·과일 등)은 별도로 확인해야 해요.' },
  { id: 'food-liquid', cat: '음식물', name: '김치·소스·잼 등', keywords: ['김치', '소스', '잼', '고추장'], cabin: 'cond', checked: 'yes', condition: '기내는 액체류 기준 적용', caution: '위탁 시 새지 않도록 밀봉하세요. 검역 대상인지 확인하세요.' },
  { id: 'med', cat: '의약품', name: '처방약·상비약', keywords: ['약', '의약품', '상비약', '감기약'], cabin: 'cond', checked: 'yes', condition: '여행 중 필요한 양은 기내 휴대 가능한 경우가 많음. 액체 의약품은 증빙을 요구할 수 있음', caution: '영문 처방전이나 진단서를 챙기면 좋아요. 국가별 반입 금지 성분이 있을 수 있어요.' },
  { id: 'knife', cat: '날카로운 물건', name: '칼·커터', keywords: ['칼', '커터', '맥가이버'], cabin: 'no', checked: 'yes', condition: '기내 반입 불가가 일반적. 위탁 시 날을 감싸서 포장', caution: '' },
  { id: 'scissors', cat: '날카로운 물건', name: '가위·손톱깎이', keywords: ['가위', '손톱깎이'], cabin: 'cond', checked: 'yes', condition: '날 길이 등에 따라 기내 허용 여부가 국가·공항마다 다름', caution: '보안검색에서 회수될 수 있어요. 애매하면 위탁 수하물에 넣으세요.' },
  { id: 'lighter', cat: '기타', name: '라이터·성냥', keywords: ['라이터', '성냥'], cabin: 'cond', checked: 'no', condition: '1인 1개 몸에 지니는 것만 허용되는 경우가 일반적', caution: '위탁 수하물에는 넣을 수 없어요.' },
  { id: 'umbrella', cat: '기타', name: '우산', keywords: ['우산', '양산'], cabin: 'yes', checked: 'yes', condition: '일반적으로 반입 가능', caution: '끝이 뾰족한 장우산은 제한될 수 있어요.' },
];

// 추천 규칙 (AI 생성 아님 — 자체 규칙)
export interface Rec { key: string; reason: string; qty?: number }
export function recommend(opts: { themes: Theme[]; transport: Transport; days: number; month: number; dest?: string }): Rec[] {
  const { themes, transport, days, month } = opts;
  const city = opts.dest ? cityOf(opts.dest) : undefined;
  const out: Rec[] = [];
  const add = (key: string, reason: string, qty?: number) => {
    if (!out.find((r) => r.key === key)) out.push({ key, reason, qty });
  };
  const nights = Math.max(1, days);
  add('under', `${nights}일 일정 기준`, Math.min(nights, 10));
  add('socks', `${nights}일 일정 기준`, Math.min(nights, 10));
  add('tee', '기본 의류', Math.min(Math.ceil(nights / 2) + 1, 6));
  add('pants', '기본 의류', nights > 4 ? 2 : 1);
  add('toothbrush', '기본 세면용품');
  add('toothpaste', '기본 세면용품');
  add('charger', '기본 전자기기');
  add('medicine', '기본 소지품');
  add('wallet', '기본 소지품');
  if (city?.intl || transport === 'plane' || transport === 'ship') {
    if (city?.intl) {
      add('passport', '해외 여행지');
      add('adapter', '해외 여행지 전원 규격 확인');
    }
  }
  if (transport === 'plane') {
    add('neckpillow', '비행기 이동');
    add('eyemask', '비행기 이동');
    add('battery', '이동 중 충전 (기내 휴대만 가능할 수 있어요)');
  }
  if (transport === 'train' || transport === 'bus') add('battery', '장시간 이동');
  if (transport === 'car') add('slippers', '자동차 이동 시 편한 신발');
  const winter = [12, 1, 2].includes(month);
  const summer = [6, 7, 8].includes(month);
  const cold = city?.climate === 'cold' || (winter && city?.climate !== 'tropical');
  const hot = city?.climate === 'tropical' || (summer && city?.climate !== 'cold');
  if (cold) {
    add('coat', winter ? '겨울철' : '추운 지역');
    add('gloves', '방한용품');
    add('hotpack', '방한용품');
    add('longtee', '추운 날씨');
  }
  if (hot) {
    add('sunscreen', '더운 날씨');
    add('sunglasses', '햇빛이 강한 날씨');
    add('hat', '햇빛이 강한 날씨');
  }
  if ([6, 7, 9].includes(month) || city?.climate === 'tropical') add('umbrella', '비가 잦은 시기');
  for (const t of themes) {
    if (t === 'rest') { add('swim', '휴양'); add('sunscreen', '휴양'); add('sandals', '휴양'); add('sunglasses', '휴양'); }
    if (t === 'tour') { add('sneakers', '관광 — 오래 걷기'); add('battery', '관광 — 지도·사진'); add('camera', '관광'); }
    if (t === 'shopping') { add('ecobag', '쇼핑 — 짐이 늘어날 수 있어요'); add('compress', '쇼핑 — 공간 확보'); }
    if (t === 'business') { add('suit', '출장'); add('laptop', '출장'); add('dress-shoes', '출장'); add('shirt', '출장', Math.min(nights, 5)); add('cardcase', '출장'); }
    if (t === 'activity') { add('sneakers', '액티비티'); add('rainwear', '액티비티'); add('sunscreen', '야외 활동'); }
    if (t === 'camping') { add('lantern', '캠핑'); add('rainwear', '캠핑'); add('gloves', '캠핑 — 밤 기온'); add('hotpack', '캠핑 — 밤 기온'); }
    if (t === 'hiking') { add('hiking-boots', '등산'); add('rainwear', '등산 — 방수 의류'); add('trekpole', '등산'); add('hat', '등산'); }
    if (t === 'medical') { add('medicine', '병원 — 복용 중인 약'); add('pouch', '병원 — 서류·처방전 보관'); add('pajama', '병원 — 편한 옷'); add('slippers', '병원'); add('charger', '병원'); }
    if (t === 'long') { add('compress', '장기 여행'); add('shampoo', '장기 여행'); add('bodywash', '장기 여행'); add('pajama', '장기 여행'); add('towel', '장기 여행'); }
  }
  return out;
}

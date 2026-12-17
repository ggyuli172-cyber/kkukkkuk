import React from 'react';
import type { Item } from './types';
import { catalogByKey, type Shape } from './data';

const S = { stroke: '#2B2622', strokeWidth: 2.6, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

function shapeBody(shape: Shape, c: string) {
  switch (shape) {
    case 'tee':
      return <path {...S} fill={c} d="M34 14l-22 12 8 16 8-4v46h44V38l8 4 8-16-22-12c-2 7-8 11-16 11s-14-4-16-11z" />;
    case 'long':
      return <path {...S} fill={c} d="M34 14L16 22 6 70l10 3 10-36v47h48V39l10 34 10-3-10-48-18-8c-2 7-8 11-16 11s-14-4-16-11z" />;
    case 'shirt':
      return (
        <g>
          <path {...S} fill={c} d="M34 12L14 22l6 18 8-4v50h44V36l8 4 6-18-20-10-16 12z" />
          <path {...S} fill="none" d="M34 12l16 12 16-12M50 24v60" />
        </g>
      );
    case 'pants':
      return <path {...S} fill={c} d="M28 10h44l6 78H58L50 40l-8 48H22z" />;
    case 'coat':
      return (
        <g>
          <path {...S} fill={c} d="M36 8L16 18 10 88h80L84 18 64 8 50 22z" />
          <path {...S} fill="none" d="M50 22v66M36 8l14 30 14-30" />
          <circle cx="44" cy="54" r="2.4" fill="#2B2622" />
          <circle cx="44" cy="68" r="2.4" fill="#2B2622" />
        </g>
      );
    case 'under':
      return <path {...S} fill={c} d="M14 28h72l-4 18c-10 4-18 14-20 28H38c-2-14-10-24-20-28z" />;
    case 'socks':
      return (
        <g>
          <path {...S} fill={c} d="M24 10h22v44c0 6 2 9 8 13l8 6c6 5 2 15-6 13l-22-8c-8-3-10-8-10-16z" />
          <path {...S} fill="none" d="M24 20h22" />
        </g>
      );
    case 'sneaker':
      return (
        <g>
          <path {...S} fill={c} d="M10 66c0-14 4-28 10-34h18c4 8 10 12 20 14l22 6c8 2 12 8 12 14v6H10z" />
          <path {...S} fill="#F7F3EC" d="M10 66h82v10H10z" />
          <path {...S} fill="none" d="M38 40l8 4M34 46l8 4M30 52l8 4" />
        </g>
      );
    case 'shoe':
      return (
        <g>
          <path {...S} fill={c} d="M8 62c0-10 6-20 16-22 10 4 20 6 30 6 14 0 30 6 38 16v10H8z" />
          <path {...S} fill="#2B2622" d="M8 72h84v6H8z" />
        </g>
      );
    case 'sandal':
      return (
        <g>
          <path {...S} fill="#F2E6D6" d="M12 70c0-12 10-18 40-18s38 6 38 18-10 14-38 14-40-2-40-14z" />
          <path {...S} fill={c} d="M30 54c2-12 10-18 20-18s16 6 18 18M40 54V40" />
        </g>
      );
    case 'slipper':
      return (
        <g>
          <path {...S} fill="#F2EEE6" d="M10 66c0-10 12-16 42-16s38 6 38 16-10 14-38 14-42-4-42-14z" />
          <path {...S} fill={c} d="M50 50c0-10 10-16 22-14 12 2 18 12 18 22-8-6-24-8-40-8z" />
        </g>
      );
    case 'charger':
      return (
        <g>
          <rect {...S} fill={c} x="26" y="30" width="48" height="44" rx="10" />
          <path {...S} fill="none" d="M40 30V14M60 30V14" />
          <path {...S} fill="none" d="M50 74c0 10 6 14 14 14" />
        </g>
      );
    case 'battery':
      return (
        <g>
          <rect {...S} fill={c} x="14" y="24" width="72" height="52" rx="10" />
          <circle cx="72" cy="38" r="3" fill="#9CE37D" />
          <rect x="26" y="58" width="22" height="6" rx="3" fill="#ffffff55" />
        </g>
      );
    case 'laptop':
      return (
        <g>
          <rect {...S} fill={c} x="16" y="18" width="68" height="46" rx="5" />
          <rect x="22" y="24" width="56" height="34" rx="2" fill="#2B2622" opacity=".82" />
          <path {...S} fill={c} d="M6 70h88l-6 10H12z" />
        </g>
      );
    case 'earphone':
      return (
        <g>
          <rect {...S} fill={c} x="20" y="34" width="60" height="40" rx="20" />
          <path {...S} fill="none" d="M20 54h60" />
        </g>
      );
    case 'brush':
      return (
        <g>
          <rect {...S} fill={c} x="8" y="44" width="62" height="12" rx="6" />
          <rect {...S} fill="#FFFFFF" x="70" y="38" width="22" height="18" rx="3" />
        </g>
      );
    case 'tube':
      return (
        <g>
          <path {...S} fill={c} d="M30 10h40l-4 62H34z" />
          <rect {...S} fill="#2B2622" x="38" y="72" width="24" height="16" rx="3" />
          <path {...S} fill="none" d="M30 18h40" />
        </g>
      );
    case 'bottle':
      return (
        <g>
          <rect {...S} fill={c} x="28" y="30" width="44" height="60" rx="10" />
          <rect {...S} fill="#2B2622" x="40" y="10" width="20" height="20" rx="3" />
          <rect x="36" y="50" width="28" height="18" rx="3" fill="#ffffffaa" />
        </g>
      );
    case 'lipstick':
      return (
        <g>
          <rect {...S} fill="#2B2622" x="36" y="48" width="28" height="42" rx="4" />
          <path {...S} fill={c} d="M40 48V24l20-12v36z" />
        </g>
      );
    case 'compact':
      return (
        <g>
          <circle {...S} fill={c} cx="50" cy="52" r="36" />
          <circle cx="50" cy="52" r="22" fill="#ffffff66" />
        </g>
      );
    case 'perfume':
      return (
        <g>
          <rect {...S} fill={c} x="20" y="36" width="60" height="54" rx="12" />
          <rect {...S} fill="#2B2622" x="40" y="14" width="20" height="22" rx="4" />
        </g>
      );
    case 'passport':
      return (
        <g>
          <rect {...S} fill={c} x="22" y="10" width="56" height="80" rx="5" />
          <circle cx="50" cy="44" r="12" fill="none" stroke="#E8C86A" strokeWidth="2.6" />
          <rect x="38" y="66" width="24" height="4" rx="2" fill="#E8C86A" />
        </g>
      );
    case 'wallet':
      return (
        <g>
          <rect {...S} fill={c} x="12" y="24" width="76" height="54" rx="8" />
          <path {...S} fill="none" d="M12 42h76" />
          <rect {...S} fill="#ffffff44" x="62" y="48" width="26" height="16" rx="4" />
        </g>
      );
    case 'umbrella':
      return (
        <g>
          <path {...S} fill={c} d="M10 46l64-14c6-1 10 3 10 8v20c0 5-4 9-10 8L10 54z" />
          <path {...S} fill="none" d="M10 50H4M84 50h8" />
        </g>
      );
    case 'pouch':
      return (
        <g>
          <path {...S} fill={c} d="M10 30h80l-4 50c0 4-3 6-6 6H20c-3 0-6-2-6-6z" />
          <path {...S} fill="none" d="M12 40h76" />
          <circle cx="78" cy="35" r="3" fill="#2B2622" />
        </g>
      );
    case 'pill':
      return (
        <g>
          <rect {...S} fill={c} x="14" y="26" width="72" height="54" rx="8" />
          <path {...S} fill="#EF6A4C" stroke="none" d="M44 42h12v8h8v12h-8v8H44v-8h-8V50h8z" />
        </g>
      );
    case 'bag':
      return (
        <g>
          <rect {...S} fill={c} x="14" y="26" width="72" height="62" rx="6" />
          <path {...S} fill="none" d="M34 26c0-14 32-14 32 0" />
        </g>
      );
    case 'pillow':
      return <path {...S} fill={c} d="M50 12c22 0 40 16 40 38 0 14-8 26-18 30-6 2-10-4-8-10 2-8 4-12 4-18 0-10-8-16-18-16s-18 6-18 16c0 6 2 10 4 18 2 6-2 12-8 10-10-4-18-16-18-30 0-22 18-38 40-38z" />;
    case 'mask':
      return (
        <g>
          <path {...S} fill={c} d="M10 40c10-8 28-10 40-4 12-6 30-4 40 4v14c-10 12-28 14-40 6-12 8-30 6-40-6z" />
          <path {...S} fill="none" d="M4 46h6M90 46h6" />
        </g>
      );
    case 'adapter':
      return (
        <g>
          <rect {...S} fill={c} x="22" y="22" width="56" height="56" rx="10" />
          <circle cx="40" cy="44" r="4" fill="#2B2622" />
          <circle cx="60" cy="44" r="4" fill="#2B2622" />
          <rect x="44" y="58" width="12" height="6" rx="2" fill="#2B2622" />
        </g>
      );
    case 'hat':
      return (
        <g>
          <path {...S} fill={c} d="M24 58c0-20 12-34 26-34s26 14 26 34z" />
          <path {...S} fill={c} d="M8 62c10-6 74-6 84 0-4 8-76 8-84 0z" />
        </g>
      );
    case 'glasses':
      return (
        <g>
          <circle {...S} fill={c} cx="30" cy="52" r="16" />
          <circle {...S} fill={c} cx="70" cy="52" r="16" />
          <path {...S} fill="none" d="M46 50c2-3 6-3 8 0M14 48L6 40M86 48l8-8" />
        </g>
      );
    default:
      return <rect {...S} fill={c} x="18" y="24" width="64" height="56" rx="10" />;
  }
}

export function ShapeArt({ shape, color, size = 56 }: { shape: Shape; color: string; size?: number | string }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden preserveAspectRatio="xMidYMid meet">
      {shapeBody(shape, color)}
    </svg>
  );
}

/** 물건 이미지: 배경 제거 이미지 → 원본 → 카탈로그 일러스트 순 */
export function ItemArt({ item, size = 56, fill }: { item: Item; size?: number; fill?: boolean }) {
  const st: React.CSSProperties = fill ? { width: '100%', height: '100%', objectFit: 'contain' } : { width: size, height: size, objectFit: 'contain' };
  if (item.cutoutImage) return <img src={item.cutoutImage} alt="" style={st} draggable={false} />;
  if (item.originalImage) return <img src={item.originalImage} alt="" style={{ ...st, borderRadius: 10 }} draggable={false} />;
  const c = catalogByKey(item.catalogKey);
  return <ShapeArt shape={c?.shape ?? 'box'} color={item.color ?? c?.color ?? '#E9D9BF'} size={fill ? '100%' : size} />;
}


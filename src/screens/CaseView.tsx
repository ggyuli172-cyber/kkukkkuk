import React, { useLayoutEffect, useRef, useState } from 'react';
import type { Item, Placement, Suitcase } from '../types';
import { footprint, panesOf, type Pane } from '../packing';
import { ItemArt } from '../illus';
import { openCase } from '../assets';
import { caseColor } from '../data';

export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/** 이미지 위 칸의 실제 px 영역과 cm→px 배율 */
export function paneGeom(pn: Pane, imgW: number, imgH: number) {
  const bw = pn.box.w * imgW;
  const bh = pn.box.h * imgH;
  const scale = Math.min(bw / pn.w, bh / pn.h);
  const w = pn.w * scale;
  const h = pn.h * scale;
  return { left: pn.box.l * imgW + (bw - w) / 2, top: pn.box.t * imgH + (bh - h) / 2, w, h, scale };
}

export const IMG_RATIO = { clamshell: 239 / 320, front: 640 / 700 };

export function Piece({ p, it, scale, sel, dragging, kkuk, onPointerDown }: { p: Placement; it: Item; scale: number; sel?: boolean; dragging?: boolean; kkuk?: boolean; onPointerDown?: (e: React.PointerEvent) => void }) {
  const f = footprint(it, p.rot);
  const sw = p.rot === 90 || p.rot === 270;
  const W = f.w * scale;
  const H = f.h * scale;
  return (
    <div
      className={`piece ${sel ? 'sel' : ''} ${kkuk ? 'kkuk' : ''}`}
      style={{ left: p.x * scale, top: p.y * scale, width: Math.max(W, 14), height: Math.max(H, 14), opacity: dragging ? 0.25 : 1 }}
      onPointerDown={onPointerDown}
      role={onPointerDown ? 'button' : undefined}
      aria-label={`${it.name}${p.qty > 1 ? ` ${p.qty}개` : ''}`}
    >
      <div className="art" style={{ width: sw ? H : W, height: sw ? W : H, transform: `translate(-50%,-50%) rotate(${p.rot}deg)` }}>
        <ItemArt item={it} fill />
      </div>
      {p.qty > 1 && <span className="q">×{p.qty}</span>}
    </div>
  );
}

/** 정적인 캐리어 썸네일 (비교·스토리용) */
export function CaseMini({ s, placements, items, bg = true }: { s?: Suitcase; placements: Placement[]; items: Item[]; bg?: boolean }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const type = s?.type ?? 'clamshell';
  const ratio = IMG_RATIO[type];
  const imgW = type === 'front' ? width * 0.62 : width * 0.96;
  const imgH = imgW * ratio;
  const panes = panesOf(s);
  return (
    <div ref={ref} className="casemini" style={{ background: bg ? caseColor(s?.color).bg : undefined }}>
      <div className="case-img" style={{ width: imgW, height: imgH }}>
        <img src={openCase(type)} alt="" />
        {width > 0 &&
          panes.map((pn, i) => {
            const g = paneGeom(pn, imgW, imgH);
            return (
              <div key={i} className="pane static" style={{ left: g.left, top: g.top, width: g.w, height: g.h }}>
                {placements.filter((p) => p.pane === i).map((p) => {
                  const it = items.find((x) => x.id === p.itemId);
                  return it ? <Piece key={p.uid} p={p} it={it} scale={g.scale} /> : null;
                })}
              </div>
            );
          })}
      </div>
    </div>
  );
}

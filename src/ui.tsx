import React, { createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, X, Check, Info, AlertTriangle, CheckCircle2, Search, PenLine } from 'lucide-react';
import type { Theme } from './types';

// ---------------- 라우팅 ----------------
export type Route =
  | { name: 'home' }
  | { name: 'story' }
  | { name: 'alerts' }
  | { name: 'settings' }
  | { name: 'newtrip'; copyFrom?: string }
  | { name: 'loading'; tripId: string }
  | { name: 'suitcase'; tripId: string; fromWizard?: boolean }
  | { name: 'pack'; tripId: string; day?: number }
  | { name: 'additem'; tripId: string; mode: 'camera' | 'album' | 'library' | 'manual' }
  | { name: 'compare'; tripId: string; day?: number }
  | { name: 'regs' }
  | { name: 'weight'; tripId?: string }
  | { name: 'recommend'; tripId?: string; theme?: Theme }
  | { name: 'storyDetail'; tripId: string };

export interface Nav {
  push: (r: Route) => void;
  back: () => void;
  replace: (r: Route) => void;
  reset: (r: Route) => void;
  toast: (m: string) => void;
  /** 오버레이(시트·대화상자)가 열려 있으면 뒤로가기가 먼저 닫도록 등록 */
  registerOverlay: (id: string, close: () => void) => () => void;
}
export const NavCtx = createContext<Nav | null>(null);
export const useNav = () => useContext(NavCtx)!;

/** 화면이 현재 최상단인지 (숨겨진 화면에서 단축키 등을 막기 위함) */
export const ActiveCtx = createContext(true);
export const useActive = () => useContext(ActiveCtx);

// ---------------- 상단 내비 ----------------
export function Nav({ title, left = 'back', right, gray, onLeft }: { title?: React.ReactNode; left?: 'back' | 'close' | 'none'; right?: React.ReactNode; gray?: boolean; onLeft?: () => void }) {
  const nav = useNav();
  return (
    <header className={`nav ${gray ? 'gray' : ''}`}>
      {left !== 'none' && (
        <button className={`icbtn ${gray ? 'round' : ''}`} aria-label={left === 'close' ? '닫기' : '뒤로가기'} onClick={onLeft ?? nav.back}>
          {left === 'close' ? <X size={28} strokeWidth={1.6} /> : <ChevronLeft size={gray ? 24 : 30} strokeWidth={1.6} />}
        </button>
      )}
      {title !== undefined && <h1 className="ell">{title}</h1>}
      <div className="r">{right}</div>
    </header>
  );
}

// ---------------- 버튼 ----------------
type BtnKind = 'primary' | 'secondary' | 'white' | 'outline' | 'danger';
export function Btn({ kind = 'primary', block, loading, className = '', children, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: BtnKind; block?: boolean; loading?: boolean }) {
  return (
    <button className={`btn ${kind} ${block ? 'block' : ''} ${loading ? 'loading' : ''} ${className}`} aria-busy={loading || undefined} {...rest}>
      {loading ? <span className="spin" aria-hidden /> : children}
    </button>
  );
}

export function Chip({ on, className = '', ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { on?: boolean }) {
  return <button className={`chip ${on ? 'on' : ''} ${className}`} aria-pressed={!!on} {...rest} />;
}

export function Tag({ tone = 'lime', children, icon }: { tone?: 'lime' | 'g' | 'w' | 'b' | 'right' | 'wrong' | 'line'; children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <span className={`tag ${tone}`}>
      {icon}
      {children}
    </span>
  );
}

/**
 * 가로 슬라이드 영역 — 화면 폭보다 내용이 많을 때 옆으로 넘겨 보기
 * - 터치: 손가락으로 밀기(세로 스크롤과 독립, 스냅)
 * - 마우스: 끌어서 넘기기 · 좌우 화살표 버튼 · Shift+휠/트랙패드 가로 스크롤
 * - 끌어서 넘긴 직후에는 항목 클릭이 실행되지 않음
 * - 넘칠 때만 가장자리를 흐리게 해서 더 있다는 걸 보여줌
 */
export function HScroll({ children, className = 'hscroll', style, wrapStyle, innerRef, arrowTop, label, role }: { children: React.ReactNode; className?: string; style?: React.CSSProperties; wrapStyle?: React.CSSProperties; innerRef?: React.MutableRefObject<HTMLDivElement | null>; arrowTop?: number; label?: string; role?: string }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [edge, setEdge] = useState({ l: false, r: false });
  const drag = useRef<{ x: number; sl: number; moved: boolean; id: number } | null>(null);
  const suppress = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      const l = el.scrollLeft > 2;
      const r = max > 2 && el.scrollLeft < max - 2;
      setEdge((p) => (p.l === l && p.r === r ? p : { l, r }));
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    Array.from(el.children).forEach((c) => ro.observe(c));
    const mo = new MutationObserver(() => { Array.from(el.children).forEach((c) => ro.observe(c)); update(); });
    mo.observe(el, { childList: true });
    return () => { el.removeEventListener('scroll', update); ro.disconnect(); mo.disconnect(); };
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const el = ref.current!;
    if (el.scrollWidth <= el.clientWidth) return;
    drag.current = { x: e.clientX, sl: el.scrollLeft, moved: false, id: e.pointerId };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const el = ref.current!;
    if (!d.moved && Math.abs(dx) > 5) {
      d.moved = true;
      el.setPointerCapture(e.pointerId);
      el.classList.add('dragging');
    }
    if (d.moved) el.scrollLeft = d.sl - dx;
  };
  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    const el = ref.current!;
    el.classList.remove('dragging');
    if (d.moved) {
      suppress.current = true;
      setTimeout(() => (suppress.current = false), 0);
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    }
  };
  const onClickCapture = (e: React.MouseEvent) => {
    if (suppress.current) { e.preventDefault(); e.stopPropagation(); suppress.current = false; }
  };
  const page = (dir: 1 | -1) => {
    const el = ref.current!;
    el.scrollBy({ left: dir * Math.max(120, el.clientWidth * 0.7), behavior: 'smooth' });
  };

  return (
    <div className={`hsw ${edge.l ? 'fl' : ''} ${edge.r ? 'fr' : ''}`} style={wrapStyle}>
      <div
        className={className}
        style={style}
        role={role}
        aria-label={label}
        ref={(n) => { ref.current = n; if (innerRef) innerRef.current = n; }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={onClickCapture}
        onDragStart={(e) => drag.current && e.preventDefault()}
      >
        {children}
      </div>
      {edge.l && (
        <button type="button" className="hs-arrow l" style={arrowTop != null ? { top: arrowTop } : undefined} aria-label="왼쪽으로 넘기기" tabIndex={-1} onClick={() => page(-1)}>
          <ChevronLeft size={18} strokeWidth={2} />
        </button>
      )}
      {edge.r && (
        <button type="button" className="hs-arrow r" style={arrowTop != null ? { top: arrowTop } : undefined} aria-label="오른쪽으로 넘기기" tabIndex={-1} onClick={() => page(1)}>
          <ChevronRight size={18} strokeWidth={2} />
        </button>
      )}
    </div>
  );
}

/** 가로 칩 스크롤 — 선택된 칩이 화면 밖이면 보이도록 스크롤 */
export function ChipRow({ children, activeKey }: { children: React.ReactNode; activeKey?: string | number }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const box = ref.current;
    const el = box?.querySelector('.chip.on') as HTMLElement | null;
    if (!box || !el) return;
    // scrollIntoView는 세로 스크롤까지 움직일 수 있어 가로만 직접 계산
    const l = el.offsetLeft - 20, r = el.offsetLeft + el.offsetWidth + 20 - box.clientWidth;
    if (box.scrollLeft > l) box.scrollTo({ left: l, behavior: 'smooth' });
    else if (box.scrollLeft < r) box.scrollTo({ left: r, behavior: 'smooth' });
  }, [activeKey]);
  return (
    <HScroll innerRef={ref} role="tablist">
      {children}
    </HScroll>
  );
}

/**
 * 소리 없이 자동으로 반복 재생되는 영상
 * - 모바일(iOS·안드로이드 웹뷰)에서도 자동 재생되도록 muted·playsInline을 직접 지정
 * - 화면이 다시 보이거나 앱으로 돌아오면 이어서 재생
 * - 영상을 못 불러오면 첫 장면(poster)이 그대로 보임
 */
export function LoopVideo({ src, poster, className }: { src: string; poster?: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true;
    v.defaultMuted = true;
    const play = () => { if (v.paused) v.play().catch(() => {}); };
    play();
    const onVis = () => document.visibilityState === 'visible' && play();
    document.addEventListener('visibilitychange', onVis);
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && play());
    io.observe(v);
    return () => { document.removeEventListener('visibilitychange', onVis); io.disconnect(); };
  }, [src]);
  return <video ref={ref} className={className} src={src} poster={poster} autoPlay muted loop playsInline preload="auto" aria-hidden="true" disablePictureInPicture />;
}

// ---------------- 입력 ----------------
export function TextInput({ value, onChange, placeholder, icon = true, maxLength, err, inputMode, autoFocus, onEnter }: { value: string; onChange: (v: string) => void; placeholder?: string; icon?: boolean; maxLength?: number; err?: boolean; inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode']; autoFocus?: boolean; onEnter?: () => void }) {
  return (
    <label className={`inp ${err ? 'err' : ''}`}>
      {icon && <PenLine size={18} strokeWidth={1.6} color="#3a3a3a" />}
      <input value={value} placeholder={placeholder} maxLength={maxLength} inputMode={inputMode} autoFocus={autoFocus} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && onEnter?.()} enterKeyHint="done" />
    </label>
  );
}

/** 숫자 입력 — 숫자·소수점만 허용 */
export function NumInput({ value, onChange, unit, placeholder = '숫자 입력', center, decimals = 1, max = 99999, label, ariaLabel }: { value: number | null | undefined; onChange: (v: number | null) => void; unit?: string; placeholder?: string; center?: boolean; decimals?: number; max?: number; label?: string; ariaLabel?: string }) {
  const [txt, setTxt] = useState(value === null || value === undefined ? '' : String(value));
  const focused = useRef(false);
  useEffect(() => {
    if (!focused.current) setTxt(value === null || value === undefined ? '' : String(value));
  }, [value]);
  const input = (
    <label className={`inp ${center ? 'center' : ''}`}>
      <input
        inputMode={decimals ? 'decimal' : 'numeric'}
        value={txt}
        placeholder={placeholder}
        aria-label={ariaLabel ?? label}
        onFocus={() => (focused.current = true)}
        onBlur={() => {
          focused.current = false;
          setTxt(value === null || value === undefined ? '' : String(value));
        }}
        onChange={(e) => {
          let t = e.target.value.replace(/[^0-9.]/g, '');
          if (!decimals) t = t.replace(/\./g, '');
          const parts = t.split('.');
          if (parts.length > 2) t = parts[0] + '.' + parts.slice(1).join('');
          if (parts[1] && parts[1].length > decimals) t = parts[0] + '.' + parts[1].slice(0, decimals);
          setTxt(t);
          if (t === '' || t === '.') return onChange(null);
          onChange(Math.min(max, Number(t)));
        }}
      />
      {unit && <span className="u">{unit}</span>}
    </label>
  );
  if (!label) return input;
  return (
    <div className="field">
      <span className="lb">{label}</span>
      {input}
    </div>
  );
}

export interface Opt { value: string; label: string; group?: string }
/** 드롭다운 — 하단 공간이 부족하면 위로 펼침, 항목이 많으면 검색 */
export function Dropdown({ value, options, placeholder, onChange, allowCustom, customLabel = '직접 입력' }: { value: string; options: Opt[]; placeholder: string; onChange: (v: string) => void; allowCustom?: boolean; customLabel?: string }) {
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const [q, setQ] = useState('');
  const [custom, setCustom] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const nav = useNav();
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const off = nav.registerOverlay(id, () => setOpen(false));
    const h = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('pointerdown', h);
    return () => {
      off();
      document.removeEventListener('pointerdown', h);
    };
  }, [open]);
  const known = options.some((o) => o.value === value);
  if (custom || (value && !known && allowCustom)) {
    return (
      <div className="row" style={{ gap: 4 }}>
        <label className="inp" style={{ height: 40, flex: 1, padding: '0 10px' }}>
          <input autoFocus={custom} value={value} placeholder="직접 입력" onChange={(e) => onChange(e.target.value)} />
        </label>
        <button className="icbtn" style={{ width: 32 }} aria-label="목록에서 고르기" onClick={() => { setCustom(false); onChange(''); }}>
          <ChevronDown size={20} />
        </button>
      </div>
    );
  }
  const shown = q ? options.filter((o) => (o.label + o.value).replace(/\s/g, '').toLowerCase().includes(q.replace(/\s/g, '').toLowerCase())) : options;
  let lastGroup = '';
  return (
    <div className="dd" ref={ref}>
      <button
        className={`dd-btn ${open ? 'open' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          const r = ref.current!.getBoundingClientRect();
          setUp(window.innerHeight - r.bottom < 300 && r.top > 300);
          setOpen(!open);
          setQ('');
        }}
      >
        <span className="v ell">{known ? options.find((o) => o.value === value)!.label : placeholder}</span>
        <ChevronDown size={22} strokeWidth={1.6} style={{ transform: open ? 'rotate(180deg)' : undefined, transition: 'transform .2s' }} />
      </button>
      {open && (
        <div className={`dd-menu ${up ? 'up' : 'down'}`} role="listbox">
          {options.length > 8 && (
            <div className="dd-search">
              <Search size={16} color="#727272" />
              <input autoFocus value={q} placeholder="검색" onChange={(e) => setQ(e.target.value)} />
              {q && (
                <button aria-label="검색어 지우기" onClick={() => setQ('')}>
                  <X size={14} />
                </button>
              )}
            </div>
          )}
          <div className="list">
            {shown.map((o) => {
              const g = o.group && o.group !== lastGroup ? o.group : '';
              lastGroup = o.group ?? '';
              return (
                <React.Fragment key={o.value}>
                  {g && <div className="dd-grp">{g}</div>}
                  <button className={`dd-item ${o.value === value ? 'on' : ''}`} role="option" aria-selected={o.value === value} onClick={() => { onChange(o.value); setOpen(false); }}>
                    <span className="ell">{o.label}</span>
                    {o.value === value && <Check size={16} />}
                  </button>
                </React.Fragment>
              );
            })}
            {!shown.length && <div className="dd-grp">‘{q}’에 맞는 항목이 없어요</div>}
            {allowCustom && (
              <button className="dd-item" onClick={() => { setCustom(true); setOpen(false); onChange(''); }}>
                {customLabel}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button className="toggle" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} />;
}

export function CheckRow({ on, label, sub, onClick }: { on: boolean; label: React.ReactNode; sub?: React.ReactNode; onClick: () => void }) {
  return (
    <button className={`ckrow ${on ? 'on' : ''}`} role="checkbox" aria-checked={on} onClick={onClick} style={sub ? { height: 'auto', minHeight: 44, padding: '8px 12px 8px 15px' } : undefined}>
      <span className="col" style={{ gap: 2, minWidth: 0 }}>
        <span className="ell">{label}</span>
        {sub && <span className="t-cap c-g4 ell">{sub}</span>}
      </span>
      <span className="ckdot">{on && <Check size={15} strokeWidth={2.4} />}</span>
    </button>
  );
}

export function Stepper({ cur }: { cur: number }) {
  const L = ['이동수단', '여행정보', '여행테마', '완료'];
  return (
    <div className="stepper" aria-label={`${L.length}단계 중 ${cur + 1}단계`}>
      <div className="ln" />
      {L.map((l, i) => (
        <div key={l} className={`st ${i < cur ? 'done' : ''} ${i === cur ? 'cur' : ''}`} style={{ left: `${i * 25}%` }}>
          <i />
          {l}
        </div>
      ))}
    </div>
  );
}

export function Bar({ pct, tone }: { pct: number; tone?: 'lime' | 'over' }) {
  return (
    <div className={`bar ${tone ?? ''}`} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <i style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
    </div>
  );
}

export function Note({ tone, children }: { tone?: 'warn' | 'ok' | 'err'; children: React.ReactNode }) {
  const Ic = tone === 'ok' ? CheckCircle2 : tone ? AlertTriangle : Info;
  return (
    <div className={`note ${tone ?? ''}`}>
      <Ic size={16} />
      <div>{children}</div>
    </div>
  );
}

// ---------------- 오버레이 ----------------
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: React.ReactNode; children: React.ReactNode }) {
  const nav = useNav();
  const id = useId();
  useEffect(() => (open ? nav.registerOverlay(id, onClose) : undefined), [open]);
  if (!open) return null;
  return (
    <div className="scrim" onClick={onClose} role="dialog" aria-modal>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        {title && <h3>{title}</h3>}
        <div className="body">{children}</div>
      </div>
    </div>
  );
}

export function Dialog({ open, onClose, title, body, actions }: { open: boolean; onClose: () => void; title: string; body?: React.ReactNode; actions: React.ReactNode }) {
  const nav = useNav();
  const id = useId();
  useEffect(() => (open ? nav.registerOverlay(id, onClose) : undefined), [open]);
  if (!open) return null;
  return (
    <div className="scrim center" onClick={onClose} role="alertdialog" aria-modal>
      <div className="dialog" onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        {body && <p>{body}</p>}
        <div className="col" style={{ gap: 8 }}>
          {actions}
        </div>
      </div>
    </div>
  );
}

export const kg = (n: number) => `${(Math.round(n * 10) / 10).toFixed(1)}kg`;

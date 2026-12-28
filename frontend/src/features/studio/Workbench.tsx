import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { paint } from './expose';
import { clamp, constrain, formats, geometry, type Crop, type Field, type Format, type Proof } from './paper';

type Point = { x: number; y: number };
type Gesture = {
  contacts: Map<number, Point>; field: Field; slot: number;
  start: Point; distance: number; last: Crop;
};
function pair(contacts: Map<number, Point>) {
  const [a, b] = contacts.values();
  const mid = b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : a;
  const distance = b ? Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) : 1;
  return { mid, distance };
}

function begin(contacts: Map<number, Point>, slot: number, field: Field) {
  const { mid, distance } = pair(contacts);
  return { contacts, field, slot, start: mid, distance, last: field.crop };
}

export function Workbench({ proof, mode, active, select, update, failed }: {
  proof: Proof; mode: Format; active: number;
  select: (n: number) => void; update: (n: number, crop: Crop) => void; failed: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const mask = useId();
  const gesture = useRef<Gesture>();
  const [dragging, setDragging] = useState(false);
  const { w, h, windows } = formats[mode];
  const [width, setWidth] = useState(580);
  const [font, setFont] = useState(false);

  useLayoutEffect(() => {
    const el = canvas.current!;
    const resize = () => {
      const pixels = el.clientWidth * Math.min(devicePixelRatio || 1, 2);
      if (pixels) setWidth(Math.min(980, Math.round(pixels)));
    };
    resize();
    const watcher = new ResizeObserver(resize);
    watcher.observe(el);
    let open = true;
    void document.fonts?.load('italic 64px "Tide Italic"')
      .then(() => { if (open) setFont(true); }).catch(() => {});
    return () => { watcher.disconnect(); open = false; };
  }, []);

  useLayoutEffect(() => {
    const frame = requestAnimationFrame(() => {
      try { paint(canvas.current!, proof, width); } catch { failed(); }
    });
    return () => cancelAnimationFrame(frame);
  }, [proof, width, font, failed]);

  const point = (e: PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return { x: (e.clientX - box.left) * w / box.width, y: (e.clientY - box.top) * h / box.height };
  };
  function down(e: PointerEvent<HTMLCanvasElement>) {
    if (e.button !== 0) return;
    const current = gesture.current;
    if (current && current.contacts.size >= 2) return;
    const p = point(e);
    const n = current?.slot ?? windows.findIndex(({ x, y, w, h }) => p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h);
    if (n === -1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const contacts = current?.contacts ?? new Map<number, Point>();
    contacts.set(e.pointerId, p);
    gesture.current = begin(contacts, n, current ? { ...current.field, crop: current.last } : proof.fields[n]);
    select(n);
    setDragging(true);
  }
  function drag(e: PointerEvent<HTMLCanvasElement>) {
    const g = gesture.current;
    if (!g?.contacts.has(e.pointerId)) return;
    g.contacts.set(e.pointerId, point(e));
    const { mid, distance } = pair(g.contacts);
    const { field, start } = g;
    const { frame, crop } = field;
    const zoom = clamp(crop.zoom * distance / g.distance, 1, 3.5);
    const pos = geometry(field);
    const scale = crop.zoom / zoom;
    const cx = frame.x + frame.w / 2, cy = frame.y + frame.h / 2;
    // Keep the exact point pinched between the fingers under their midpoint.
    g.last = constrain(field, {
      x: pos.x + (start.x - cx - (mid.x - cx) * scale) / pos.w,
      y: pos.y + (start.y - cy - (mid.y - cy) * scale) / pos.h,
      zoom,
    });
    update(g.slot, g.last);
  }
  function up(e: PointerEvent<HTMLCanvasElement>) {
    const g = gesture.current;
    if (!g || !g.contacts.delete(e.pointerId)) return;
    if (g.contacts.size) {
      gesture.current = begin(g.contacts, g.slot, { ...g.field, crop: g.last });
    } else {
      gesture.current = undefined;
      setDragging(false);
    }
  }

  const window = windows[active];
  const selected = proof.fields[active];
  const position = {
    left: window.x / w * 100 + '%', top: window.y / h * 100 + '%',
    width: window.w / w * 100 + '%', height: window.h / h * 100 + '%',
  };
  return (
    <div className="work-print" data-format={mode} data-dragging={dragging}
      style={{ '--paper-ratio': w / h } as CSSProperties}>
      {mode === 'sleeve' && <i aria-hidden="true" className="vinyl" />}
      {mode === 'twin' && <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <clipPath id={mask} clipPathUnits="objectBoundingBox">
          <rect width=".5" height="1" rx=".07" ry=".0645" />
          <rect x=".5" width=".5" height="1" rx=".07" ry=".0645" />
        </clipPath>
      </svg>}
      <canvas ref={canvas} tabIndex={0}
        style={mode === 'twin' ? { clipPath: 'url(#' + mask + ')' } : undefined}
        aria-label={formats[mode].name + '预览，拖动、双指缩放或用方向键调整构图'}
        onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}
        onKeyDown={e => {
          const { x, y, zoom } = selected.crop;
          const move: Record<string, Partial<Crop>> = {
            ArrowUp: { y: y + .04 }, ArrowDown: { y: y - .04 }, ArrowLeft: { x: x + .04 }, ArrowRight: { x: x - .04 },
            '+': { zoom: zoom + .1 }, '-': { zoom: zoom - .1 },
          };
          if (move[e.key]) { e.preventDefault(); update(active, constrain(selected, move[e.key])); }
        }} />
      {(mode === 'strip' || dragging) && <span className="work-grid" style={position} aria-hidden="true" />}
    </div>
  );
}

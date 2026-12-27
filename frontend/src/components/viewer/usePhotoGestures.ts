import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { prefersReducedMotion } from '../../features/motion/useReducedMotion';
import { usePrintLight, type Finish } from './usePrintLight';

interface Point { x: number; y: number }
interface Lens extends Point { scale: number }
interface Gesture extends Point {
  t: number; inside: boolean; from: Lens;
  axis?: 'x' | 'y' | 'pan' | 'pinch' | 'light';
  span?: number;
}

const unit: Lens = { x: 0, y: 0, scale: 1 };
const clamp = (n: number, limit: number) => Math.max(-limit, Math.min(limit, n));
const ease = 'cubic-bezier(.2,.8,.18,1)';
const slide = (x: number, width: number) => {
  const turn = clamp(x / width, 1);
  return 'perspective(1400px) translate3d(' + x + 'px,0,0) rotateY(' + (-turn * 11) +
    'deg) scale(' + (1 - Math.abs(turn) * .06) + ')';
};

// Pointer capture keeps a swipe on one surface, including on a diagonal drag.
// Pan/zoom writes only to the mount, separate from the slide and flip layers.
export function usePhotoGestures({ index, multiple, flipped, focused, finish, canLight, onStep, onTap, onClose, onPause }: {
  index: number; multiple: boolean; flipped: boolean; focused: boolean; finish: Finish; canLight: boolean;
  onStep: (delta: number, distance: number) => void;
  onTap: () => void;
  onClose: (dy?: number) => void;
  onPause: () => void;
}) {
  const area = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const mount = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const contacts = useRef(new Map<number, Point>());
  const lens = useRef<Lens>(unit);
  const [zoomed, setZoomed] = useState(false);
  const light = usePrintLight(mount, canLight && !flipped && !focused && !zoomed, index, finish);
  const tap = useRef<number>();
  const animation = useRef<Animation>();
  const lensAnimation = useRef<Animation>();
  const previousFrame = useRef<DOMRect>();
  const pending = useRef<{ delta: number; distance: number }>();

  function cancelTap() {
    window.clearTimeout(tap.current);
    tap.current = undefined;
  }

  // Keep the print in place across the change from the player layout to
  // edge-to-edge viewing. Only taps animate. Pinch and pan stay 1:1.
  function rememberFrame() {
    if (!prefersReducedMotion()) previousFrame.current = mount.current?.getBoundingClientRect();
  }

  useLayoutEffect(() => {
    const from = previousFrame.current;
    previousFrame.current = undefined;
    const paper = mount.current;
    if (!from || !paper?.offsetWidth || !from.width) return;
    const box = paper.parentElement!.getBoundingClientRect();
    const x = from.x + (from.width - box.width) / 2 - box.x;
    const y = from.y + (from.height - box.height) / 2 - box.y;
    const scale = from.width / paper.offsetWidth;
    lensAnimation.current?.cancel();
    lensAnimation.current = paper.animate([
      { transform: 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + scale + ')' },
      { transform: paper.style.transform || 'translate3d(0px,0px,0) scale(1)' },
    ], { duration: 330, easing: ease });
  }, [focused, zoomed]);

  function zoom(next: Lens, smooth = false) {
    const paper = mount.current!;
    const width = area.current!.clientWidth;
    const height = area.current!.clientHeight;
    const scale = Math.max(1, Math.min(5, next.scale));
    if (smooth && (lens.current.scale > 1) !== (scale > 1)) rememberFrame();
    const x = clamp(next.x, Math.max(0, (paper.offsetWidth * scale - width) / 2));
    const y = clamp(next.y, Math.max(0, (paper.offsetHeight * scale - height) / 2));
    paper.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + scale + ')';
    if ((lens.current.scale > 1) !== (scale > 1)) setZoomed(scale > 1);
    lens.current = { scale, x, y };
  }

  function toggleZoom(at?: Point) {
    light.release();
    cancelTap();
    onPause();
    if (lens.current.scale > 1) return zoom(unit, true);
    const box = mount.current!.getBoundingClientRect();
    const x = at ? box.left + box.width / 2 - at.x : 0;
    const y = at ? box.top + box.height / 2 - at.y : 0;
    zoom({ x: x * 1.5, y: y * 1.5, scale: 2.5 }, true);
  }

  // A turn of the phone changes the bounds of both the print and the viewport.
  useLayoutEffect(() => {
    if (!zoomed || !window.ResizeObserver) return;
    const resize = new ResizeObserver(() => zoom(lens.current));
    resize.observe(mount.current!);
    return () => resize.disconnect();
  }, [zoomed, index]);

  useEffect(() => () => cancelTap(), []);
  useLayoutEffect(() => { cancelTap(); }, [index, flipped, focused]);

  function spring(delta = 0, distance = 0) {
    const rail = track.current!;
    const width = rail.offsetWidth;
    const from = delta ? slide(Math.sign(delta) * width + distance, width) : rail.style.transform;
    rail.style.transform = '';
    area.current!.closest('dialog')!.style.removeProperty('--curtain');
    animation.current?.cancel();
    if (prefersReducedMotion() || !from) return;
    animation.current = rail.animate(Math.abs(delta) > 1
      ? [{ transform: 'scale(.92)', opacity: .25 }, { transform: 'none', opacity: 1 }]
      : [{ transform: from }, { transform: 'none' }], { duration: delta ? 400 : 260, easing: ease });
  }

  function prepareStep(delta: number, distance: number) {
    light.release();
    cancelTap();
    previousFrame.current = undefined;
    lensAnimation.current?.cancel();
    if (lens.current.scale > 1) zoom(unit);
    gesture.current = null;
    contacts.current.clear();
    pending.current = { delta, distance };
  }
  useLayoutEffect(() => {
    const turn = pending.current;
    pending.current = undefined;
    if (turn) spring(turn.delta, turn.distance);
  }, [index]);

  function pair() {
    const [a, b] = contacts.current.values();
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, span: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)) };
  }

  function begin(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || contacts.current.size >= 2) return;
    const point = { x: e.clientX, y: e.clientY };
    const touches = contacts.current;
    light.release();
    touches.set(e.pointerId, point);
    e.currentTarget.setPointerCapture(e.pointerId);
    const from = lens.current;
    if (touches.size === 2) {
      cancelTap();
      onPause();
      lensAnimation.current?.cancel();
      spring();
      gesture.current = flipped ? null : { ...pair(), t: e.timeStamp, inside: true, axis: 'pinch', from };
    } else {
      const inside = !!(e.target as HTMLElement).closest('[data-print]');
      const drag: Gesture = { ...point, t: e.timeStamp, inside, from };
      gesture.current = drag;
      if (inside && from.scale === 1 && !tap.current) light.arm(point, () => {
        drag.axis = 'light';
        cancelTap();
        onPause();
      });
    }
  }

  function move(e: PointerEvent<HTMLDivElement>) {
    const drag = gesture.current;
    const point = { x: e.clientX, y: e.clientY };
    if (!drag || !contacts.current.has(e.pointerId)) {
      if (!contacts.current.size && !e.buttons && e.pointerType === 'mouse') {
        if ((e.target as HTMLElement).closest('[data-print]')) light.illuminate(point, false);
        else light.release();
      }
      return;
    }
    contacts.current.set(e.pointerId, point);
    if (drag.axis === 'light') return light.illuminate(point, true);
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    const { from } = drag;
    if (!drag.axis) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return;
      light.release();
      drag.axis = from.scale > 1 ? 'pan' : Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      cancelTap();
      animation.current?.cancel();
      lensAnimation.current?.cancel();
      onPause();
    }
    if (drag.axis === 'pinch') {
      const { x, y, span } = pair();
      const scale = Math.max(1, Math.min(5, from.scale * span / drag.span!));
      const factor = scale / from.scale - 1;
      const cx = area.current!.clientWidth / 2, cy = area.current!.clientHeight / 2;
      zoom({ scale, x: from.x + x - drag.x + (cx + from.x - drag.x) * factor,
        y: from.y + y - drag.y + (cy + from.y - drag.y) * factor });
    } else if (drag.axis === 'pan') {
      zoom({ ...from, x: from.x + dx, y: from.y + dy });
    } else if (!prefersReducedMotion()) {
      const rail = track.current!;
      if (drag.axis === 'x') {
        rail.style.transform = slide(multiple ? dx : dx * .12, rail.offsetWidth);
      } else {
        const fraction = Math.min(1, Math.abs(dy) / 360);
        rail.style.transform = 'translate3d(0,' + dy + 'px,0) scale(' + (1 - fraction * .18) + ')';
        area.current!.closest('dialog')!.style.setProperty('--curtain', String(1 - fraction * .7));
      }
    }
  }

  function end(e: PointerEvent<HTMLDivElement>) {
    const drag = gesture.current;
    if (!contacts.current.delete(e.pointerId) || !drag) return;
    light.release();
    gesture.current = null;
    if (drag.axis === 'light') return;
    if (contacts.current.size) {
      const [p] = contacts.current.values();
      gesture.current = { ...p, t: e.timeStamp, inside: true, axis: 'pan', from: lens.current };
      return;
    }
    if (e.type !== 'pointerup') return spring();
    if (drag.axis === 'pinch' || drag.axis === 'pan') {
      if (lens.current.scale < 1.07) zoom(unit, true);
      return;
    }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    const duration = Math.max(1, e.timeStamp - drag.t);
    if (!drag.axis) {
      if (duration > 600 || Math.max(Math.abs(dx), Math.abs(dy)) > 10) return;
      if (!drag.inside) { cancelTap(); return onClose(); }
      if (flipped) return onTap();
      if (tap.current !== undefined || lens.current.scale > 1) return toggleZoom(drag);
      tap.current = window.setTimeout(() => { tap.current = undefined; onTap(); }, 220);
      return;
    }
    if (drag.axis === 'x' && multiple && Math.abs(dx) > Math.abs(dy) &&
        (Math.abs(dx) > Math.min(105, innerWidth * .17) || (Math.abs(dx) > 29 && Math.abs(dx) / duration > .45))) {
      return onStep(dx < 0 ? 1 : -1, dx);
    }
    if (drag.axis === 'y' && Math.abs(dy) > Math.abs(dx) * 1.2 &&
        (Math.abs(dy) > Math.min(124, innerHeight * .18) || (Math.abs(dy) > 48 && Math.abs(dy) / duration > .66))) {
      return onClose(dy);
    }
    spring();
  }

  return {
    area, track, mount, zoomed, toggleZoom, prepareStep, cancelTap, rememberFrame,
    handlers: { onPointerDown: begin, onPointerMove: move, onPointerUp: end, onPointerCancel: end, onLostPointerCapture: end,
      onPointerLeave: () => { if (!contacts.current.size) light.release(); },
      onContextMenu: (e: React.MouseEvent) => { if (gesture.current?.inside) e.preventDefault(); },
    },
  };
}

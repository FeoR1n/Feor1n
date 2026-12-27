import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { useReducedMotion } from '../../features/motion/useReducedMotion';

const surfaces = { gloss: '光面', pearl: '珠光', matte: '哑光' };
export type Finish = keyof typeof surfaces;
const key = 'feor1n.print.finish';

export function usePaperFinish() {
  const [finish, setFinish] = useState<Finish>(() => {
    try {
      const saved = localStorage.getItem(key);
      if (saved === 'matte' || saved === 'pearl') return saved;
    } catch { /* Storage may be disabled. */ }
    return 'gloss';
  });

  function cycle() {
    const next = finish === 'gloss' ? 'pearl' : finish === 'pearl' ? 'matte' : 'gloss';
    setFinish(next);
    try { localStorage.setItem(key, next); } catch { /* Keep it for this viewing. */ }
  }

  return { finish, label: surfaces[finish], cycle };
}

type Point = { x: number; y: number };
const limit = (n: number) => Math.min(1, Math.max(-1, n));

// The outer mount never tilts. Cache its flat bounds for one continuous
// contact, then move the print, reflected window and rim at different depths.
export function usePrintLight(mount: RefObject<HTMLDivElement>, enabled: boolean, index: number, finish: Finish) {
  const reduced = useReducedMotion();
  const available = enabled && finish !== 'matte';
  const frame = useRef(0);
  const hold = useRef<number>();
  const sample = useRef<Point>();
  const contact = useRef<{ node: HTMLElement; rect: DOMRect; held: boolean }>();
  const demo = useRef<Animation>();

  function disarm() {
    window.clearTimeout(hold.current);
    hold.current = undefined;
  }

  function release() {
    disarm();
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    if (contact.current) {
      delete contact.current.node.dataset.light;
      contact.current = undefined;
    }
  }

  function illuminate(point: Point, held: boolean) {
    const node = mount.current;
    if (!available || !node) return;
    if (!contact.current || contact.current.held !== held) {
      demo.current?.cancel();
      contact.current = { node, rect: node.getBoundingClientRect(), held };
      node.dataset.light = held ? 'held' : 'hover';
    }
    sample.current = point;
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const { rect } = contact.current!;
      const p = sample.current!;
      const x = limit(2 * (p.x - rect.left) / rect.width - 1);
      const y = limit(2 * (p.y - rect.top) / rect.height - 1);
      node.style.setProperty('--sx', x.toFixed(3));
      node.style.setProperty('--sy', y.toFixed(3));
    });
  }

  function arm(point: Point, onHold: () => void) {
    if (!available) return;
    disarm();
    hold.current = window.setTimeout(() => {
      hold.current = undefined;
      onHold();
      illuminate(point, true);
    }, 245);
  }

  useLayoutEffect(() => {
    const reset = () => { release(); demo.current?.cancel(); };
    document.addEventListener('visibilitychange', reset);
    window.addEventListener('blur', reset);
    window.addEventListener('resize', reset);
    return () => {
      document.removeEventListener('visibilitychange', reset);
      window.removeEventListener('blur', reset);
      window.removeEventListener('resize', reset);
      reset();
    };
  }, [index, available, finish, reduced]);

  // An occasional specular pass makes the tactile interaction discoverable.
  // Never animate automatically when turning pages or returning from zoom.
  const lastShown = useRef<Finish>();
  useLayoutEffect(() => {
    if (finish === 'matte') lastShown.current = finish;
    const gleam = mount.current?.querySelector<HTMLElement>('.photo-glint');
    if (!available || !gleam || lastShown.current === finish || reduced) return;
    const opening = !lastShown.current;
    lastShown.current = finish;
    demo.current = gleam.animate([
      { transform: 'translate3d(-55%,6%,0) rotate(-7deg)', opacity: 0 },
      { opacity: opening ? .38 : .78, offset: .5 },
      { transform: 'translate3d(55%,-6%,0) rotate(7deg)', opacity: 0 },
    ], { delay: opening ? 195 : 0, duration: opening ? 950 : 1250, easing: 'ease-in-out' });
  }, [available, index, finish, reduced]);

  return { arm, release, illuminate };
}

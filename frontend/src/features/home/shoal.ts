import { floatJelly, paintShoal } from './water';

interface Visitor { x: number; y: number; born: number; spin: number }
type Point = { x: number; y: number };

export function bringToLife(button: HTMLButtonElement, back: HTMLCanvasElement, front: HTMLCanvasElement,
  image: HTMLImageElement) {
  const stage = front.getContext('2d');
  const sky = back.getContext('2d', { alpha: false });
  if (!stage || !sky) return () => {};
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const light = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const low = light <= 2;
  let frame = 0, ticking = false, visible = false;
  let elapsed = 0, previous = 0, width = 0, height = 0, size = 0;
  let current = 0, depth = 0;
  let cursor: Point | null = null;
  const visitors: Visitor[] = [];
  const bubbles = Array.from({ length: low ? 23 : 56 }, (_, i) => ({
    x: (i * 113 % 123) / 123, y: (i * 137 % 159) / 159, speed: 3 + i % 7, radius: 1 + (i % 4) / 3,
  }));

  function paint(ctx: CanvasRenderingContext2D) {
    ctx.clearRect(0, 0, width, height);
    const wide = width > height * 1.1;
    const x = width * (wide ? .68 : .55);
    const y = wide ? height * .545 : height * .23 + .155 * Math.min(width * .88, height * .67) + .325 * size;
    const t = elapsed;
    current += ((cursor ? (cursor.x / width - .5) * 1.65 : 0) - current) * .092;
    depth += ((cursor ? (cursor.y / height - .5) : 0) - depth) * .09;
    ctx.fillStyle = '#dbfcff';
    for (const b of bubbles) {
      const u = (b.y * height + height - t * b.speed % height) % height;
      const v = width * b.x + Math.sin(t * .45 + b.speed) * b.speed;
      ctx.globalAlpha = .28 + .23 * Math.cos(t + b.y * 192);
      ctx.beginPath();
      ctx.arc(v, u, b.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const xDrift = Math.sin(t * .67) * .037 + current * .22;
    const yDrift = Math.cos(t * .78) * .03 + Math.sin(t * 2.45) * .017 + depth * .49;
    floatJelly(ctx, image, x + xDrift * size, y + yDrift * size, size,
      .36 + Math.sin(t * .64) * .086 + .41 * current, t, current, low ? 16 : 26);

    for (let i = visitors.length - 1; i >= 0; i--) {
      const b = visitors[i];
      const age = t - b.born;
      if (age > 6.5) { visitors.splice(i, 1); continue; }
      const u = b.x * width, v = b.y * height;
      ctx.globalAlpha = Math.min(1, 6.5 - age);
      const d = size * (.16 + .035 * b.spin);
      floatJelly(ctx, image, u + Math.sin(age) * d * b.spin, v - age * size * .17,
        d * Math.min(1, .32 + age * 2), b.spin * .27, t * 1.3 + i, 0, 7);
      if (age < 1.35) {
        ctx.strokeStyle = '#b8faff';
        ctx.lineWidth = 1;
        ctx.globalAlpha = (1 - age / 1.35) * .66;
        ctx.beginPath();
        ctx.arc(u, v, (1 - (1 - age / 1.35) ** 2) * size * .34, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    if (cursor) {
      const { x, y } = cursor;
      const light = ctx.createRadialGradient(x, y, 0, x, y, size * .28);
      light.addColorStop(0, '#e9fdfff0');
      light.addColorStop(.09, '#77e8ffb3');
      light.addColorStop(.3, '#72d2ff4d');
      light.addColorStop(1, '#56b1ff00');
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = .85;
      ctx.fillStyle = light;
      ctx.fillRect(x - size * .29, y - size * .29, size * .58, size * .58);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = 1;
  }

  function resize() {
    width = button.clientWidth;
    height = button.clientHeight;
    if (!width || !height) return;
    size = Math.min(width * .87, height * (width > height * 1.1 ? .62 : .486), 840);
    const dpr = Math.min(window.devicePixelRatio || 1, low ? 1 : 2, Math.sqrt(1_600_000 / (width * height)));
    for (const [canvas, ctx, scale] of [[back, sky!, Math.min(1, dpr)], [front, stage!, dpr]] as const) {
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
    }
    paintShoal(sky!, image, width, height);
    paint(stage!);
  }

  function animate(now: number) {
    if (!ticking) return;
    const diff = now - previous;
    if (diff >= (low ? 50 : 32) - 1) {
      previous = now;
      elapsed += Math.min(.07, diff / 1000);
      paint(stage!);
    }
    frame = requestAnimationFrame(animate);
  }
  function refresh() {
    const run = visible && !document.hidden && !reduced.matches && !document.querySelector('dialog[open]');
    if (run === ticking) return;
    ticking = run;
    cancelAnimationFrame(frame);
    if (run) {
      previous = performance.now();
      frame = requestAnimationFrame(animate);
    } else {
      cursor = null;
      visitors.length = 0;
      if (visible) paint(stage!);
    }
  }
  function move(e: PointerEvent) {
    if (!ticking || !e.isPrimary) return;
    cursor = { x: e.offsetX, y: e.offsetY };
  }
  const reset = () => { cursor = null; };
  function invite(e: MouseEvent) {
    const rect = button.getBoundingClientRect();
    visitors.push({ x: e.detail ? (e.clientX - rect.left) / rect.width : .32 + (visitors.length % 3) * .16,
      y: e.detail ? (e.clientY - rect.top) / rect.height : .68, born: elapsed - (reduced.matches ? .5 : 0),
      spin: visitors.length % 2 ? .82 : -.75 });
    if (visitors.length > 5) visitors.shift();
    if (!ticking) paint(stage!);
  }
  const bounds = new ResizeObserver(resize);
  bounds.observe(button);
  const overlays = new MutationObserver(entries => {
    if (entries.some(e => e.target instanceof HTMLDialogElement ||
      [...e.addedNodes, ...e.removedNodes].some(n => n instanceof HTMLDialogElement))) refresh();
  });
  const viewport = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) {
      overlays.observe(document.body, { attributes: true, attributeFilter: ['open'], childList: true, subtree: true });
    } else {
      overlays.disconnect();
    }
    refresh();
  });
  viewport.observe(button);
  button.addEventListener('pointerdown', move);
  button.addEventListener('pointermove', move);
  button.addEventListener('pointerleave', reset);
  button.addEventListener('pointercancel', reset);
  button.addEventListener('click', invite);
  document.addEventListener('visibilitychange', refresh);
  reduced.addEventListener('change', refresh);
  return () => {
    cancelAnimationFrame(frame);
    bounds.disconnect();
    viewport.disconnect();
    overlays.disconnect();
    button.removeEventListener('pointerdown', move);
    button.removeEventListener('pointermove', move);
    button.removeEventListener('pointerleave', reset);
    button.removeEventListener('pointercancel', reset);
    button.removeEventListener('click', invite);
    document.removeEventListener('visibilitychange', refresh);
    reduced.removeEventListener('change', refresh);
  };
}

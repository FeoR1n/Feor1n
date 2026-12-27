import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowDown, ArrowUp, ArrowUpRight, ChevronLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDate } from '../../lib/time';
import { link, ReplayImage, ReplayPlayer, serial, useSettledFrame, type Frame } from '../home/ReplayImage';
import { useReplayFrame } from '../home/useReplayPlace';
import './spatial.css';

type Props = { photos: Frame[]; onExit: () => void };

// The orbit lives in CSS perspective. A small canvas draws just the fine
// stars and threads. Nothing runs on a timer while the reader is still.
function starlight(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const ratio = Math.min(window.devicePixelRatio || 1, 1.25);
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  ctx.scale(ratio, ratio);
  ctx.translate(w / 2, h / 2);
  const unit = Math.min(w, h);
  ctx.rotate(-.62);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(0, 0, unit * .82, unit * (.3 + side * .015), side * .09, 0, Math.PI * 2);
    ctx.strokeStyle = side === 1 ? '#ffe0c05c' : '#e1dbff45';
    ctx.lineWidth = .7;
    ctx.setLineDash(side === 1 ? [] : [2, 6]);
    ctx.stroke();
  }
  ctx.rotate(.62);
  for (let i = 1; i <= Math.min(w * h / 1650, 420); i++) {
    const x = (i * 137.357 % w) - w / 2;
    const y = (i * i * 119.79 % h) - h / 2;
    const size = i % 21 === 0 ? 1.8 : .5 + i % 4 * .19;
    ctx.fillStyle = i % 4 ? '#fff6e2' : '#ffa674';
    ctx.globalAlpha = .25 + (i % 9) * .08;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
    if (size > 1.5) {
      ctx.fillRect(x - 4, y, 8, .65);
      ctx.fillRect(x, y - 6, .65, 12);
    }
  }
}

export default function SpatialScene({ photos, onExit }: Props) {
  const root = useRef<HTMLElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const sky = useRef<HTMLCanvasElement>(null);
  const { start, current, setCurrent } = useReplayFrame(photos, true);
  const [viewer, setViewer] = useState(false);
  const settled = useSettledFrame(current);
  const count = photos.length;
  const last = count - 1;
  const photo = photos[current];
  const pitch = useRef(0);

  function move(i: number, instant = false) {
    if (i < 0 || i > last) return;
    window.scrollTo({ top: i * pitch.current, behavior: instant ? 'instant' : 'smooth' });
    if (instant) setCurrent(i);
  }

  useLayoutEffect(() => {
    const section = root.current!, field = lens.current!, canvas = sky.current!;
    const frames = Array.from(field.children) as HTMLElement[];
    let width = 0, height = 0, lastWidth = 0;
    let page = start, raf = 0;
    function draw() {
      raf = 0;
      if (!pitch.current) return;
      page = Math.max(0, Math.min(last, window.scrollY / pitch.current));
      const selected = Math.round(page);
      setCurrent(selected);
      canvas.style.transform = 'rotate(' + (page * 5).toFixed(2) + 'deg)';
      for (const [i, frame] of frames.entries()) {
        const gap = i - page, distance = Math.abs(gap);
        if (distance >= 2.45) {
          if (!frame.hidden) frame.hidden = true;
          continue;
        }
        frame.hidden = false;
        const t = Math.max(0, Math.min(1, (distance - .12) / .76));
        // Linger near each negative, then move out along a tilted arc.
        const arc = t * t * (3 - 2 * t);
        const angle = (distance - 1) * 1.32 + Math.sin(page * .85) * .13;
        const direction = Math.sign(gap);
        const z = -630 * (arc + Math.max(0, distance - 1) * 1.35);
        const radius = (1 - z / 850) * arc * direction;
        const x = Math.min(width, 1220) * .34 * radius * Math.cos(angle);
        const y = -height * .33 * radius * Math.sin(angle + .95);
        const turn = -32 * direction * arc;
        const roll = (i % 2 ? 2.3 : -2.3) + 13 * arc * direction;
        frame.style.transform = 'translate3d(' + x + 'px,' + y + 'px,' + z +
          'px) rotateY(' + turn + 'deg) rotateZ(' + roll + 'deg)';
        frame.style.opacity = String((1 - .57 * arc) * Math.min(1, 2.45 - distance));
        frame.style.zIndex = String(20 - Math.round(distance * 6));
      }
    }
    const schedule = () => { if (!raf) raf = requestAnimationFrame(draw); };
    function measure() {
      const room = section.offsetHeight - window.innerHeight;
      const next = Math.max(1, room / Math.max(1, last));
      width = field.clientWidth;
      height = field.clientHeight;
      starlight(canvas);
      if (!lastWidth || lastWidth !== width) {
        pitch.current = next;
        move(Math.round(page), true);
      }
      lastWidth = width;
      pitch.current = next;
      schedule();
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(field);
    window.addEventListener('scroll', schedule, { passive: true });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
    };
  }, [last, start]);

  const paper = () => lens.current?.children[current]?.querySelector('button');
  return (
    <section ref={root} id="replay" className="spatial-section" aria-label="照片漫游，3D 视图"
      style={{ '--steps': last } as CSSProperties}
      onKeyDown={e => {
        if (viewer || e.altKey || e.ctrlKey || e.metaKey) return;
        if (e.key === 'Escape') return onExit();
        const step = ['ArrowUp', 'ArrowLeft'].includes(e.key) ? -1 :
          ['ArrowDown', 'ArrowRight'].includes(e.key) ? 1 : 0;
        if (step) {
          e.preventDefault();
          move(current + step);
        }
      }}>
      <div className="spatial-pin">
        <div className="spatial-stage">
          <canvas ref={sky} aria-hidden="true" />
          <div className="spatial-head">
            <button type="button" className="spatial-return" onClick={onExit}>
              <ChevronLeft /> 回到胶片
            </button>
            <span className="spatial-hud__count" aria-live="polite">{serial(current + 1)} / {serial(count)}</span>
          </div>
          <div className="spatial-lens" ref={lens}>
            {photos.map((item, i) => (
              <div key={item.id} className="spatial-frame" aria-current={i === current}>
                {Math.abs(i - current) <= 2 && (
                  <button type="button" tabIndex={i === current ? 0 : -1}
                    aria-label={(i === current ? '放大看，' : '转到，') + item.title}
                    aria-haspopup={i === current ? 'dialog' : undefined}
                    onClick={() => i === current ? setViewer(true) : move(i)}>
                    <ReplayImage frame={item} sharpen={i === current && settled} />
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="spatial-info">
            <Link to={link(photo)} state={{ fromReplay: true }} className="spatial-story">
              <time dateTime={photo.date}>{formatDate(photo.date)}</time>
              <span>{photo.title}</span><ArrowUpRight />
            </Link>
            {last > 0 && <div className="spatial-controls">
              <button type="button" aria-label="上一张" disabled={!current} onClick={() => move(current - 1)}><ArrowUp /></button>
              <span>上下滑动，沿途看照片</span>
              <button type="button" aria-label="下一张" disabled={current === last} onClick={() => move(current + 1)}><ArrowDown /></button>
            </div>}
          </div>
        </div>
      </div>
      {viewer && <ReplayPlayer photos={photos} index={current} source={paper()?.querySelector('img')}
        onIndex={i => move(i, true)} onClose={() => {
          setViewer(false);
          paper()?.focus({ preventScroll: true });
        }} />}
    </section>
  );
}

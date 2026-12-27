import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Box, ChevronLeft, Expand, ImageOff, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from '../motion/useReducedMotion';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/time';
import { LoadingLine, ErrorState } from '../../components/editorial';
import { ReplayImage, ReplayPlayer, useSettledFrame, link, serial, type Frame } from './ReplayImage';
import './replay.css';

const SpatialScene = lazy(() => import('../spatial/SpatialScene'));

export default function ReplayPage() {
  const [photos, setPhotos] = useState<Frame[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [spatial, setSpatial] = useState(false);
  const [position, setPosition] = useState(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    const loader = new AbortController();
    void api.replay(loader.signal).then(setPhotos).catch(() => {
      if (!loader.signal.aborted) setFailed(true);
    });
    return () => loader.abort();
  }, []);
  const loading = <div className="shell"><LoadingLine label="正在读取照片" /></div>;
  return (
    <div className="replay-page">
      {failed ? <div className="shell"><ErrorState description="暂时无法读取照片。" onRetry={() => location.reload()} /></div>
        : !photos ? loading
        : !photos.length ? (
          <section className="shell replay-empty">
            <ImageOff />
            <h1>还没有封面照片</h1>
            <p>点滴的封面会在这里连成一卷。</p>
            <Link to="/moments" className="text-link">回到点滴 <ArrowUpRight /></Link>
          </section>
        ) : spatial && !reduced ? (
          <Suspense fallback={loading}>
            <SpatialScene photos={photos} start={position} onExit={i => {
              window.scrollTo({ top: 0, behavior: 'instant' });
              setPosition(i);
              setSpatial(false);
            }} />
          </Suspense>
        ) : (
          <PhotoSlides photos={photos} start={position}
            onExplore={reduced || photos.length < 2 ? undefined : i => { setPosition(i); setSpatial(true); }} />
        )}
    </div>
  );
}

function PhotoSlides({ photos, start, onExplore }: {
  photos: Frame[]; start: number; onExplore?: (index: number) => void;
}) {
  const strip = useRef<HTMLDivElement>(null);
  const tint = useRef<HTMLCanvasElement>(null);
  const [current, setCurrent] = useState(start);
  const selectedRef = useRef(start);
  const [viewer, setViewer] = useState<'frame' | 'play' | null>(null);
  const settled = useSettledFrame(current);
  const reduced = useReducedMotion();

  function picture(i: number) {
    return strip.current?.children[i]?.querySelector('img');
  }
  function move(i: number, instant = false) {
    const node = strip.current!;
    const target = node.children[i] as HTMLElement | undefined;
    if (!target) return;
    const left = target.offsetLeft - (node.clientWidth - target.offsetWidth) / 2;
    node.scrollTo({ left, behavior: instant || reduced ? 'instant' : 'smooth' });
    if (instant) { selectedRef.current = i; setCurrent(i); }
  }

  // Native momentum and scroll snap. The frame width is measured only on
  // resize. Bend the three nearby prints without a render on each pixel.
  useLayoutEffect(() => {
    const node = strip.current!;
    const leaves = Array.from(node.children) as HTMLElement[];
    let pitch = 1, raf = 0;
    const update = () => {
      raf = 0;
      const page = Math.max(0, Math.min(leaves.length - 1, node.scrollLeft / pitch));
      const selected = Math.round(page);
      selectedRef.current = selected;
      setCurrent(selected);
      if (reduced) return;
      node.parentElement!.style.setProperty('--drift', (Math.sin(page * 2 * Math.PI) * .42).toFixed(3));
      for (let i = Math.max(0, selected - 1); i <= Math.min(leaves.length - 1, selected + 1); i++) {
        leaves[i].style.setProperty('--lean', (i - page).toFixed(3));
      }
    };
    const scroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    const resize = () => {
      // Use fractional pixel spacing. Rounding offsetLeft would skew the
      // perspective and selected frame near the end of a long roll.
      pitch = leaves.length === 1 ? 1 : Math.max(1,
        leaves[1].getBoundingClientRect().left - leaves[0].getBoundingClientRect().left);
      scroll();
    };
    move(selectedRef.current, true);
    const observer = new ResizeObserver(resize);
    observer.observe(node);
    resize();
    node.addEventListener('scroll', scroll, { passive: true });
    return () => {
      observer.disconnect();
      node.removeEventListener('scroll', scroll);
      cancelAnimationFrame(raf);
    };
  }, [reduced]);

  useEffect(() => {
    const img = picture(current);
    const canvas = tint.current!;
    if (!img) return;
    const light = () => {
      if (img.naturalWidth) canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
    };
    light();
    img.addEventListener('load', light);
    return () => img.removeEventListener('load', light);
  }, [current]);

  function show(index: number, play = false) {
    move(index, true);
    setViewer(play ? 'play' : 'frame');
  }

  return (
    <section className="photo-slides" aria-label="照片漫游">
      <canvas key={current} className="replay-light" ref={tint} width="5" height="6" aria-hidden="true" />
      <header>
        <Link to="/moments"><ChevronLeft /> 点滴</Link>
        <h1>照片漫游</h1>
        {onExplore && <button type="button" onClick={() => onExplore(current)}><Box /> 进入 3D</button>}
      </header>
      <div className="film-table">
        <b aria-hidden="true">REPLAY</b>
        <div className="slide-strip" ref={strip} onKeyDown={e => {
          if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
          e.preventDefault();
          const n = current + (e.key === 'ArrowRight' ? 1 : -1);
          move(n);
          strip.current?.children[n]?.querySelector('button')?.focus({ preventScroll: true });
        }}>
          {photos.map((item, i) => (
            <div className="film-cell" key={item.id} aria-current={i === current}>
              <button type="button" className="slide-frame" aria-label={'放大看，' + item.title}
                aria-haspopup="dialog" tabIndex={i === current ? 0 : -1}
                onClick={() => { if (i === current) show(i); else move(i); }}>
                {Math.abs(current - i) <= 1 && <ReplayImage frame={item} sharpen={i === current && settled} />}
                {i === current && <em aria-hidden="true">on film</em>}
              </button>
              <Link to={link(item)} className="slide-writing" tabIndex={i === current ? 0 : -1}>
                <time dateTime={item.date}>{formatDate(item.date)}</time>
                <span>{item.title}</span><ArrowUpRight />
              </Link>
            </div>
          ))}
        </div>
      </div>
      <div className="slide-pager">
        <button type="button" aria-label="上一张" disabled={!current} onClick={() => move(current - 1)}><ArrowLeft /></button>
        <span aria-live="polite">{serial(current + 1)} <i>/</i> {serial(photos.length)}</span>
        <button type="button" className="roll-project" onClick={() => show(current, photos.length > 1)}>
          {photos.length > 1 ? <><Play /> 放映</> : <><Expand /> 看大图</>}
        </button>
        <button type="button" aria-label="下一张" disabled={current === photos.length - 1}
          onClick={() => move(current + 1)}><ArrowRight /></button>
      </div>
      {viewer && <ReplayPlayer photos={photos} index={current} source={picture(current)}
        autoplay={viewer === 'play'} onIndex={i => move(i, true)} onClose={() => {
          setViewer(null);
          strip.current?.children[current]?.querySelector('button')?.focus({ preventScroll: true });
        }} />}
    </section>
  );
}

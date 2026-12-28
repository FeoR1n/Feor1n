import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { JournalCover } from '../../components/JournalCover';
import type { AlbumCard } from '../../lib/types';
import { LoadingLine } from '../../components/editorial';
import { serial } from './serial';
import './stage.css';

type Props = { albums?: AlbumCard[]; index: number; onIndex: (index: number) => void };

// The exhibition and its album list start in parallel. A visit to the
// index alone never needs the carousel or its gesture handlers.
export default function AlbumStage({ albums, ...props }: Props) {
  return albums?.length ? <Carousel albums={albums} {...props} /> : <LoadingLine />;
}

// Render only the prints near the current position. The transparent layer with
// touch-action:pan-y leaves vertical scrolling and browser zoom to the device.
function Carousel({ albums, index, onIndex }: Required<Props>) {
  // Use an unbounded slide number for React keys. On wraparound the card
  // leaving one edge must never fly across the front to reach the other.
  const [position, setPosition] = useState(index);
  const rail = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; start: number; unit: number }>();
  const moved = useRef(false);
  const n = albums.length;
  const current = albums[index];
  const wrap = (position: number) => (position % n + n) % n;
  const steps = n === 1 ? [0] : n <= 4 ? [-1, 0, 1] : [-2, -1, 0, 1, 2];
  const move = (delta: number) => {
    if (n < 2) return;
    setPosition(p => p + delta);
    onIndex(wrap(index + delta));
  };

  const glow = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = glow.current!;
    const print = rail.current!.querySelector<HTMLImageElement>('.is-front img');
    if (!print) return;
    // Reuse the cover that was already decoded. No extra full-size texture,
    // color readback or full-screen blur on every frame.
    function tint() {
      if (!print?.naturalWidth) return;
      canvas.getContext('2d')?.drawImage(print, 0, 0, canvas.width, canvas.height);
      canvas.classList.add('is-lit');
    }
    if (print.complete) tint();
    else print.addEventListener('load', tint);
    return () => print.removeEventListener('load', tint);
  }, [current]);

  const begin = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0) return;
    moved.current = false;
    if (n < 2) return;
    drag.current = { id: event.pointerId, x: event.clientX, start: event.timeStamp,
      unit: event.currentTarget.querySelector('.is-front')!.getBoundingClientRect().width };
  };
  const slide = (event: PointerEvent<HTMLDivElement>) => {
    const touch = drag.current;
    if (!touch || touch.id !== event.pointerId) return;
    const distance = event.clientX - touch.x;
    if (!moved.current && Math.abs(distance) < 6) return;
    if (!moved.current) {
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.dataset.dragging = '';
      moved.current = true;
    }
    event.currentTarget.style.setProperty('--pull', String(Math.max(-1, Math.min(1, distance / touch.unit))));
  };
  const release = (event: PointerEvent<HTMLDivElement>) => {
    const touch = drag.current;
    if (!touch || touch.id !== event.pointerId) return;
    drag.current = undefined;
    event.currentTarget.style.removeProperty('--pull');
    delete event.currentTarget.dataset.dragging;
    const distance = event.clientX - touch.x;
    if (event.type === 'pointerup' && moved.current && (Math.abs(distance) > touch.unit * .18 ||
      (Math.abs(distance) > 20 && Math.abs(distance) / (event.timeStamp - touch.start) > .38))) {
      move(distance < 0 ? 1 : -1);
    }
  };
  return (
    <div className="album-stage" role="region" aria-label="相册展览" onKeyDown={event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
      if (rail.current?.contains(event.target as Node)) rail.current.focus({ preventScroll: true });
    }}>
      <canvas className="stage-glow" width="4" height="4" aria-hidden="true" ref={glow} key={current.id} />
      <div className="stage-logo" aria-hidden="true" key={'type-' + current.id}>
        <b>STILL</b><span>Frames</span>
      </div>
      <div className="stage-rail" ref={rail} tabIndex={-1}
        onPointerDown={begin} onPointerMove={slide} onPointerUp={release} onPointerCancel={release}
        onLostPointerCapture={event => {
          // A touch link relinquishes its implicit capture when the rail
          // takes over a drag. Only the rail's own release ends the gesture.
          if (event.target === event.currentTarget) release(event);
        }}
        onClickCapture={event => {
          if (moved.current && event.detail) { event.preventDefault(); event.stopPropagation(); }
        }}
        onDragStart={e => e.preventDefault()}>
        {steps.map(step => {
          const at = wrap(index + step);
          const album = albums[at];
          const style = { '--slot': step } as React.CSSProperties;
          // Keep the DOM identity of a print as it moves to and from the front.
          const key = position + step;
          return (
            <Link key={key} to={`/gallery/${album.id}`} state={{ fromGallery: true }} style={style} className={`stage-print${step ? '' : ' is-front'}`}
              aria-label={step ? `切换到${album.title}` : `打开相册「${album.title}」`}
              tabIndex={step ? -1 : 0} onClick={e => {
                if (step) { e.preventDefault(); move(step); }
              }}>
              <JournalCover id={album.id} src={album.cover} load="eager" />
              {!step && <>
                <span className="stage-tag">NO. {serial(index + 1)}</span>
                <span className="stage-count">{album.photoCount} 张</span>
                <ArrowUpRight className="stage-open" />
              </>}
            </Link>
          );
        })}
      </div>
      <div className="stage-meta">
        <div className="stage-title" aria-live="polite" aria-atomic="true">
          <Link to={`/gallery/${current.id}`} state={{ fromGallery: true }} key={current.id}>
            <h2>{current.title}</h2>
            <p>{current.description || `${current.photoCount} 张照片`}</p>
          </Link>
        </div>
        {n > 1 && <div className="stage-pager">
          <button type="button" onClick={() => move(-1)} aria-label="上一本相册"><ArrowLeft /></button>
          <span>{serial(index + 1)} <i>/</i> {serial(n)}</span>
          <button type="button" onClick={() => move(1)} aria-label="下一本相册"><ArrowRight /></button>
        </div>}
      </div>
    </div>
  );
}

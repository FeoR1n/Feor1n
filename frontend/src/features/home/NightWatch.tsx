import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Aperture, ArrowUpRight, Expand, RotateCw, X } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/time';
import { prefersReducedMotion } from '../motion/useReducedMotion';
import lighthouse from '../../assets/tides/lighthouse.webp';
import './nightWatch.css';

const AlbumLightbox = lazy(() => import('../../components/AlbumLightbox'));
type Reel = Awaited<ReturnType<typeof api.reel>>;

function NightType() {
  return (
    <svg className="night-block" viewBox="0 0 976 220" fill="currentColor" aria-hidden="true">
      <path d="M0 217V3H59L139 121V3H195V217H138L56 98V217ZM211 3H269V217H211Z"/>
      <path d="M493 95H390V136H437C432 157 415 170 390 170C356 170 340 146 340 110S357 49 390 49C411 49 426 60 433 77H492C482 28 443 0 390 0C322 0 281 43 281 110S321 220 387 220C453 220 493 181 493 118Z"/>
      <path d="M505 3H564V84H639V3H698V217H639V134H564V217H505ZM710 3H906V52H837V217H779V52H710Z"/>
      <circle cx="947" cy="190" r="29" fill="#ff9460"/>
    </svg>
  );
}

export function NightWatch() {
  const frame = useRef<HTMLImageElement>(null);
  const scene = useRef<HTMLElement>(null);
  const pending = useRef<AbortController>();
  const [status, setStatus] = useState<'idle' | 'loading' | 'empty' | 'failed'>('idle');
  const [reel, setReel] = useState<Reel>([]);
  const [index, setIndex] = useState(0);
  const [view, setView] = useState(false);
  const [faded, setFaded] = useState(false);
  const current = reel[index];
  const busy = status === 'loading';
  const empty = status === 'empty';

  useEffect(() => () => pending.current?.abort(), []);

  function select(next: number) {
    setFaded(false);
    setIndex(next);
  }

  async function draw() {
    if (pending.current || view) return;
    const node = scene.current!;
    if (!prefersReducedMotion()) {
      node.querySelector('.beacon-flood')?.animate([{ opacity: 0 }, { opacity: .85, offset: .23 }, { opacity: 0 }],
        { duration: 1150 });
    }
    const box = node.getBoundingClientRect();
    if (box.top < -innerHeight * .14 || box.top > innerHeight * .18) {
      node.scrollIntoView({ block: 'center', behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
    }
    if (index < reel.length - 1) return select(index + 1);
    if (current && reel.length < 12) return select(0);

    const controller = new AbortController();
    pending.current = controller;
    setStatus('loading');
    try {
      const next = await api.reel(controller.signal);
      if (controller.signal.aborted) return;
      if (next.length > 1 && next[0].photo.id === current?.photo.id) next.push(next.shift()!);
      select(0);
      setReel(next);
      setStatus(next.length ? 'idle' : 'empty');
    } catch {
      if (!controller.signal.aborted) setStatus('failed');
    } finally {
      pending.current = undefined;
    }
  }

  function reset() {
    setReel([]);
    select(0);
    setStatus('idle');
    scene.current?.querySelector<HTMLButtonElement>('.cast-button')?.focus({ preventScroll: true });
  }

  return (
    <section id="watch" className="night-watch" ref={scene} data-scene data-drawn={!!current} aria-labelledby="watch-title">
      <div className="watch-viewport">
        <div className="watch-sky" aria-hidden="true">
          <img data-src={lighthouse} alt="" width="1536" height="1024" decoding="async" />
          <div className="signal-plane"><i className="beacon-ray" /><i className="beacon-source" /></div>
          <div className="beacon-flood" />
        </div>
        <div className="watch-top">
          <h2 className="plate-label" id="watch-title">04 &nbsp; / &nbsp; 夜航</h2>
          {current ?
            <button type="button" className="chapter-link" disabled={busy} onClick={reset}>收回相纸 <X /></button>
            : <Link className="chapter-link" to="/gallery">相册 <ArrowUpRight /></Link>}
        </div>
        <div className="watch-lettering" aria-hidden="true">
          <NightType />
          <span className="ink-title">Signal</span>
        </div>
        {!current && !empty && <button type="button" className="beacon" aria-label="点亮灯塔，随机看照片"
          disabled={busy} onClick={draw}><i /></button>}
        {current && (
          <button type="button" className="cast-print" disabled={busy} aria-label={'打开照片，' + (current.photo.caption || current.albumTitle)}
            onClick={() => setView(true)}>
            <span className="cast-paper" key={current.photo.id}>
              <span className="cast-window">
                {faded ? <Aperture /> : <img src={current.photo.thumb || current.photo.url} alt="" ref={frame} data-frame={current.photo.id}
                  onError={() => setFaded(true)} decoding="async" />}
                <span><Expand /></span>
              </span>
              <span className="cast-label">
                <span>{current.photo.caption || current.albumTitle}</span>
                <time>{formatDate(current.photo.uploadedOn)}</time>
              </span>
            </span>
          </button>
        )}
        <div className="watch-base">
          <div aria-live="polite" aria-atomic="true">
            {status === 'failed' ? <p>没能取到照片，<br />再试一次吧。</p>
              : empty ? <p>这一片海，<br />还在等第一张照片。</p>
              : current ? <Link to={'/gallery/' + current.albumId} className="caught-in">
                <small>来自相册</small><span>{current.albumTitle}</span><ArrowUpRight />
              </Link> : <p>按下快门的那一秒，<br />还在海上。</p>}
          </div>
          {empty ? <Link to="/gallery" className="cast-button">去相册 <ArrowUpRight /></Link>
            : reel.length === 1 ? <button type="button" className="cast-button" onClick={() => setView(true)}><Expand />看大图</button>
            : <button type="button" className="cast-button" onClick={draw} disabled={busy}>
              {current || busy ? <RotateCw /> : <Aperture />}
              {busy ? '正在显影…' : status === 'failed' ? '重新取片' : current ? '再捞一张' : '捞一张照片'}
            </button>}
        </div>
      </div>
      {current && view && <Suspense fallback={<span className="cast-loading" role="status">正在打开…</span>}>
        <AlbumLightbox photos={reel.map(item => item.photo)} title={current.albumTitle}
          index={index} onIndex={select} onClose={() => setView(false)}
          thumbnail={photo => photo === current.photo && frame.current?.dataset.frame === String(current.photo.id)
            ? frame.current : null} />
      </Suspense>}
    </section>
  );
}

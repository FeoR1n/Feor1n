import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ArrowUpRight, ImageOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from '../motion/useReducedMotion';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/time';
import { LoadingLine, ErrorState } from '../../components/editorial';
import type { SpatialPhoto } from '../spatial/spatial.types';
import './replay.css';

const SpatialScene = lazy(() => import('../spatial/SpatialScene'));

export default function ReplayPage() {
  const [photos, setPhotos] = useState<SpatialPhoto[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [slides, setSlides] = useState(() => matchMedia('(max-width: 860px), (pointer: coarse)').matches);
  const reduced = useReducedMotion();
  useEffect(() => {
    let active = true;
    const load = async () => {
      const result: SpatialPhoto[] = [];
      for (let page = 1; active && page <= 6; page++) {
        const batch = await api.moments(page);
        for (const item of batch.items) {
          if (item.isLocked || !(item.coverThumb || item.coverUrl)) continue;
          result.push({
            id: `moment-${item.id}`, title: item.title, imageUrl: item.coverUrl || item.coverThumb,
            thumbnailUrl: item.coverThumb || item.coverUrl, dateLabel: formatDate(item.momentDate),
            href: `/moments/${item.slug}`,
          });
          if (result.length >= 24) break;
        }
        if (!batch.hasNext || result.length >= 24) break;
      }
      if (active) setPhotos(result.reverse());
    };
    void load().catch(() => active && setFailed(true));
    return () => { active = false; };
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
            <p>点滴里的封面会出现在这里。</p>
            <Link to="/moments" className="text-link">返回点滴 <ArrowUpRight /></Link>
          </section>
        ) : slides || reduced ? (
          <PhotoSlides photos={photos} onExplore={reduced ? undefined : () => setSlides(false)} />
        ) : <Suspense fallback={loading}><SpatialScene photos={photos} sectionId="replay" /></Suspense>}
    </div>
  );
}

function PhotoSlides({ photos, onExplore }: { photos: SpatialPhoto[]; onExplore?: () => void }) {
  const strip = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const move = (index: number) => {
    strip.current?.children[index]?.scrollIntoView({ inline: 'center', block: 'nearest' });
  };

  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      for (const item of entries) {
        if (item.isIntersecting) setCurrent(Number((item.target as HTMLElement).dataset.index));
      }
    }, { root: strip.current, threshold: .6 });
    Array.from(strip.current!.children).forEach(child => observer.observe(child));
    return () => observer.disconnect();
  }, []);

  return (
    <section className="photo-slides" aria-label="照片漫游">
      <header>
        <Link to="/moments" className="text-link"><ChevronLeft />点滴</Link>
        <h1>照片漫游</h1>
        {onExplore && <button type="button" className="text-link" onClick={onExplore}>进入 3D</button>}
      </header>
      <div className="slide-strip" ref={strip}>
        {photos.map((photo, i) => (
          <Link to={photo.href ?? '/moments'} key={photo.id} data-index={i} aria-current={i === current}>
            <div className="slide-frame">
              <img src={photo.thumbnailUrl || photo.imageUrl} alt="" loading="lazy" decoding="async" />
              <img src={photo.imageUrl} alt="" loading={i ? 'lazy' : 'eager'} decoding="async" />
            </div>
            <time>{photo.dateLabel}</time>
            <span>{photo.title} <ArrowUpRight /></span>
          </Link>
        ))}
      </div>
      <div className="slide-pager">
        <button type="button" aria-label="上一张" disabled={!current} onClick={() => move(current - 1)}><ChevronLeft /></button>
        <span aria-live="polite">{current + 1} / {photos.length}</span>
        <button type="button" aria-label="下一张" disabled={current === photos.length - 1} onClick={() => move(current + 1)}><ChevronRight /></button>
      </div>
    </section>
  );
}

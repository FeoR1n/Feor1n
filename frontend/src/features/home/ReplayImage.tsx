import { lazy, Suspense, useEffect, useState } from 'react';
import { Expand, ImageOff } from 'lucide-react';
import type { api } from '../../lib/api';

export type Frame = Awaited<ReturnType<typeof api.replay>>[number];
export const serial = (n: number) => String(n).padStart(2, '0');
export const link = (photo: Frame) => '/moments/' + encodeURIComponent(photo.slug);

// Load only the nearby thumbnails. On faster connections allow the active
// frame to sharpen, but leave original files for the full-screen viewer.
export function useSettledFrame(index: number) {
  const [focus, setFocus] = useState(-1);
  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: {
      saveData?: boolean; effectiveType?: string;
    } }).connection;
    if (connection?.saveData || connection?.effectiveType?.endsWith('2g')) return;
    const timer = window.setTimeout(() => setFocus(index), 320);
    return () => window.clearTimeout(timer);
  }, [index]);
  return focus === index;
}

export function ReplayImage({ frame, sharpen }: { frame: Frame; sharpen: boolean }) {
  const src = sharpen && frame.preview !== frame.url ? frame.preview : frame.thumb;
  return <>
    <img src={src} alt="" draggable={false} decoding="async"
      onLoad={e => {
        const img = e.currentTarget;
        img.hidden = false;
        img.parentElement!.style.setProperty('--ratio', String(img.naturalWidth / img.naturalHeight));
      }}
      onError={e => {
        const img = e.currentTarget;
        if (img.getAttribute('src') !== frame.thumb) img.src = frame.thumb;
        else img.hidden = true;
      }} />
    <ImageOff className="film-missing" /><Expand className="film-expand" />
  </>;
}

const AlbumLightbox = lazy(() => import('../../components/AlbumLightbox'));

export function ReplayPlayer({ photos, index, source, autoplay = false, onIndex, onClose }: {
  photos: Frame[]; index: number; source?: HTMLImageElement | null; autoplay?: boolean;
  onIndex: (index: number) => void; onClose: () => void;
}) {
  return <Suspense fallback={<span role="status" className="cast-loading">正在打开…</span>}>
    <AlbumLightbox title="照片漫游" autoplay={autoplay} index={index}
      photos={photos.map(item => ({ ...item, caption: item.title, takenOn: item.date }))}
      thumbnail={item => item.url === photos[index].url ? source : null}
      onIndex={onIndex} onClose={onClose} />
  </Suspense>;
}

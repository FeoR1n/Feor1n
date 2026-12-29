import { ReplyButton } from '../../features/reply/ReplyButton';
import { DayButton } from '../../features/day/DayButton';
import { inscription, journalText } from './notes';
import { useState, type CSSProperties, type RefObject } from 'react';
import { Aperture, LoaderCircle, PenLine, RefreshCw } from 'lucide-react';

export interface Photo {
  url: string;
  caption?: string | null;
  uploadedAt?: string;
  uploadedOn?: string;
  takenOn?: string;
  thumb?: string;
}

export const frameNumber = (n: number) => String(n).padStart(2, '0');

function dimensions(image?: HTMLImageElement | null) {
  return image?.naturalWidth ? { w: image.naturalWidth, h: image.naturalHeight } : undefined;
}

export function printTitle(photo: Photo, number: number) {
  return photo.caption || journalText(photo)?.[0] || 'Frame ' + frameNumber(number);
}

export function PhotoPrint({ photo, source, preview, number, title, mount, flipped, onEdit, onLight, onReady }: {
  photo: Photo; source?: HTMLImageElement | null; preview?: string; number: number; title?: string;
  mount: RefObject<HTMLDivElement>; flipped: boolean; onEdit?: () => void;
  onLight: (element: HTMLImageElement) => void; onReady: (ok: boolean) => void;
}) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [size, setSize] = useState(() => dimensions(source));
  const [original, setOriginal] = useState<HTMLImageElement>();
  const [brokenPreview, setBrokenPreview] = useState(false);
  const text = inscription(photo);
  const day = photo.uploadedOn || photo.takenOn;
  const label = photo.takenOn || (photo.uploadedAt ? '入册  ' + photo.uploadedAt : 'No. ' + frameNumber(number));
  const placeholder = preview && !brokenPreview && status !== 'ready';
  return (
    <div data-print="" className="photo-mount" ref={mount}
      style={{ '--ratio': size ? size.w / size.h : 1 } as CSSProperties}>
      <div className="photo-tilt">
        <div className="photo-paper">
          <div className="photo-face" aria-hidden={flipped}>
            {placeholder && <img className="photo-low" src={preview} draggable={false} alt=""
              onError={() => setBrokenPreview(true)}
              onLoad={e => {
                setSize(dimensions(e.currentTarget));
                onLight(e.currentTarget);
              }} />}
            {status !== 'failed' &&
              <img className="photo-high" src={photo.url} decoding="async" alt={photo.caption || journalText(photo)?.[0] || '第 ' + number + ' 张照片'}
                draggable={false} style={{ opacity: status === 'ready' ? 1 : 0 }}
                onLoad={e => {
                  setSize(dimensions(e.currentTarget));
                  onLight(e.currentTarget);
                  const img = e.currentTarget;
                  if (new URL(img.src).origin === location.origin) setOriginal(img);
                  setStatus('ready');
                  onReady(true);
                }}
                onError={() => { setStatus('failed'); onReady(false); }} />}
            {status === 'ready' && <div className="photo-glint" aria-hidden="true" />}
            {status === 'loading' && !placeholder && <LoaderCircle className="photo-loading" aria-label="正在加载照片" />}
            {status === 'failed' && !flipped && <div role="alert">
              <span>{placeholder ? '当前显示预览图' : '照片暂时无法显示'}</span>
              <button type="button" onPointerDown={e => e.stopPropagation()} onClick={() => setStatus('loading')}>
                <RefreshCw /> 重试
              </button>
            </div>}
          </div>
          <div className="photo-reverse" aria-hidden={!flipped}>
            <div className="postmark">
              <span>{title || '手记'}</span>
              {preview ? <div className="print-stamp" aria-hidden="true">
                <img src={preview} alt="" draggable={false} />
                <svg viewBox="0 0 105 48">
                  <circle cx="79" cy="23" r="20" /><circle cx="79" cy="23" r="16" />
                  {[12, 19, 26].map(y => <path key={y} d={'M0 ' + y + 'q8-5 16 0t16 0t16 0t16 0'} />)}
                </svg>
              </div> : <Aperture />}
            </div>
            <p data-length={text && text.length > 40 ? 'long' : 'short'} tabIndex={flipped && text && text.length > 40 ? 0 : undefined}
              onPointerDown={e => {
                if (e.currentTarget.scrollHeight > e.currentTarget.clientHeight + 1) e.stopPropagation();
              }}>
              {text || 'No. ' + frameNumber(number)}
            </p>
            <div className="print-writing" hidden={!flipped}>
              {flipped && onEdit && <button type="button" className="edit-inscription"
                onPointerDown={e => e.stopPropagation()} onClick={onEdit}>
                <PenLine />{photo.caption ? '改题注' : '写题注'}
              </button>}
              {day && original && <ReplyButton date={day} label="夹进信里" photo={original} />}
            </div>
            <div className="print-meta">
              {flipped && day ?
                <DayButton className="print-day" date={day}>{label}</DayButton>
                : <span>{label}</span>}
              {status === 'ready' && size && <span>{size.w} × {size.h} px</span>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Match a cropped wall thumbnail without stretching the original. The clip
// opens while the print travels. An offscreen origin uses a short lift.
export function printFlight(paper: HTMLElement, thumbnail: HTMLImageElement | null | undefined) {
  const from = thumbnail?.naturalWidth && thumbnail.isConnected ? thumbnail.getBoundingClientRect() : null;
  const to = paper.getBoundingClientRect();
  if (!from || !from.width || !to.width || from.bottom < 0 || from.top > innerHeight ||
    from.left > innerWidth || from.right < 0) {
    return { transform: 'perspective(1100px) translateY(40px) rotateX(9deg) scale(.84)', opacity: 0 };
  }
  const scale = Math.max(from.width / to.width, from.height / to.height);
  const x = from.x - to.x + (from.width - to.width) / 2;
  const y = from.y - to.y + (from.height - to.height) / 2;
  const clipX = Math.max(0, (to.width - from.width / scale) / 2);
  const clipY = Math.max(0, (to.height - from.height / scale) / 2);
  return {
    transform: 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + scale + ')',
    clipPath: 'inset(' + clipY + 'px ' + clipX + 'px round 3px)',
  };
}

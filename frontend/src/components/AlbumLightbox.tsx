import { useEffect, useRef, useState } from 'react';
import { Aperture, ArrowLeft, ArrowRight, LoaderCircle, Pause, Play, Scan, Trash2, X } from 'lucide-react';
import { prefersReducedMotion } from '../features/motion/useReducedMotion';
import './lightbox.css';

interface Photo {
  url: string;
  caption?: string | null;
  uploadedAt?: string;
}

interface LightboxProps<T extends Photo> {
  title?: string;
  photos: T[];
  index: number;
  preview: (photo: T) => string | undefined;
  onIndex: (index: number) => void;
  onClose: () => void;
  onDelete?: (photo: T) => Promise<void>;
}

interface Drag {
  x: number;
  y: number;
  start: number;
  axis?: 'x' | 'y';
  reduced: boolean;
}

function zoomed() {
  return (window.visualViewport?.scale ?? 1) > 1;
}

const frameNumber = (n: number) => String(n).padStart(2, '0');

function slideTransform(x: number) {
  const turn = Math.max(-1, Math.min(1, x / window.innerWidth));
  return `perspective(1500px) translate3d(${x}px,0,0) rotateY(${-turn * 8}deg) scale(${1 - Math.abs(turn) * .055})`;
}

function PhotoFrame({ photo, preview, onLight, onReady }: {
  photo: Photo;
  preview?: string;
  onLight: (image: HTMLImageElement) => void;
  onReady: () => void;
}) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  return (
    <div className="lightbox-frame">
      {status !== 'ready' && (preview
        ? <img src={preview} alt="" draggable={false} className="lightbox-preview" onLoad={e => onLight(e.currentTarget)} />
        : status === 'loading' && <LoaderCircle className="lightbox-loading" aria-label="正在加载照片" />)}
      {status === 'failed' ? <p role="alert">{preview ? '原图加载失败，已显示预览图' : '无法显示照片'}</p> :
        <img src={photo.url} alt={photo.caption || '照片'} draggable={false} decoding="async"
          style={{ visibility: status === 'ready' ? 'visible' : 'hidden' }}
          onLoad={e => {
            onLight(e.currentTarget);
            setStatus('ready');
            onReady();
          }}
          onError={() => { setStatus('failed'); onReady(); }} />}
    </div>
  );
}

export default function AlbumLightbox<T extends Photo>({
  title, photos, index, preview, onIndex, onClose, onDelete,
}: LightboxProps<T>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const light = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const closing = useRef(false);
  const [focused, setFocused] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [loaded, setLoaded] = useState('');
  const photo = photos[index];
  const multiple = photos.length > 1;
  const offsetIndex = (delta: number) => (index + delta + photos.length) % photos.length;
  const start = Math.max(0, Math.min(index - 3, photos.length - 7));
  const advancing = playing && multiple && loaded === photo.url;

  // 只画一次 4×5 的光色底图，优先取已加载的缩略图，不再请求原图或逐帧模糊。
  function illuminate(image: HTMLImageElement) {
    const panel = light.current;
    if (!panel || panel.dataset.ready || !image.naturalWidth) return;
    const ctx = panel.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(image, 0, 0, panel.width, panel.height);
    panel.dataset.ready = 'true';
  }

  useEffect(() => {
    const node = dialog.current!;
    const background = shade.current!;
    const area = stage.current!;
    const strip = track.current!;
    node.showModal();

    // 仅照片区域跟手。按钮、可滚动图注和浏览器的双指缩放保留原生行为。
    const onMove = (event: TouchEvent) => {
      const gesture = drag.current;
      if (!gesture || event.touches.length !== 1 || zoomed()) return;
      const dx = event.touches[0].clientX - gesture.x;
      const dy = event.touches[0].clientY - gesture.y;
      if (!gesture.axis) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
        gesture.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        strip.style.overflow = gesture.axis === 'y' ? 'hidden' : '';
        if (gesture.axis === 'y' && !gesture.reduced) node.dataset.dismissing = 'true';
        setPlaying(false);
      }
      if (event.cancelable) event.preventDefault();
      if (gesture.reduced) return;
      if (gesture.axis === 'x') {
        strip.style.transform = slideTransform(multiple ? dx : dx * .16);
      } else {
        const progress = Math.min(1, Math.abs(dy) / 320);
        strip.style.transform = `translate3d(0,${dy}px,0) scale(${1 - progress * .16})`;
        background.style.opacity = String(1 - progress * .65);
      }
    };
    area.addEventListener('touchmove', onMove, { passive: false });
    return () => {
      area.removeEventListener('touchmove', onMove);
      node.close();
    };
  }, [multiple]);

  // 换页时同步更新索引，让新照片从手指松开的位置继续移动。
  function settle(delta = 0, distance = 0) {
    drag.current = null;
    if (closing.current) return;
    delete dialog.current!.dataset.dismissing;
    const background = shade.current!;
    const strip = track.current!;
    if (delta) strip.style.overflow = '';
    const from = delta ? slideTransform(Math.sign(delta) * strip.clientWidth + distance) : strip.style.transform;
    const opacity = background.style.opacity;
    strip.style.transform = '';
    background.style.opacity = '';
    if (!prefersReducedMotion()) {
      const timing = { duration: delta ? 365 : 270, easing: 'cubic-bezier(.18,.78,.19,1)' };
      if (Math.abs(delta) > 1) {
        strip.animate([{ opacity: .15, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], timing);
      } else if (from) {
        strip.animate([{ transform: from }, { transform: 'none' }], timing);
      }
      if (opacity) background.animate([{ opacity }, { opacity: 1 }], timing);
    }
    if (delta) onIndex(offsetIndex(delta));
  }

  // 等当前帧加载完再计时，切出页面或手动操作即暂停。
  useEffect(() => {
    if (!playing) return;
    const stop = () => { if (document.hidden || zoomed()) setPlaying(false); };
    document.addEventListener('visibilitychange', stop);
    window.visualViewport?.addEventListener('resize', stop);
    const timer = advancing ? window.setTimeout(() => settle(1), 5000) : undefined;
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', stop);
      window.visualViewport?.removeEventListener('resize', stop);
    };
  }, [playing, advancing, index, photos.length]);

  function navigate(delta: number) {
    setPlaying(false);
    settle(delta);
  }

  function toggleFocus() {
    stage.current?.focus({ preventScroll: true });
    setFocused(v => !v);
  }

  function close(dy = 0) {
    if (closing.current) return;
    closing.current = true;
    drag.current = null;
    setPlaying(false);
    if (prefersReducedMotion()) return onClose();
    const strip = track.current!;
    const node = dialog.current!;
    strip.style.overflow = 'hidden';
    const timing = { duration: 195, easing: 'ease-out', fill: 'forwards' as const };
    const end = dy ? dy + Math.sign(dy) * 90 : 0;
    strip.animate([{ transform: strip.style.transform || 'none' }, { transform: `translateY(${end}px) scale(.9)` }], timing);
    node.animate([{ opacity: 1 }, { opacity: 0 }], timing).onfinish = onClose;
  }

  function endDrag(event: React.TouchEvent) {
    const gesture = drag.current;
    if (!gesture?.axis || zoomed()) return settle();
    const touch = event.changedTouches[0];
    const dx = touch.clientX - gesture.x;
    const dy = touch.clientY - gesture.y;
    const elapsed = Math.max(1, event.timeStamp - gesture.start);
    if (gesture.axis === 'x' && multiple && Math.abs(dx) > Math.abs(dy)) {
      const threshold = Math.min(96, window.innerWidth * .19);
      if (Math.abs(dx) > threshold || (Math.abs(dx) > 28 && Math.abs(dx) / elapsed > .5)) {
        return settle(dx < 0 ? 1 : -1, dx);
      }
    } else if (gesture.axis === 'y' && Math.abs(dy) > Math.abs(dx) * 1.25) {
      const threshold = Math.min(132, Math.max(78, window.innerHeight * .16));
      if (Math.abs(dy) > threshold || (Math.abs(dy) > 54 && Math.abs(dy) / elapsed > .72)) {
        return close(dy);
      }
    }
    settle();
  }

  return (
    <dialog className="lightbox" ref={dialog} aria-label="照片查看器"
      data-focus={focused} data-single={!multiple} data-caption={photo.caption ? 'text' : photo.uploadedAt ? 'date' : 'none'}
      onCancel={e => { e.preventDefault(); close(); }}
      onKeyDown={e => {
        if (multiple && e.key === 'ArrowLeft') navigate(-1);
        if (multiple && e.key === 'ArrowRight') navigate(1);
        if (e.key === 'Tab') setFocused(false);
        if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) {
          if (e.key.toLowerCase() === 'f') toggleFocus();
          if (multiple && e.key.toLowerCase() === 'p') setPlaying(v => !v);
        }
      }}>
      <div ref={shade} className="lightbox-shade">
        <canvas key={photo.url} ref={light} width="4" height="5" aria-hidden="true" />
      </div>
      <div ref={stage} className="lightbox-stage" tabIndex={-1}
        onClick={e => {
          if (focused || e.target !== e.currentTarget) toggleFocus();
          else close();
        }}
        onTouchStart={e => {
          if (closing.current) return;
          if (e.touches.length !== 1 || zoomed()) {
            setPlaying(false);
            return settle();
          }
          const { clientX: x, clientY: y } = e.touches[0];
          track.current!.getAnimations().forEach(animation => animation.cancel());
          drag.current = { x, y, start: e.timeStamp, reduced: prefersReducedMotion() };
        }}
        onTouchCancel={() => settle()} onTouchEnd={endDrag}>
        <div className="lightbox-track" ref={track}>
          <PhotoFrame key={photo.url} photo={photo} preview={preview(photo)} onLight={illuminate} onReady={() => setLoaded(photo.url)} />
          {multiple && [-1, 1].map(delta => {
            const thumb = preview(photos[offsetIndex(delta)]);
            return (
              <div className="lightbox-frame" aria-hidden="true" key={delta} style={{ transform: `translateX(${delta * 100}%)` }}>
                {thumb && <img src={thumb} alt="" draggable={false} decoding="async" className="lightbox-preview" />}
              </div>
            );
          })}
        </div>
      </div>

      <header className="lightbox-head">
        <div className="lightbox-identity">
          <Aperture aria-hidden="true" />
          <div>
            {title && <p>{title}</p>}
            <div className="lightbox-count" aria-live="polite" aria-atomic="true">
              <span>FRAME</span><b>{frameNumber(index + 1)}</b> / {frameNumber(photos.length)}
            </div>
          </div>
        </div>
        <button type="button" className="lightbox-close" aria-label="关闭" onClick={() => close()}><X /></button>
        {onDelete && <button type="button" className="lightbox-delete" aria-label="删除这张照片"
          onClick={() => { setPlaying(false); void onDelete(photo); }}><Trash2 /></button>}
        <button type="button" aria-label={focused ? '显示控件' : '隐藏控件'} title="轻点照片切换控件 (F)"
          aria-keyshortcuts="f" onClick={toggleFocus}><Scan /></button>
      </header>

      <footer className="lightbox-foot">
        <div className="lightbox-caption" key={index}>
          {photo.caption}
          {photo.uploadedAt && <time>上传于 {photo.uploadedAt}</time>}
        </div>
        {multiple && <>
          <nav className="lightbox-reel" aria-label="底片预览">
            {photos.slice(start, start + 7).map((item, n) => {
              const target = start + n;
              const thumb = preview(item);
              return (
                <button type="button" key={target} aria-current={index === target}
                  aria-label={`第 ${target + 1} 张`} onClick={() => navigate(target - index)}>
                  {thumb ? <img src={thumb} alt="" decoding="async" /> : frameNumber(target + 1)}
                </button>
              );
            })}
          </nav>
          <div className="lightbox-transport">
            <button type="button" aria-label="上一张" onClick={() => navigate(-1)}><ArrowLeft /></button>
            <button type="button" className="lightbox-play" aria-label={playing ? '暂停放映' : '自动放映'}
              title={playing ? '暂停放映 (P)' : '自动放映 (P)'} aria-keyshortcuts="p" onClick={() => setPlaying(v => !v)}>
              {advancing && <svg key={index} className="lightbox-timer" viewBox="0 0 54 54" aria-hidden="true">
                <circle cx="27" cy="27" r="26" pathLength="1" />
              </svg>}
              {playing ? <Pause /> : <Play />}
            </button>
            <button type="button" aria-label="下一张" onClick={() => navigate(1)}><ArrowRight /></button>
          </div>
        </>}
      </footer>
    </dialog>
  );
}

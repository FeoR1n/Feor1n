import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactElement } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Ellipsis, Minimize2, ZoomOut } from 'lucide-react';
import { StudioOverlay } from '../features/studio/StudioEntry';
import { prefersReducedMotion } from '../features/motion/useReducedMotion';
import { PhotoPrint, printFlight, type Photo } from './viewer/PhotoPrint';
import { Controls, ViewerSheet, type Sheet } from './viewer/PhotoControls';
import { usePhotoGestures } from './viewer/usePhotoGestures';
import { usePaperFinish } from './viewer/usePrintLight';
import './lightbox.css';
import './viewer/printLight.css';

interface LightboxProps<T extends Photo> {
  title?: string;
  photos: T[];
  autoplay?: boolean;
  index: number;
  thumbnail: (photo: T) => HTMLImageElement | null | undefined;
  onIndex: (index: number) => void;
  onClose: () => void;
  onDelete?: (photo: T) => Promise<void>;
  onCaption?: (photo: T, value: string) => Promise<void>;
}

const openFrame = { transform: 'none', clipPath: 'inset(-80px round 0px)', opacity: 1 };

export default function AlbumLightbox<T extends Photo>({
  title, photos, index, thumbnail, autoplay, onIndex, onClose, onDelete, onCaption,
}: LightboxProps<T>): ReactElement {
  const dialog = useRef<HTMLDialogElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [focused, setFocused] = useState(false);
  const [playing, setPlaying] = useState(!!autoplay && photos.length > 1);
  const [seconds, setSeconds] = useState(5);
  // -1 while decoding, null after a failed load. A deliberate play after
  // failure should start at the next photo, never leave a frozen timer.
  const [ready, setReady] = useState<number | null>(-1);
  const [hint, setHint] = useState(true);
  const surface = usePaperFinish();
  const photo = photos[index];
  const multiple = photos.length > 1;
  const advancing = playing && multiple && ready === index;
  const wrap = (n: number) => (n + photos.length) % photos.length;
  const previewAt = (n: number) => {
    const item = photos[n];
    const image = thumbnail(item);
    if (image?.naturalWidth) return image.currentSrc;
    if (item.thumb && item.thumb !== item.url) return item.thumb;
    return undefined;
  };

  const { area, track, mount, zoomed, toggleZoom, prepareStep, cancelTap, rememberFrame, handlers } = usePhotoGestures({
    index, multiple, flipped, focused, finish: surface.finish, canLight: !sheet && ready === index,
    onClose: close, onTap: focus, onStep: navigate, onPause: pause,
  });

  // Two tiny colour fields cross-fade. Sampling the decoded print requires
  // no additional image requests and no full-size blur on each animation frame.
  function illuminate(image: HTMLImageElement) {
    const layer = shade.current!;
    if (layer.dataset.frame === String(index) || !image.naturalWidth) return;
    const panes = layer.querySelectorAll('canvas');
    const target = panes[0].hasAttribute('data-lit') ? panes[1] : panes[0];
    const ctx = target.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(image, 0, 0, target.width, target.height);
    layer.dataset.frame = String(index);
    panes.forEach(p => p.toggleAttribute('data-lit', target === p));
  }

  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    const paper = mount.current!;
    if (!prefersReducedMotion()) {
      paper.animate([printFlight(paper, thumbnail(photo)), openFrame],
        { duration: 475, easing: 'cubic-bezier(.17,.83,.2,1)' });
    }
    return () => node.close();
  }, []);

  function pause() {
    setPlaying(false);
  }

  function close(dy = 0) {
    if (closing.current) return;
    closing.current = true;
    cancelTap();
    pause();
    if (prefersReducedMotion()) return onClose();
    const node = dialog.current!;
    const paper = mount.current!;
    node.dataset.closing = '';
    const timing = { duration: 295, easing: 'cubic-bezier(.42,0,.2,1)', fill: 'forwards' as const };
    const target = thumbnail(photo);
    if (dy || flipped || zoomed || !target?.naturalWidth) {
      const rail = track.current!;
      const end = dy ? dy + Math.sign(dy) * 95 : 22;
      rail.animate([{ transform: rail.style.transform || 'none' },
        { transform: 'translateY(' + end + 'px) scale(.9)', opacity: 0 }], timing);
    } else {
      paper.animate([openFrame, printFlight(paper, target)], timing);
    }
    node.animate([{ opacity: 1, offset: .7 }, { opacity: 0 }], timing).onfinish = onClose;
  }

  function turn(delta: number, distance = 0) {
    if (!multiple || !delta || closing.current) return;
    setFlipped(false);
    setReady(-1);
    setHint(false);
    prepareStep(delta, distance);
    onIndex(wrap(index + delta));
  }

  function navigate(delta: number, distance = 0) {
    pause();
    turn(delta, distance);
  }

  function focus() {
    cancelTap();
    if (flipped) return setFlipped(false);
    if (zoomed) return toggleZoom();
    rememberFrame();
    area.current?.focus({ preventScroll: true });
    setFocused(v => !v);
  }

  function show(name: Sheet) {
    cancelTap();
    pause();
    setSheet(name);
  }

  function flip() {
    cancelTap();
    pause();
    setFlipped(v => !v);
  }

  function zoom() {
    setFlipped(false);
    toggleZoom();
  }

  function play() {
    cancelTap();
    setFlipped(false);
    if (ready === null) turn(1);
    setPlaying(v => !v);
  }

  // Stay on the same photo until decoding finishes. Stop on manual gestures,
  // a hidden tab, or when the user opens the contact sheet.
  useEffect(() => {
    if (!playing) return;
    const stop = () => { if (document.hidden) pause(); };
    document.addEventListener('visibilitychange', stop);
    const timer = advancing ? window.setTimeout(() => turn(1), seconds * 1000) : undefined;
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', stop);
    };
  }, [playing, advancing, index, seconds]);

  const immersive = focused || zoomed;
  useLayoutEffect(() => {
    // The slider and transport disappear when the image fills the screen.
    // Restore keyboard navigation before the browser drops focus to <body>.
    if (!sheet && (immersive || !dialog.current?.contains(document.activeElement))) {
      area.current?.focus({ preventScroll: true });
    }
  }, [immersive, index, flipped, sheet]);

  return createPortal(
    <dialog className="lightbox" ref={dialog} aria-label="照片查看器"
      data-finish={surface.finish} data-focus={immersive} data-zoom={zoomed} data-flip={flipped} data-single={!multiple} data-playing={playing}
      onCancel={e => {
        // A photo can open another native dialog. Its cancel event also
        // travels through this React tree when the dialog uses a portal.
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        if (sheet) setSheet(null); else close();
      }}
      onKeyDown={e => {
        if (sheet || e.ctrlKey || e.metaKey || e.altKey || closing.current) return;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          navigate(e.key === 'ArrowLeft' ? -1 : 1);
        }
        if (e.repeat) return;
        if (!flipped && !immersive && e.key.toLowerCase() === 'g') surface.cycle();
        if (e.key.toLowerCase() === 'f') focus();
        if (e.key.toLowerCase() === 'z') zoom();
        if (multiple && !zoomed && e.key.toLowerCase() === 'p') play();
      }}>
      <div ref={shade} className="lightbox-shade" aria-hidden="true">
        <canvas width="5" height="6" />
        <canvas width="5" height="6" />
      </div>
      <div ref={area} onPointerDownCapture={() => setHint(false)} className="lightbox-stage" tabIndex={-1} {...handlers}>
        <div className="lightbox-track" ref={track}>
          <div className="lightbox-slide">
            <PhotoPrint key={index} photo={photo} number={index + 1} title={title} mount={mount}
              onEdit={onCaption ? () => show('caption') : undefined}
              flipped={flipped} source={thumbnail(photo)} preview={previewAt(index)} onLight={illuminate}
              onReady={ok => { setReady(ok ? index : null); if (!ok) { setHint(false); pause(); } }} />
          </div>
          {multiple && [-1, 1].map(delta => {
            const src = previewAt(wrap(index + delta));
            return <div key={delta} className="lightbox-slide" aria-hidden="true" style={{ '--side': delta } as CSSProperties}>
              {src && <img key={src} className="photo-neighbor" src={src} alt="" draggable={false} decoding="async"
                onLoad={e => {
                  const image = e.currentTarget;
                  image.style.setProperty('--ratio', String(image.naturalWidth / image.naturalHeight));
                }}
                onError={e => { e.currentTarget.hidden = true; }} />}
            </div>;
          })}
        </div>
      </div>

      <header className="lightbox-head">
        <button type="button" className="lightbox-close" aria-label="关闭照片" title="收起照片 (Esc)"
          onClick={() => close()}><ChevronDown /><span>收起</span></button>
        <div className="lightbox-identity">
          <i aria-hidden="true" /><p>{title || '手记'}</p>
        </div>
        {immersive ?
          <button type="button" aria-label={zoomed ? '恢复原比例' : '显示控件'} onClick={focus}>
            {zoomed ? <ZoomOut /> : <Minimize2 />}
          </button> :
          <button type="button" aria-label="更多操作" aria-haspopup="dialog" onClick={() => show('options')}><Ellipsis /></button>}
      </header>
      <Controls hint={hint && ready === index} onHintEnd={() => setHint(false)} surface={surface} photo={photo} index={index} total={photos.length} seconds={seconds} previewAt={previewAt}
        flipped={flipped} failed={ready === null} playing={playing} advancing={advancing} show={show} onStep={navigate}
        onZoom={zoom} onPlay={play} onFlip={flip} onFocus={focus} onPause={pause} />
      {sheet === 'studio' ? <StudioOverlay photos={photos} index={index} close={() => setSheet(null)} />
        : sheet && <ViewerSheet name={sheet} onStudio={() => show('studio')} photo={photo} index={index} total={photos.length} seconds={seconds}
        previewAt={previewAt} onDismiss={() => setSheet(null)} onSelect={n => { setSheet(null); navigate(n - index); }}
        onSpeed={setSeconds} onFocus={() => { rememberFrame(); setSheet(null); setFlipped(false); setFocused(true); }}
        onCaption={onCaption ? value => onCaption(photo, value) : undefined}
        onDelete={onDelete ? () => { setSheet(null); void onDelete(photo); } : undefined} />}
    </dialog>,
    document.body,
  );
}

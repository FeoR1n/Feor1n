import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Aperture, Check, ChevronDown, Download, Expand, Hand, Pause, Play, SkipBack, SkipForward, Trash2, ZoomIn, Grid2X2, Rotate3d } from 'lucide-react';
import type { usePaperFinish } from './usePrintLight';
import { frameNumber, printTitle, type Photo } from './PhotoPrint';

export type Sheet = 'options' | 'queue' | 'caption' | 'studio';
interface ControlsProps {
  surface: ReturnType<typeof usePaperFinish>;
  hint: boolean; onHintEnd: () => void;
  photo: Photo;
  index: number; total: number; seconds: number;
  playing: boolean; advancing: boolean; flipped: boolean; failed: boolean;
  show: (sheet: Sheet) => void;
  onPause: () => void;
  onPlay: () => void;
  onStep: (delta: number) => void;
  onZoom: () => void;
  onFocus: () => void;
  onFlip: () => void;
  previewAt: (n: number) => string | undefined;
}

function Scrubber({ index, total, onStep, onPause, previewAt }: ControlsProps) {
  const dragging = useRef(false);
  const [position, setPosition] = useState<number | null>(null);
  const selected = position ?? index;
  const thumb = position !== null ? previewAt(position) : undefined;
  const value = selected / (total - 1) * 100;
  const end = (n: number) => {
    dragging.current = false;
    setPosition(null);
    if (n !== index) onStep(n - index);
  };
  return (
    <div className="lightbox-count" style={{ '--fraction': value + '%' } as CSSProperties}>
      <span>{frameNumber(selected + 1)}</span>
      <div className="lightbox-slider">
        <div className="slider-groove"><i /></div>
        <input type="range" min="0" max={total - 1} step="1" value={selected}
          aria-label="跳到照片" aria-valuetext={'第 ' + (selected + 1) + ' 张，共 ' + total + ' 张'}
          onKeyDown={e => { if (e.key.startsWith('Arrow')) e.stopPropagation(); }}
          onPointerDown={e => {
            onPause();
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onChange={e => {
            const n = e.currentTarget.valueAsNumber;
            if (dragging.current) setPosition(n);
            else end(n);
          }}
          onPointerUp={e => end(e.currentTarget.valueAsNumber)}
          onPointerCancel={() => { dragging.current = false; setPosition(null); }}
          onBlur={() => { if (dragging.current) end(selected); }} />
        {position !== null && <div className="slider-preview">
          {thumb && <img src={thumb} alt="" />} {frameNumber(selected + 1)}
        </div>}
      </div>
      <span>{frameNumber(total)}</span>
    </div>
  );
}

export function Controls(props: ControlsProps) {
  const { surface, photo, index, total, seconds, playing, advancing, flipped, show, onPlay, onStep, onZoom, onFlip, onFocus } = props;
  const many = total > 1;
  const date = photo.takenOn || photo.uploadedAt;
  const playLabel = playing ? '暂停放映' : props.failed ? '从下一张放映' : '自动放映';
  return (
    <footer className="lightbox-foot">
      <div className="lightbox-now">
        <div className="lightbox-caption" aria-live="polite" aria-atomic="true">
          <div key={index}>
            <p>{printTitle(photo, index + 1)}</p>
            {props.hint && <span className="print-hint" aria-hidden="true" onAnimationEnd={props.onHintEnd}>
              <Hand /> 按住照片，拖动看反光
            </span>}
            {date && <time>{date.slice(0, 10).replaceAll('-', '.')}</time>}
            <span className="sr-only">第 {index + 1} 张，共 {total} 张</span>
          </div>
        </div>
        <div className="print-actions">
          {flipped && <button type="button" className="print-finish" aria-haspopup="dialog" onClick={() => show('studio')}>
            <Aperture />冲印
          </button>}
          {!flipped && <button type="button" className="print-finish" onClick={surface.cycle}
            aria-label={'切换相纸，当前' + surface.label} aria-keyshortcuts="g"
            title="切换相纸 (G) · 按住照片拖动查看反光">
            <i aria-hidden="true" />{surface.label}
          </button>}
          <button type="button" className="lightbox-flip" aria-pressed={flipped} title="查看照片背面的信息"
            onClick={onFlip}><Rotate3d /> {flipped ? '正面' : '翻面'}</button>
        </div>
      </div>
      {many && <Scrubber {...props} />}
      <div className="lightbox-transport">
        <button type="button" aria-label="放大照片" title="放大照片 (Z)" onClick={onZoom}><ZoomIn /></button>
        {many ? <>
          <button type="button" className="lightbox-skip" aria-label="上一张" title="上一张 (←)" onClick={() => onStep(-1)}><SkipBack /></button>
          <button type="button" className="lightbox-play" aria-label={playLabel}
            title={playLabel + ' (P)'} aria-keyshortcuts="p" onClick={onPlay}>
            {advancing && <svg key={index} className="lightbox-timer" viewBox="0 0 60 60" aria-hidden="true" style={{ animationDuration: seconds + 's' }}>
              <circle cx="30" cy="30" r="28" pathLength="1" />
            </svg>}
            {playing ? <Pause /> : <Play />}
          </button>
          <button type="button" className="lightbox-skip" aria-label="下一张" title="下一张 (→)" onClick={() => onStep(1)}><SkipForward /></button>
          <button type="button" aria-label="浏览底片" title="浏览底片" onClick={() => show('queue')}><Grid2X2 /></button>
        </> : <>
          <button type="button" aria-label="全屏看图" onClick={onFocus}><Expand /></button>
          <DownloadLink photo={photo} />
        </>}
      </div>
    </footer>
  );
}

function DownloadLink({ photo, label = false }: { photo: Photo; label?: boolean }) {
  const url = new URL(photo.url, location.href);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  const local = url.origin === location.origin;
  const text = local ? '下载原图' : '打开原图';
  return <a href={url.href} download={local ? '' : undefined} target="_blank" rel="noopener noreferrer"
    aria-label={text} title={text}><Download />{label && text}</a>;
}

export function ViewerSheet({ name, index, total, seconds, photo, previewAt, onDelete, onSpeed, onFocus, onSelect, onDismiss, onCaption, onStudio }: {
  name: Exclude<Sheet, 'studio'>; onStudio: () => void; index: number; total: number; seconds: number;
  photo: Photo; previewAt: (n: number) => string | undefined;
  onDelete?: () => void; onSpeed: (n: number) => void; onFocus: () => void;
  onSelect: (n: number) => void; onDismiss: () => void;
  onCaption?: (value: string) => Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const queue = name === 'queue';
  const [draft, setDraft] = useState(photo.caption ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const edit = name === 'caption';
  const title = queue ? '底片' : edit ? '写在背面' : '放映设置';
  function dismiss() {
    if (busy) return;
    if (!edit || draft === (photo.caption ?? '') || window.confirm('放弃尚未保存的题注？')) onDismiss();
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!onCaption || busy) return;
    setBusy(true);
    setError('');
    try {
      await onCaption(draft);
      onDismiss();
    } catch (err) {
      setError(err instanceof Error ? err.message : '暂时无法保存，请重试。');
      setBusy(false);
    }
  }
  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    node.querySelector('textarea')?.focus({ preventScroll: true });
    const active = node.querySelector<HTMLButtonElement>('[aria-current=true]');
    active?.scrollIntoView({ block: 'center', behavior: 'instant' });
    return () => node.close();
  }, []);
  return (
    <dialog ref={dialog} className="viewer-sheet" aria-label={title}
      onKeyDown={e => e.stopPropagation()}
      onCancel={e => { e.preventDefault(); e.stopPropagation(); dismiss(); }}
      onClick={e => { if (e.target === e.currentTarget) dismiss(); }}>
      <div className="viewer-sheet-body">
        <header><h2>{title}{queue && <small>{index + 1} / {total}</small>}</h2>
          <button type="button" aria-label="收起面板" disabled={busy} onClick={dismiss}><ChevronDown /></button>
        </header>
        {edit ? <form className="caption-editor" onSubmit={save}>
          <textarea aria-label="照片题注" maxLength={120} value={draft} onChange={e => setDraft(e.target.value)}
            placeholder="这张照片以外，你还记得什么？" disabled={busy} rows={4} />
          <div><span>题注随照片一起展示</span><span>{draft.length} / 120</span></div>
          {error && <p role="alert">{error}</p>}
          <button type="submit" disabled={busy || draft === (photo.caption ?? '')}>{busy ? '正在保存…' : '保存题注'}</button>
        </form> : queue ? <nav className="lightbox-reel" aria-label="底片预览">
          {Array.from({ length: total }, (_, n) => {
            const thumb = previewAt(n);
            return (
              <button key={n} type="button" aria-current={n === index} aria-label={'第 ' + (n + 1) + ' 张'}
                onClick={() => onSelect(n)}>
                {thumb && <img alt="" loading="lazy" decoding="async" src={thumb} />}
                <small>{frameNumber(n + 1)}</small>
              </button>
            );
          })}
        </nav> : <div className="viewer-options">
          {total > 1 && <div className="viewer-pace">
            <span>每张停留</span>
            {[3, 5, 8].map(n => <button type="button" key={n} aria-pressed={seconds === n} onClick={() => onSpeed(n)}>
              {seconds === n && <Check />} {n} 秒
            </button>)}
          </div>}
          <p className="print-tip">点相纸名称切换光面、珠光或哑光。光面和珠光可以按住照片，缓缓拖动看反光。</p>
          <button type="button" className="make-print" aria-haspopup="dialog" onClick={onStudio}><Aperture />冲印室</button>
          <button type="button" onClick={onFocus}><Expand />全屏看图</button>
          <DownloadLink photo={photo} label />
          {onDelete && <button type="button" className="lightbox-delete" onClick={onDelete}><Trash2 />删除这张照片</button>}
        </div>}
      </div>
    </dialog>
  );
}

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Trash2, X } from 'lucide-react';

interface Photo {
  url: string;
  caption?: string | null;
  uploadedAt?: string;
}

interface LightboxProps<T extends Photo> {
  photos: T[];
  index: number;
  onIndex: (index: number) => void;
  onClose: () => void;
  onDelete?: (photo: T) => Promise<void>;
}

export default function AlbumLightbox<T extends Photo>({ photos, index, onIndex, onClose, onDelete }: LightboxProps<T>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<React.Touch | null>(null);
  const [failed, setFailed] = useState(false);
  const photo = photos[index];
  const go = (delta: number) => {
    if (photos.length < 2) return;
    setFailed(false);
    onIndex((index + delta + photos.length) % photos.length);
  };

  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    // 只接管未缩放时的水平翻页，避免惯性滚动吞掉紧接着的关闭操作。
    const onMove = (event: TouchEvent) => {
      const start = touch.current;
      if (!start || event.touches.length !== 1 || (window.visualViewport?.scale ?? 1) > 1) return;
      const dx = Math.abs(event.touches[0].clientX - start.clientX);
      const dy = Math.abs(event.touches[0].clientY - start.clientY);
      if (dx > 8 && dx > dy * 1.4 && event.cancelable) event.preventDefault();
    };
    node.addEventListener('touchmove', onMove, { passive: false });
    return () => {
      node.removeEventListener('touchmove', onMove);
      node.close();
    };
  }, []);

  return (
    <dialog className="lightbox" ref={dialog} aria-label="照片查看器" onCancel={onClose}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      onKeyDown={e => {
        if (e.key === 'ArrowLeft') go(-1);
        if (e.key === 'ArrowRight') go(1);
      }}
      onTouchStart={e => { touch.current = e.touches.length === 1 ? e.touches[0] : null; }}
      onTouchCancel={() => { touch.current = null; }}
      onTouchEnd={e => {
        const start = touch.current;
        touch.current = null;
        if (!start || (window.visualViewport?.scale ?? 1) > 1) return;
        const dx = e.changedTouches[0].clientX - start.clientX;
        const dy = e.changedTouches[0].clientY - start.clientY;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx > 0 ? -1 : 1);
      }}>
      <button type="button" className="lightbox-close" aria-label="关闭" onClick={onClose}><X /></button>
      {onDelete && <button type="button" className="lightbox-delete" aria-label="删除这张照片" onClick={() => void onDelete(photo)}><Trash2 /></button>}
      {photos.length > 1 && <>
        <button type="button" className="lightbox-prev" aria-label="上一张" onClick={() => go(-1)}><ChevronLeft /></button>
        <button type="button" className="lightbox-next" aria-label="下一张" onClick={() => go(1)}><ChevronRight /></button>
      </>}
      {failed ? <p role="alert">无法显示照片</p>
        : <img key={photo.url} src={photo.url} alt={photo.caption ?? '照片'} onError={() => setFailed(true)} />}
      <div className="lightbox-count" aria-live="polite">{index + 1} / {photos.length}</div>
      <div className="lightbox-caption">
        {photo.caption}
        {photo.uploadedAt && <span>上传于 {photo.uploadedAt}</span>}
      </div>
    </dialog>
  );
}

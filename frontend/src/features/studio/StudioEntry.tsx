import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Aperture } from 'lucide-react';
import type { Negative } from './paper';

export type StudioSource = { photos?: Negative[]; index?: number; albumId?: number };
type Props = StudioSource & { close: () => void };
const Studio = lazy(() => import('./Studio').catch(() => ({
  default: ({ close }: Props) => <button type="button" className="studio-status" onClick={close}>
    无法载入冲印室，请刷新后再试
  </button>,
})));

export function StudioOverlay({ close, ...source }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const back = useRef<() => void>();
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return createPortal(
    <dialog ref={ref} className="studio" aria-label="冲印室"
      onKeyDown={e => {
        e.stopPropagation();
        // A browser can issue a non-cancellable dialog close after repeated
        // escapes. The print preview is a step inside the editor.
        if (e.key === 'Escape' && back.current) {
          e.preventDefault();
          if (!e.repeat) back.current();
        }
      }}
      onCancel={e => {
        e.stopPropagation();
        if (!e.cancelable) return close();
        e.preventDefault();
        (back.current ?? close)();
      }}
      onClick={e => { if (e.target === e.currentTarget) close(); }}>
      <Suspense fallback={<button type="button" className="studio-status" onClick={close}>正在打开冲印室，轻点取消</button>}>
        <Studio {...source} close={close} back={back} />
      </Suspense>
    </dialog>, document.body,
  );
}

export function StudioButton({ className, ...source }: StudioSource & { className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}
        className={'studio-open ' + (className ?? '')}><Aperture aria-hidden="true" />冲印室</button>
      {open && <StudioOverlay {...source} close={() => setOpen(false)} />}
    </>
  );
}

import { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import './paperWait.css';

// A reply, preview or ticket can open inside another native dialog.
// Keep cancellation above that dialog, including while a chunk is in flight.
export function PaperWait({ label, failed, close }: { label: string; failed?: boolean; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const node = ref.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return createPortal(
    <dialog ref={ref} className="paper-wait" aria-label={label} data-failed={failed || undefined}
      onPointerDown={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}
      onCancel={e => { e.stopPropagation(); e.preventDefault(); close(); }}
      onClick={e => { e.stopPropagation(); close(); }}>
      <button type="button">
        <span>{label}<small>{failed ? '收起后刷新重试' : '轻点取消'}</small></span>
        <X aria-hidden="true" />
      </button>
    </dialog>, document.body,
  );
}

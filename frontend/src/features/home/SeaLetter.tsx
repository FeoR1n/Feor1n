import { lazy, Suspense, useRef, useState } from 'react';
import { Mail } from 'lucide-react';
import { api } from '../../lib/api';

const LetterPage = lazy(() => import('./LetterPage').catch(() => ({
  default: ({ close }: { close: () => void }) => <button type="button" onClick={close} className="post-wait">
    信件暂时无法拆开，请刷新后重试
  </button>,
})));

export type Delivery = 'idle' | 'sending' | 'sent' | 'limited' | 'uncertain';

export function SeaLetter({ today, day, message, partner }: {
  today: string; day: number; message?: string; partner?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [custom, setCustom] = useState<string>();
  const [status, setStatus] = useState<Delivery>('idle');
  const close = () => dialog.current?.close();
  const send = async () => {
    if (status !== 'idle') return;
    setStatus('sending');
    try {
      const result = await api.sendHeartbeat();
      setStatus(result.accepted > 0 ? 'sent' : result.limited ? 'limited' : 'uncertain');
    } catch {
      // The server may already have recorded this tap. Never replay a POST.
      setStatus('uncertain');
    }
  };

  return (
    <>
      <button className="post-open" type="button" aria-haspopup="dialog" onClick={() => {
        setCustom(message || '');
        if (status !== 'sending') setStatus('idle');
        dialog.current?.showModal();
      }}><Mail aria-hidden="true" />来信</button>
      <dialog ref={dialog} className="post-dialog" aria-label="寄自海边" onClose={() => {
        if (!dialog.current?.open) setCustom(undefined);
      }} onClick={event => { if (event.target === event.currentTarget) close(); }}>
        {custom !== undefined && <Suspense fallback={<button type="button" className="post-wait" onClick={close}>
          正在拆信，轻点取消
        </button>}>
          <LetterPage custom={custom} day={day} today={today} partner={partner} status={status} send={send} close={close} />
        </Suspense>}
      </dialog>
    </>
  );
}

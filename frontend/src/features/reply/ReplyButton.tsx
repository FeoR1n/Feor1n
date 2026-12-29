import { lazy, Suspense, useState } from 'react';
import { Feather } from 'lucide-react';
import type { Draft } from './stationery';

const Reply = lazy(() => import('./Reply').catch(() => ({
  default: ({ close }: { close: () => void }) => <button className="reply-wait" onClick={close} type="button">
    信纸暂时没能展开，轻点收起后刷新重试
  </button>,
})));

export function ReplyButton({ date, label = '写回信', paper = 0 }: {
  date: string; label?: string; paper?: number;
}) {
  const [open, setOpen] = useState(false);
  // The draft lives only in this button's memory. No storage or background sends.
  const [draft, setDraft] = useState<Draft>({ paper, to: '', from: '', words: '' });
  return <>
    <button className="reply-open" type="button" aria-haspopup="dialog" aria-expanded={open}
      onClick={() => setOpen(true)}><Feather aria-hidden="true" />{label}</button>
    {open && <Suspense fallback={<button className="reply-wait" type="button" onClick={() => setOpen(false)}>
      正在取信纸，轻点取消
    </button>}>
      <Reply date={date.slice(0, 10)} draft={draft} setDraft={setDraft} close={() => setOpen(false)} />
    </Suspense>}
  </>;
}

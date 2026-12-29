import { lazy, Suspense, useState } from 'react';
import { PaperWait } from '../../components/PaperWait';
import { Feather } from 'lucide-react';
import type { Draft } from './stationery';

const Reply = lazy(() => import('./Reply').catch(() => ({
  default: ({ close }: { close: () => void }) => <PaperWait label="信纸暂未载入" close={close} failed />,
})));

export function ReplyButton({ date, label = '写回信', paper = 0, photo }: {
  date: string; label?: string; paper?: number; photo?: HTMLImageElement;
}) {
  const [open, setOpen] = useState(false);
  // The draft lives only in this button's memory. No storage or background sends.
  const [draft, setDraft] = useState<Draft>({ paper: photo ? 'photo' : paper, to: '', from: '', words: '' });
  return <>
    <button className="reply-open" type="button" aria-haspopup="dialog" aria-expanded={open}
      onPointerDown={e => e.stopPropagation()} onClick={e => { e.stopPropagation(); setOpen(true); }}><Feather aria-hidden="true" />{label}</button>
    {open && <Suspense fallback={<PaperWait label="正在取信纸…" close={() => setOpen(false)} />}>
      <Reply date={date.slice(0, 10)} photo={photo} draft={draft} setDraft={setDraft} close={() => setOpen(false)} />
    </Suspense>}
  </>;
}

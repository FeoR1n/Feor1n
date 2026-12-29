import { createContext, lazy, Suspense, useContext, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight } from 'lucide-react';
import { formatDate } from '../../lib/time';

const InDay = createContext(false);
const DaySheet = lazy(() => import('./DaySheet').catch(() => ({
  default: ({ close }: { close: () => void }) => <button className="day-wait" type="button" onClick={close}>
    这页暂时打不开，轻点收起后刷新重试
  </button>,
})));

function SheetOverlay({ date, close }: { date: string; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return createPortal(
    <dialog className="day-dialog" ref={dialog} aria-label="这一天"
      onKeyDown={e => e.stopPropagation()}
      onPointerDown={e => e.stopPropagation()}
      onCancel={e => {
        e.stopPropagation();
        if (e.target === e.currentTarget) { e.preventDefault(); close(); }
      }}
      onClick={e => { e.stopPropagation(); if (e.target === e.currentTarget) close(); }}>
      <Suspense fallback={<button type="button" className="day-wait" onClick={close}>正在翻页，轻点取消</button>}>
        <InDay.Provider value><DaySheet date={date} close={close} /></InDay.Provider>
      </Suspense>
    </dialog>, document.body,
  );
}

export function DayButton({ date, children, className = 'day-link', label }: {
  date: string; children?: ReactNode; className?: string; label?: string;
}) {
  const [open, setOpen] = useState(false);
  // A photo opened from a day already has that page right underneath it.
  const inDay = useContext(InDay);
  if (inDay) return <span>{children}</span>;
  return <>
    <button type="button" className={className} aria-haspopup="dialog"
      aria-label={(label ?? '翻到这一天') + '，' + formatDate(date)} onPointerDown={e => e.stopPropagation()}
      onClick={e => { e.stopPropagation(); setOpen(true); }}>
      {children ?? <>{formatDate(date)} <ArrowUpRight /></>}
    </button>
    {open && <SheetOverlay date={date.slice(0, 10)} close={() => setOpen(false)} />}
  </>;
}

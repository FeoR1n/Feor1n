import { lazy, Suspense, useState } from 'react';
import { createPortal } from 'react-dom';
import { Aperture } from 'lucide-react';
import { useBootstrap } from '../context/BootstrapContext';

const Keepsake = lazy(() => import('../features/home/Keepsake').catch(() => ({
  default: ({ onClose }: { onClose: () => void }) =>
    <button className="ticket-status" type="button" onClick={onClose}>票根加载失败，请刷新网页</button>,
})));

export function TicketButton({ date, today, label = '印这一天', className = 'ticket-button', edition = 0 }: {
  date: string; today?: string; label?: string; className?: string; edition?: number;
}) {
  const { data } = useBootstrap();
  const [open, setOpen] = useState(false);
  if (!data) return null;
  return (
    <>
      <button type="button" className={className} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <Aperture aria-hidden="true" />{label}
      </button>
      {open && createPortal(
        <Suspense fallback={<span className="ticket-status" role="status">正在准备票根…</span>}>
          <Keepsake key={date} site={data.site} date={date.slice(0, 10)} today={today ?? data.today}
            startEdition={edition} onClose={() => setOpen(false)} />
        </Suspense>, document.body)}
    </>
  );
}

import { lazy, Suspense, useState } from 'react';
import { createPortal } from 'react-dom';
import { PaperWait } from './PaperWait';
import { Aperture } from 'lucide-react';
import { useBootstrap } from '../context/BootstrapContext';

const Keepsake = lazy(() => import('../features/home/Keepsake').catch(() => ({
  default: ({ onClose }: { onClose: () => void }) =>
    <PaperWait label="票根暂未载入" close={onClose} failed />,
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
        <Suspense fallback={<PaperWait label="正在准备票根…" close={() => setOpen(false)} />}>
          <Keepsake key={date} site={data.site} date={date.slice(0, 10)} today={today ?? data.today}
            startEdition={edition} onClose={() => setOpen(false)} />
        </Suspense>, document.body)}
    </>
  );
}

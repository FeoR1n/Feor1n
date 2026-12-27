import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import type { SiteInfo } from '../../lib/types';
import { editions, renderKeepsake } from './renderKeepsake';
import './keepsake.css';

export default function Keepsake({ site, today, day, onClose }: {
  site: SiteInfo; today: string; day: number; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [edition, setEdition] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [print, setPrint] = useState('');
  const [failed, setFailed] = useState(false);

  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);

  useEffect(() => {
    let cancelled = false;
    let url: string | undefined;
    setFailed(false);
    setPrint('');
    void renderKeepsake(edition, site, today, day).then(blob => {
      if (!cancelled) {
        url = URL.createObjectURL(blob);
        setPrint(url);
      }
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [edition, site, today, day, attempt]);

  return (
    <dialog className="keepsake" ref={dialog} aria-labelledby="keepsake-heading"
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="keepsake-box">
        <header>
          <h2 id="keepsake-heading">今日票根</h2>
          <button type="button" onClick={onClose} aria-label="收起票根"><X /></button>
        </header>
        <div className="keepsake-slot" aria-live="polite">
          {failed ? <button type="button" onClick={() => setAttempt(n => n + 1)}>暂时无法印制，点此重试</button>
            : print ? <img width="1080" height="1650" key={print} alt={editions[edition].name + ' · ' + site.boyName +
              ' 与 ' + site.girlName + ' · ' + today + (day ? ' · 在一起第 ' + day + ' 天' : '')} src={print} />
            : <span>正在印制…</span>}
        </div>
        <div className="keepsake-options" role="group" aria-label="选择票面">
          {editions.map((item, i) => (
            <button key={i} type="button" onClick={() => setEdition(i)} aria-pressed={edition === i}>{item.name}</button>
          ))}
        </div>
        <a className="keepsake-save" aria-disabled={!print} href={print || undefined}
          download={'我们的票根-' + today + '-' + editions[edition].name + '.jpg'}>
          <Download /> 保存票根
        </a>
        <p>也可以长按票面保存到手机</p>
      </div>
    </dialog>
  );
}

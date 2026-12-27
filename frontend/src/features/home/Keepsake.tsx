import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import type { SiteInfo } from '../../lib/types';
import { editions, renderKeepsake } from './renderKeepsake';
import './keepsake.css';

type Print = { url: string; edition: number; behind?: string };

async function prepare(edition: number, site: SiteInfo, today: string, day: number) {
  const blob = await renderKeepsake(edition, site, today, day);
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return url;
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

export default function Keepsake({ site, today, day, onClose }: {
  site: SiteInfo; today: string; day: number; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [edition, setEdition] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [print, setPrint] = useState<Print | null>(null);
  const [failed, setFailed] = useState(false);
  // At most three prints, only for this open dialog. Fast taps can share
  // in-flight work without redrawing a 1080 × 1650 canvas each time.
  const prints = useMemo(() => new Map<number, Promise<string>>(), [site, today, day]);

  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);

  useEffect(() => {
    setPrint(null);
    return () => {
      for (const job of prints.values()) {
        void job.then(url => URL.revokeObjectURL(url), () => {});
      }
      prints.clear();
    };
  }, [prints]);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    let job = prints.get(edition);
    if (!job) {
      job = prepare(edition, site, today, day);
      prints.set(edition, job);
    }
    void job.then(url => {
      if (!cancelled) {
        setPrint(last => last?.url === url ? last : { edition, url, behind: last?.url });
      }
    }, () => {
      if (prints.get(edition) === job) prints.delete(edition);
      if (!cancelled) setFailed(true);
    });
    return () => { cancelled = true; };
  }, [edition, site, today, day, attempt, prints]);

  const ready = !failed && print?.edition === edition;
  return (
    <dialog className="keepsake" ref={dialog} aria-labelledby="keepsake-heading"
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="keepsake-box">
        <header>
          <h2 id="keepsake-heading">今日票根</h2>
          <button type="button" onClick={onClose} aria-label="收起票根"><X /></button>
        </header>
        <div className="keepsake-slot" aria-live="polite" aria-busy={!ready && !failed}
          style={print?.behind ? { backgroundImage: 'url(' + print.behind + ')' } : undefined}>
          {print && <img width="1080" height="1650" key={print.url} alt={editions[print.edition].name + ' · ' + site.boyName +
            ' 与 ' + site.girlName + ' · ' + today + (day ? ' · 在一起第 ' + day + ' 天' : '')} src={print.url} />}
          {failed ? <button type="button" onClick={() => setAttempt(n => n + 1)}>暂时无法印制，点此重试</button>
            : !ready && <span>正在印制…</span>}
        </div>
        <div className="keepsake-options" role="group" aria-label="选择票面">
          {editions.map((item, i) => (
            <button key={i} type="button" onClick={() => setEdition(i)} aria-pressed={edition === i}>{item.name}</button>
          ))}
        </div>
        <a className="keepsake-save" aria-disabled={!ready} href={ready ? print.url : undefined}
          download={'我们的票根-' + today + '-' + editions[edition].name + '.jpg'}>
          <Download /> 保存票根
        </a>
        <p>也可以长按票面保存到手机</p>
      </div>
    </dialog>
  );
}

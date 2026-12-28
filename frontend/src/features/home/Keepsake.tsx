import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useHref, useNavigate, useParams } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, Download, ScanLine, X } from 'lucide-react';
import { makePrint, usePrintShare, type PrintImage } from '../../components/usePrintShare';
import { useBootstrap } from '../../context/BootstrapContext';
import { dayNumber, formatDate } from '../../lib/time';
import type { SiteInfo } from '../../lib/types';
import NotFoundPage from '../../pages/NotFoundPage';
import { editions, renderKeepsake } from './renderKeepsake';
import { isCalendarDate, TicketDate } from './TicketDate';
import './keepsake.css';

type Print = PrintImage & { qr: { src: string; size: number }; date: string; edition: number; behind?: string };

async function prepare(edition: number, site: SiteInfo, date: string, day: number, link: string) {
  const { blob, qr } = await renderKeepsake(edition, site, date, day, link);
  const photo = makePrint(blob, '我们的票根-' + date + '-' + editions[edition].name + '.jpg');
  try {
    const image = new Image();
    image.src = photo.url;
    await image.decode();
    return { ...photo, qr, edition, date };
  } catch (error) {
    URL.revokeObjectURL(photo.url);
    throw error;
  }
}

// The usual site gate handles this route before bootstrap. Recreate the print
// with the ticket date, even if the visitor scans it months later.
export function TicketPage() {
  const { date = '', code } = useParams();
  const { data } = useBootstrap();
  const navigate = useNavigate();
  const edition = editions.findIndex(item => item.code === code);
  const iso = date.replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3');
  if (!/^\d{8}$/.test(date) || !isCalendarDate(iso) || edition < 0) return <NotFoundPage />;
  if (!data) return null;
  return <Keepsake key={date + code} site={data.site} date={iso} today={data.today}
    startEdition={edition} onClose={() => navigate('/', { replace: true })}
    onVisit={chapter => navigate('/', { replace: true, state: { chapter } })} />;
}

function TicketCode({ qr, name, date, zoom, onToggle }: {
  qr: Print['qr']; name: string; date: string; zoom: boolean; onToggle: () => void;
}) {
  // Align the modules on device pixels, including the small code shown over
  // the downsampled preview. The downloaded JPEG contains its own full code.
  const style = {
    '--grid-step': qr.size / (window.devicePixelRatio || 1) + 'px',
    '--qr-image': 'url(' + qr.src + ')',
  } as CSSProperties;
  return (
    <button className="keepsake-qr" type="button" aria-expanded={zoom} style={style}
      aria-label={zoom ? '返回票面' : '放大二维码'} onClick={onToggle}>
      {zoom && <>
        <strong>{name}</strong>
        <time dateTime={date}>{formatDate(date)}</time>
        <img src={qr.src} alt="扫码回到这一天" />
        <span>扫码回到这一天</span>
      </>}
    </button>
  );
}

export default function Keepsake({ site, date: initial, today, startEdition = 0, onClose, onVisit }: {
  site: SiteInfo; date: string; today: string; startEdition?: number;
  onClose: () => void; onVisit?: (chapter: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [date, setDate] = useState(initial);
  const [editing, setEditing] = useState(false);
  const day = dayNumber(site.loveStartedAt, date);
  const [edition, setEdition] = useState(startEdition);
  const [zoom, setZoom] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [print, setPrint] = useState<Print | null>(null);
  const [failed, setFailed] = useState(false);
  const item = editions[edition];
  const path = useHref('/t/' + date.replaceAll('-', '') + '/' + item.code);
  const link = new URL(path, window.location.origin).href;
  // At most one print per edition, only for this dialog. Fast taps can share
  // in-flight work without redrawing a 1080 × 1650 canvas each time.
  const prints = useMemo(() => new Map<number, Promise<Print>>(), [site, date, day]);

  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);

  useLayoutEffect(() => {
    dialog.current?.querySelector('h2')?.focus({ preventScroll: true });
    dialog.current?.scrollTo({ top: 0, behavior: 'instant' });
  }, [editing]);

  useEffect(() => {
    setPrint(null);
    return () => {
      for (const job of prints.values()) {
        void job.then(value => URL.revokeObjectURL(value.url), () => {});
      }
      prints.clear();
    };
  }, [prints]);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    let job = prints.get(edition);
    if (!job) {
      job = prepare(edition, site, date, day, link);
      prints.set(edition, job);
    }
    void job.then(value => {
      if (!cancelled) {
        setPrint(last => last?.url === value.url ? last : { ...value, behind: last?.url });
      }
    }, () => {
      if (prints.get(edition) === job) prints.delete(edition);
      if (!cancelled) setFailed(true);
    });
    return () => { cancelled = true; };
  }, [edition, site, date, day, link, attempt, prints]);

  const ready = !failed && print?.edition === edition && print.date === date;
  const share = usePrintShare('票根原图', ready ? print : undefined);
  const back = () => {
    if (editing) setEditing(false);
    else if (zoom) setZoom(false);
    else onClose();
  };
  return (
    <dialog className="keepsake" ref={dialog} aria-labelledby="keepsake-heading" data-revisit={onVisit && item.code}
      onKeyDown={event => {
        if (event.key === 'Escape' && (editing || zoom)) {
          event.preventDefault();
          if (!event.repeat) back();
        }
      }}
      onCancel={event => {
        if (!event.cancelable) return onClose();
        event.preventDefault();
        back();
      }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      {editing ? <TicketDate site={site} today={today} date={date} done={next => {
        if (next && next !== date) { setDate(next); setPrint(null); }
        setEditing(false);
      }} /> : <div className="keepsake-box">
        <header>
          <h2 id="keepsake-heading" tabIndex={-1}>{onVisit ? formatDate(date) + ' · 票根'
            : date === today ? '今日票根' : formatDate(date)}</h2>
          {!onVisit && <button type="button" className="ticket-switch" onClick={() => {
            setZoom(false); setEditing(true);
          }}><CalendarDays />换一天</button>}
          <button className="ticket-close" type="button" onClick={onClose} aria-label="收起票根"><X /></button>
        </header>
        <div className="keepsake-slot" aria-live="polite" aria-busy={!ready && !failed}
          style={print?.behind ? { backgroundImage: 'url(' + print.behind + ')' } : undefined}>
          {print && <div className="keepsake-paper" key={print.url}>
            <img width="1080" height="1650" alt={editions[print.edition].name + ' · ' + site.boyName +
              ' 与 ' + site.girlName + ' · ' + date + (day ? ' · 在一起第 ' + day + ' 天' : '')} src={print.url} />
            {ready && <TicketCode qr={print.qr} name={item.name} date={date} zoom={zoom} onToggle={() => setZoom(v => !v)} />}
          </div>}
          {failed ? <button type="button" onClick={() => setAttempt(n => n + 1)}>暂时无法印制，点此重试</button>
            : !ready && <span>正在印制…</span>}
        </div>
        <div className="keepsake-options" role="group" aria-label="选择票面">
          {editions.map((option, i) => (
            <button key={option.code} type="button" onClick={() => { setZoom(false); setEdition(i); }}
              aria-pressed={edition === i}>{option.name}</button>
          ))}
        </div>
        <div className="keepsake-actions">
          {onVisit ? <button type="button" onClick={() => onVisit(item.chapter)}>{item.visit} <ArrowUpRight /></button>
            : <button type="button" className="ticket-scan" disabled={!ready} aria-pressed={zoom}
                onClick={() => setZoom(shown => !shown)}><ScanLine />{zoom ? '票面' : '扫码'}</button>}
          <a className="keepsake-save" aria-disabled={!ready} href={ready ? print.url : undefined}
            download={ready ? print.name : undefined}>
            <Download /> 保存票根
          </a>
          {share.button}
        </div>
        <p role="status">{share.hint ?? (zoom ? '给另一部手机扫 · 轻点返回票面'
          : onVisit ? '点二维码放大 · 长按票面保存' : '保存后，可在「扫一扫」里选原图')}</p>
      </div>}
    </dialog>
  );
}

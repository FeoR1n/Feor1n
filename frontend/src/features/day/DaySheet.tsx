import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Expand, RefreshCw, X } from 'lucide-react';
import { JournalCover } from '../../components/JournalCover';
import type { Photo } from '../../components/viewer/PhotoPrint';
import { TicketButton } from '../../components/TicketButton';
import { useBootstrap } from '../../context/BootstrapContext';
import { api } from '../../lib/api';
import { ReplyButton } from '../reply/ReplyButton';
import { dayNumber, formatDate } from '../../lib/time';
import type { AlbumFrame, DayData } from '../../lib/types';
import skiff from '../../assets/tides/skiff.svg';
import './daySheet.css';

const AlbumLightbox = lazy(() => import('../../components/AlbumLightbox'));
const months = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];
const first = '0002-01-01';
const last = '9998-12-31';
const step = (date: string, amount: number) =>
  new Date(Date.parse(date) + amount * 86400000).toISOString().slice(0, 10);

function DayPhotos({ frames }: { frames: AlbumFrame[] }) {
  const [index, show] = useState<number>();
  const photos = useRef(new Map<Photo, HTMLImageElement>());
  return (
    <section className="day-photos">
      <h3>这天入册</h3>
      <div className="day-strips">
        {frames.map(({ photo, albumTitle }, i) =>
          <button type="button" key={photo.id} onClick={() => show(i)} aria-haspopup="dialog"
            aria-label={'查看照片，' + (photo.caption || albumTitle) + '，第 ' + (i + 1) + ' 张'}>
            <span><img src={photo.thumb || photo.url} ref={node => {
              if (node) photos.current.set(photo, node);
              else photos.current.delete(photo);
            }} alt="" loading="lazy" decoding="async" onError={e => { e.currentTarget.hidden = true; }} />
              <Expand aria-hidden="true" /></span>
            <small>{photo.caption || albumTitle}</small>
          </button>
        )}
      </div>
      <div className="day-albums">
        {Array.from(new Map(frames.map(f => [f.albumId, f.albumTitle])), ([id, title]) =>
          <Link to={'/gallery/' + id} key={id}><span>{title}</span><ArrowUpRight /></Link>)}
      </div>
      {index !== undefined && <Suspense fallback={<span role="status">正在取照片…</span>}>
        <AlbumLightbox photos={frames.map(f => f.photo)} title={frames[index].albumTitle}
          thumbnail={photo => photos.current.get(photo)} index={index} onIndex={show} onClose={() => show(undefined)} />
      </Suspense>}
    </section>
  );
}

function append(a: DayData | null, b: DayData) {
  if (!a) return b;
  // Overlapping pages are possible when an owner adds photos while reading.
  return {
    ...b,
    notes: [...new Map([...a.notes, ...b.notes].map(n => [n.id, n])).values()],
    photos: [...new Map([...a.photos, ...b.photos].map(f => [f.photo.id, f])).values()],
    anniversaries: [...new Map([...a.anniversaries, ...b.anniversaries].map(d => [d.id, d])).values()],
  };
}

function Entries({ date }: { date: string }) {
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [entry, setEntry] = useState<DayData | null>(null);
  const [state, setState] = useState<'loading' | 'failed' | 'ready'>('loading');

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    void api.day(date, page, signal).then(data => {
      if (signal.aborted) return;
      if (data.date !== date) throw new Error('Unexpected date');
      setEntry(prev => append(prev, data));
      setState('ready');
    }).catch(() => { if (!signal.aborted) setState('failed'); });
    return () => controller.abort();
  }, [date, page, attempt]);

  const empty = entry && !entry.photos.length && !entry.notes.length && !entry.anniversaries.length;
  return (
    <div className="day-entries">
      {empty && <div className="day-blank">
        <div aria-hidden="true"><img src={skiff} width="220" height="112" alt="" /></div>
        <p>这一天还留着一页空白。</p>
      </div>}
      {!!entry?.anniversaries.length && <section>
        <h3>纪念日</h3>
        {entry.anniversaries.map(d =>
          <Link className="day-line" to={'/anniversaries/' + d.id} key={d.id}>
            <span>{d.title}</span>
            <small>{d.lunar ? '农历 · ' : ''}{d.originalDate === date ? '当日' : '始于 ' + d.originalDate.slice(0, 4)}</small>
            <ArrowUpRight />
          </Link>)}
      </section>}
      {!!entry?.notes.length && <section>
        <h3>那天的手记</h3>
        {entry.notes.map(n =>
          <Link className="day-line" to={'/moments/' + n.slug} key={n.id}>
            <JournalCover id={n.id} src={n.coverThumb} /><span>{n.title}</span><ArrowUpRight />
          </Link>)}
      </section>}
      {!!entry?.photos.length && <DayPhotos frames={entry.photos} />}
      <div className="day-more" aria-live="polite">
        {state === 'loading' ? <span>正在翻页…</span>
          : state === 'failed' ? <button type="button" onClick={() => { setState('loading'); setAttempt(v => v + 1); }}>
            <RefreshCw />这一页没取到，重试
          </button> : entry?.hasMore && <button type="button" onClick={() => { setState('loading'); setPage(n => n + 1); }}>
            继续读这一天 <ChevronRight />
          </button>}
      </div>
    </div>
  );
}

export default function DaySheet({ date, close }: { date: string; close: () => void }) {
  const { data } = useBootstrap();
  const [selected, choose] = useState(date);
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const dialog = root.current?.closest('dialog');
    dialog?.scrollTo(0, 0);
  }, [selected]);
  if (!data) return null;
  const { site, today } = data;
  const love = dayNumber(site.loveStartedAt, selected);
  const met = dayNumber(site.metStartedAt, selected);
  const count = love > 0 ? '相恋第 ' + love + ' 天' : met > 0 ? '相识第 ' + met + ' 天' : '';
  const month = Number(selected.slice(5, 7));
  return (
    <article className="day-leaf" ref={root} onClick={e => {
      const link = (e.target as Element).closest('a[href]');
      if (link && e.currentTarget.contains(link) && !e.ctrlKey && !e.metaKey && !e.shiftKey) close();
    }}>
      <div className="day-head">
        <h2>这一天</h2>
        {selected !== today && <button type="button" onClick={() => choose(today)}>今天</button>}
        <button type="button" aria-label="收起这一天" onClick={close}><X /></button>
      </div>
      <header className="day-number">
        <button type="button" aria-label="前一天" disabled={selected <= first} onClick={() => choose(step(selected, -1))}><ChevronLeft /></button>
        <div>
          <time dateTime={selected} aria-hidden="true" key={selected}>
            {selected.slice(-2)}<em lang="en">{months[month - 1]}</em>
          </time>
          <label><CalendarDays />{formatDate(selected)}
            <input type="date" aria-label="换一个日期" min={first} max={last} value={selected}
              onChange={e => { if (e.target.value && e.target.validity.valid) choose(e.target.value); }} />
          </label>
        </div>
        <button type="button" aria-label="后一天" disabled={selected >= last} onClick={() => choose(step(selected, 1))}><ChevronRight /></button>
      </header>
      <p className="day-caption" aria-live="polite">
        <span className="sr-only">{formatDate(selected)}</span>
        {count || '星期' + '日一二三四五六'[new Date(selected).getUTCDay()]}
      </p>
      <Entries date={selected} key={selected} />
      <footer className="day-foot">
        <ReplyButton key={selected} date={selected} label="写封信" paper={1} />
        <TicketButton date={selected} label="印票根" />
      </footer>
    </article>
  );
}

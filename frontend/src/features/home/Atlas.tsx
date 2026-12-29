import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, Play, X } from 'lucide-react';
import { chapters, sectionFor } from './chapterNav';
import './atlas.css';

function here() {
  const mid = document.documentElement.clientHeight * .5;
  // Unnumbered transitions belong to the chapter that leads into them.
  return [...chapters].reverse().find(([id]) =>
    (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= mid)?.[0] ?? 'cover';
}

export default function Atlas({ close }: { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { pathname } = useLocation();
  const [current] = useState(() => sectionFor(pathname) ?? here());

  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    el.querySelector('h2')?.focus({ preventScroll: true });
    const link = el.querySelector<HTMLElement>('[aria-current]');
    if (link) el.scrollTop = Math.max(0, link.offsetTop + link.parentElement!.offsetTop - el.clientHeight * .5);
    return () => el.close();
  }, []);

  return (
    <dialog className="atlas" ref={dialog} aria-labelledby="atlas-title"
      onCancel={event => { event.preventDefault(); close(); }}
      onClick={event => { if (event.target === event.currentTarget) close(); }}>
      <div className="atlas-page">
        <div className="atlas-head">
          <h2 id="atlas-title" tabIndex={-1}>
            <em lang="en">Index</em>
            <span>章节目录</span>
          </h2>
          <button type="button" onClick={close} aria-label="收起目录"><X /></button>
        </div>
        <nav aria-label="首页章节">
          {chapters.map(([id, no, title, english], i) =>
            <Link key={id} to={'/?chapter=' + id} aria-current={current === id ? 'location' : undefined}
              onClick={event => { if (!event.metaKey && !event.ctrlKey && !event.shiftKey) close(); }}
              style={{ '--order': i, '--thumb': (i * 100 / 7) + '%' } as CSSProperties}>
              <small aria-hidden="true">{no}</small>
              <span aria-hidden="true" className="atlas-still" data-view={id} />
              <span className="atlas-name">{title}</span>
              <em lang="en">{english}</em>
              {current === id ? <i aria-label="当前章节" /> : <ArrowUpRight />}
            </Link>
          )}
        </nav>
        <div className="atlas-links">
          <Link to="/replay" onClick={close}><Play />照片漫游</Link>
          <Link to="/anniversaries?view=calendar" onClick={close}><CalendarDays />翻月历</Link>
        </div>
      </div>
    </dialog>
  );
}

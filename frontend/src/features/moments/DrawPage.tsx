import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Dices, RotateCw, X } from 'lucide-react';
import { JournalCover } from '../../components/JournalCover';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/time';
import type { MomentCard, MomentFilter } from '../../lib/types';
import { filtering } from './useArchive';
import './draw.css';

export default function DrawPage({ filter, close }: { filter: MomentFilter; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [request, deal] = useState<{ previousId?: number }>({});
  const [card, setCard] = useState<MomentCard>();
  const [total, setTotal] = useState(0);
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);

  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setBusy(true);
    setFailed(false);
    api.find(filter, signal, 1, request).then(data => {
      if (signal.aborted) return;
      setTotal(data.totalCount);
      setCard(data.items[0]);
    }).catch(() => { if (!signal.aborted) setFailed(true); })
      .finally(() => { if (!signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [request, filter]);

  const again = () => deal({ previousId: card?.id });
  const path = card && '/moments/' + card.slug;
  return (
    <dialog ref={dialog} className="page-draw" aria-label="随机翻页"
      onClick={e => { if (e.target === e.currentTarget) close(); }}
      onCancel={e => { e.preventDefault(); close(); }}>
      <div className="draw-bed">
        <header>
          <p><i />{filtering(filter) ? '从筛选结果里' : '从已发布的手记里'}，翻一页</p>
          <button type="button" onClick={close} aria-label="收起手记"><X /></button>
        </header>
        <div className="draw-deck" aria-live="polite" aria-busy={busy}>
          {card && path ? <Link key={card.id} className="draw-leaf" to={path} state={{ fromArchive: true }}>
            <div className="draw-art">
              <JournalCover load="eager" id={card.id} src={card.coverThumb || card.coverUrl} />
              <em lang="en" aria-hidden="true">Once</em>
            </div>
            <div className="draw-date">
              <time>{formatDate(card.momentDate)}</time><i /> <span>{card.location || card.mood || card.authorName}</span>
            </div>
            <h2>{card.title}</h2>
            <p>{card.excerpt}</p>
          </Link> : <div className="draw-leaf is-blank">
            <em lang="en">Once</em>
            <p>{busy ? '正在翻页…' : failed ? '风停了一下。' : filtering(filter) ? '换个条件，再翻一页。' : '还没有可翻阅的手记。'}</p>
          </div>}
        </div>
        <footer>
          {failed ? <button type="button" onClick={again}><RotateCw />重新加载</button>
            : total > 1 && <button type="button" disabled={busy} onClick={again}><Dices />{busy ? '正在翻…' : '再翻一页'}</button>}
          {path ? <Link to={path} state={{ fromArchive: true }}>读这一篇 <ArrowUpRight /></Link>
            : !failed && !busy && <button type="button" onClick={close}>回到点滴</button>}
        </footer>
      </div>
    </dialog>
  );
}

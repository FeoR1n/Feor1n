import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUpRight, LockKeyhole, PenLine } from 'lucide-react';
import type { MomentCard } from '../../lib/types';
import { formatDate } from '../../lib/time';
import { JournalCover } from '../../components/JournalCover';
import { ErrorState, LoadingLine } from '../../components/editorial';
import whale from '../../assets/tides/humpback.webp';
import smallWhale from '../../assets/tides/humpback-small.webp';
import companion from '../../assets/tides/companion.svg';
import ocean from '../../assets/tides/ocean.webp';
import skiff from '../../assets/tides/skiff.svg';
import './opening.css';

// One folded sheet, seen from the shore, at daybreak and on the way back.
export function PaperBoat() {
  return (
    <span className="paper-boat" aria-hidden="true">
      <img src={skiff} alt="" width="220" height="112" />
      <img src={skiff} alt="" width="220" height="112" />
      <i /><i /><i />
    </span>
  );
}

export function Launch() {
  return (
    <div className="launch" data-scene aria-hidden="true">
      <svg viewBox="0 0 600 100" fill="none">
        <path d="M-80 76Q-25 65 70 67T223 58S310 45 351 57 382 73 500 53 710 45 720 55" />
        <path d="M150 63q27 2 56-1m143 10q42 2 80-3m45-2q40-5 60-5M327 59q18 4 50 5" />
      </svg>
      <PaperBoat />
    </div>
  );
}

const serial = (n: number) => String(n).padStart(2, '0');

export function Glints() {
  return (
    <svg className="marine-snow" viewBox="0 0 500 500" aria-hidden="true">
      {Array.from({ length: 56 }, (_, i) =>
        <circle key={i} cx={(i * 269 + 17) % 500} cy={(i * i * 37 + 65) % 499}
          r={i % 9 ? .65 : 1.3} opacity={.2 + (i % 7) * .12} />)}
    </svg>
  );
}

// Custom lettering stays sharp as the foreground crosses individual glyphs.
function Tidal() {
  return (
    <svg className="tidal-type" viewBox="0 0 830 215" fill="currentColor" aria-hidden="true">
      <path d="M0 0H190V47H123V215H67V47H0Z" />
      <path d="M204 0H260V215H204Z" />
      <path fillRule="evenodd" d="M282 0H365C438 0 477 34 477 107S438 215 365 215H282ZM338 46V169H363C402 169 419 150 419 107S402 46 363 46Z" />
      <path fillRule="evenodd" d="M455 215L533 0H603L680 215H621L608 174H526L513 215ZM540 131H595L568 44Z" />
      <path d="M689 0H745V168H830V215H689Z" />
    </svg>
  );
}

export function Overture() {
  return (
    <section className="overture" data-scene id="tide" aria-labelledby="tide-title">
      <div className="sea-viewport">
        <div className="sea-surface" aria-hidden="true"><img data-src={ocean} alt="" decoding="async" /></div>
        <img className="companion" data-src={companion} alt="" width="300" height="112" decoding="async" />
        <div className="sea-poster">
          <div className="sea-legend"><span>01 &nbsp; / &nbsp; 潮汐</span><i /><span lang="en">FIELD NOTES</span></div>
          <h2 className="sr-only" id="tide-title" lang="en">Tidal Notes</h2>
          <Tidal />
          <img className="swimmer" data-src={whale} data-srcset={smallWhale + ' 850w, ' + whale + ' 1536w'}
            sizes="(max-width: 720px) 90vw, 62vw" width="1536" height="1024" decoding="async" alt="" />
          <Glints />
          <span aria-hidden="true" className="ink-title">Notes</span>
        </div>
        <div className="sea-coda">
          <p>写到海边时，<br />纸上也起了潮。</p>
          <a href="#recent" className="chapter-link">读手记 <ArrowDown /></a>
        </div>
      </div>
    </section>
  );
}

function Leaf({ item, number }: { item: MomentCard; number: number }) {
  return (
    <article className="journal-leaf" data-scene>
      <Link to={'/moments/' + item.slug} className="leaf-body">
        <div className="leaf-image">
          {item.isLocked ? <LockKeyhole /> :
            <JournalCover id={item.id} src={item.coverThumb || item.coverUrl} load="scene" />}
          <small>{serial(number)}</small>
        </div>
        <div className="leaf-words">
          <div className="plate-label"><time>{formatDate(item.momentDate)}</time>{item.location && ' / ' + item.location}</div>
          <h3>{item.title}</h3>
          {!item.isLocked && <p>{item.excerpt}</p>}
          <span className="leaf-open">{item.isLocked ? '解锁' : '阅读'} <ArrowUpRight /></span>
        </div>
      </Link>
    </article>
  );
}

export function Pages({ items, failed, owner }: { items?: MomentCard[]; failed: boolean; owner: boolean }) {
  return (
    <section id="recent" className="book-pages" aria-labelledby="recent-title">
      <div className="chapter-band">
        <h2 id="recent-title">最近几页</h2>
        {owner && <a className="chapter-link" href="/admin/moments/edit"><PenLine /> 写一页</a>}
        <Link to="/moments" className="chapter-link">全部点滴 <ArrowUpRight /></Link>
      </div>
      {failed ? <ErrorState description="暂时无法读取点滴。" onRetry={() => window.location.reload()} />
        : !items ? <LoadingLine /> : items.length ? (
          <div className="loose-leaves">{items.map((item, index) => <Leaf key={item.id} item={item} number={index + 1} />)}</div>
        ) : (
          <div className="blank-page">
            <p>第一页，留给今天。</p>
            {owner ? <a className="chapter-link" href="/admin/moments/edit">写下第一篇 <ArrowUpRight /></a>
              : <Link className="chapter-link" to="/gallery">翻开相册 <ArrowUpRight /></Link>}
          </div>
        )}
    </section>
  );
}

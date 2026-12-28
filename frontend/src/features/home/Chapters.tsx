import { StudioButton } from '../studio/StudioEntry';
import { Link } from 'react-router-dom';
import { Aperture, ArrowDown, ArrowUpRight, CalendarDays, LockKeyhole, PenLine, Play } from 'lucide-react';
import type { AlbumCard, HomeDates, MomentCard, SiteInfo } from '../../lib/types';
import { dayNumber, formatDate, formatMonthDay } from '../../lib/time';
import { JournalCover } from '../../components/JournalCover';
import { TicketButton } from '../../components/TicketButton';
import { ErrorState, LoadingLine } from '../../components/editorial';
import whale from '../../assets/tides/humpback.webp';
import smallWhale from '../../assets/tides/humpback-small.webp';
import companion from '../../assets/tides/companion.svg';
import ocean from '../../assets/tides/ocean.webp';
import moon from '../../assets/tides/moon.webp';
import './chapters.css';

const serial = (n: number) => String(n).padStart(2, '0');

function Glints() {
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
          <div className="sea-legend"><span>01 &nbsp; / &nbsp; 手记</span><i /><span lang="en">FIELD NOTES</span></div>
          <h2 className="sr-only" id="tide-title" lang="en">Tidal Notes</h2>
          <Tidal />
          <img className="swimmer" data-src={whale} data-srcset={smallWhale + ' 850w, ' + whale + ' 1536w'}
            sizes="(max-width: 720px) 90vw, 62vw" width="1536" height="1024" decoding="async" alt="" />
          <Glints />
          <span aria-hidden="true" className="ink-title">Notes</span>
        </div>
        <div className="sea-coda">
          <p>海风一吹，<br />纸就翻回那一天。</p>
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
        : !items ? <LoadingLine /> : items.length ? <>
          <div className="loose-leaves">{items.map((item, index) => <Leaf key={item.id} item={item} number={index + 1} />)}</div>
          <Link to="/replay" className="film-link"><Play /> 照片漫游</Link>
        </> : (
          <div className="blank-page">
            <p>第一页，留给今天。</p>
            {owner ? <a className="chapter-link" href="/admin/moments/edit">写下第一篇 <ArrowUpRight /></a>
              : <Link className="chapter-link" to="/gallery">翻开相册 <ArrowUpRight /></Link>}
          </div>
        )}
    </section>
  );
}

export function Prints({ albums, failed }: { albums?: AlbumCard[]; failed: boolean }) {
  return (
    <section id="prints" className="print-chapter" data-scene aria-labelledby="prints-title">
      <div className="chapter-band">
        <h2 id="prints-title" className="plate-label">02 &nbsp; / &nbsp; 相册</h2>
        <StudioButton className="chapter-link" albumId={albums?.[0]?.id} />
        <Link to="/gallery" className="chapter-link">全部相册 <ArrowUpRight /></Link>
      </div>
      <div className="print-studio">
        <div className="print-type" aria-hidden="true">STILL</div>
        <div className="print-rack">
          {!albums?.length && <Link className="print-sleeve" to="/gallery" aria-label="打开相册">
            <div className="print-paper">
              <div className="print-blank"><Aperture /></div>
              <small className="plate-label">00 <i /> F / 2.8</small>
            </div>
          </Link>}
          {albums?.map((album, i) => (
            <Link to={'/gallery/' + album.id} className="print-sleeve" key={album.id}
              aria-label={album.title + '，' + album.photoCount + ' 张照片'}>
              <div className="print-paper">
                <div><JournalCover id={album.id} src={album.cover} load="scene" /></div>
                <small className="plate-label">{serial(i + 1)} <i /> {album.photoCount} FR.</small>
              </div>
            </Link>
          ))}
        </div>
        <span aria-hidden="true" className="ink-title">Frames</span>
      </div>
      <div className="print-directory">
        {!albums?.length && <Link to="/gallery">
          <h3>{failed ? '打开相册' : albums ? '第一张，留给谁？' : '正在显影…'}</h3><ArrowUpRight />
        </Link>}
        {albums?.map((album, i) => (
          <Link to={'/gallery/' + album.id} key={album.id}>
            <small className="plate-label">{serial(i + 1)}</small>
            <h3>{album.title}</h3>
            <span>{album.photoCount} 张</span>
            <ArrowUpRight />
          </Link>
        ))}
      </div>
    </section>
  );
}

export function Almanac({ site, today, next, owner, notes, signatures }: {
  site: SiteInfo; today: string; next?: HomeDates['next']; owner: boolean;
  notes: string[]; signatures: string[][];
}) {
  const love = dayNumber(site.loveStartedAt, today);
  const met = dayNumber(site.metStartedAt, today);
  const value = next ? next.daysUntil : met;
  return (
    <section id="almanac" className="moon-chapter" data-scene aria-labelledby="almanac-title">
      <div className="chapter-band">
        <h2 id="almanac-title" className="plate-label">03 &nbsp; / &nbsp; 纪念日</h2>
        <Link to="/anniversaries?view=calendar" className="chapter-link"><CalendarDays /> 月历</Link>
      </div>
      <div className="moon-spread">
        <div className="lunar-clock" aria-hidden="true">
          <Glints />
          <span className="meridian" /><span className="meridian" />
          <img data-src={moon} alt="" width="800" height="800" decoding="async" />
          <div className="ink-title">Orbit</div>
        </div>
        <div className="lunar-text">
          <Link className="return-date" to={next ? '/anniversaries/' + next.id : '/anniversaries'}>
            <span>{next ? next.title + ' · ' + formatMonthDay(next.nextDate ?? next.originalDate) : '自我们相识那天起'}</span>
            <strong>{next?.isToday ? '今天' : <>{value}<small>{next ? '天后' : '天'}</small></>}</strong>
            <ArrowUpRight />
          </Link>
          <div className="date-pair"><span>初识</span><time>{formatDate(site.metStartedAt)}</time><span>{met} 天</span></div>
          <div className="date-pair"><span>相恋</span><time>{formatDate(site.loveStartedAt)}</time><span>{love} 天</span></div>
          <div className="date-links">
            <Link to="/anniversaries" className="chapter-link">所有纪念日 <ArrowUpRight /></Link>
            <TicketButton className="chapter-link" date={today} today={today} label="印一张票根" />
            {!next && owner && <a className="chapter-link" href="/admin/anniversaries/edit">添加纪念日</a>}
          </div>
        </div>
      </div>
      {(notes.length > 0 || signatures.length > 0) && (
        <blockquote>
          {notes.map((note, i) => <p key={i}>{note}</p>)}
          {signatures.map(([name, text], i) => <p key={i}>{text} <cite>— {name}</cite></p>)}
        </blockquote>
      )}
    </section>
  );
}

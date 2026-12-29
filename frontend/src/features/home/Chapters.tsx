import { Glints } from './Opening';
import { DayButton } from '../day/DayButton';
import { Verso } from './Passages';
import { StudioButton } from '../studio/StudioEntry';
import { Link } from 'react-router-dom';
import { Aperture, ArrowUpRight, CalendarDays } from 'lucide-react';
import type { AlbumCard, HomeDates, SiteInfo } from '../../lib/types';
import { dayNumber, formatDate, formatMonthDay } from '../../lib/time';
import { JournalCover } from '../../components/JournalCover';
import { TicketButton } from '../../components/TicketButton';
import moon from '../../assets/tides/moon.webp';
import './chapters.css';

const serial = (n: number) => String(n).padStart(2, '0');

export function Prints({ albums, failed, start }: { albums?: AlbumCard[]; failed: boolean; start: string }) {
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
      <Verso albums={albums} start={start} />
    </section>
  );
}

export function Almanac({ site, today, next, owner }: {
  site: SiteInfo; today: string; next?: HomeDates['next']; owner: boolean;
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
          <DayButton className="date-pair" label="翻到初识那天" date={site.metStartedAt}>
            <span>初识</span><time>{formatDate(site.metStartedAt)}</time><span>{met} 天</span><ArrowUpRight />
          </DayButton>
          <DayButton className="date-pair" label="翻到相恋那天" date={site.loveStartedAt}>
            <span>相恋</span><time>{formatDate(site.loveStartedAt)}</time><span>{love} 天</span><ArrowUpRight />
          </DayButton>
          <div className="date-links">
            <Link to="/anniversaries" className="chapter-link">所有纪念日 <ArrowUpRight /></Link>
            <TicketButton className="chapter-link" date={today} today={today} label="印一张票根" />
            {!next && owner && <a className="chapter-link" href="/admin/anniversaries/edit">添加纪念日</a>}
          </div>
        </div>
      </div>
    </section>
  );
}

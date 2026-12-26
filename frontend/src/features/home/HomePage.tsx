import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowRight, BookOpen, CalendarDays, Heart, Images, PenLine, Play, LockKeyhole } from 'lucide-react';
import { api } from '../../lib/api';
import { dayNumber, formatDate, formatMonthDay } from '../../lib/time';
import { useBootstrap } from '../../context/BootstrapContext';
import { LoadingLine, ErrorState } from '../../components/editorial';
import { Orbit } from './Orbit';
import type { AlbumListData, HomeData, HomeDates } from '../../lib/types';
import './home.css';

function customText(text?: string) {
  return text?.trim() === '[xxxx 文案]' ? '' : text?.trim();
}

// Native lazy loading can still fetch an entire second screen on mobile.
// Keep the frame in the layout and start decoding just before it enters view.
function NearCover({ src }: { src: string }) {
  const photo = useRef<HTMLImageElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!window.IntersectionObserver) { setNear(true); return; }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setNear(true);
      observer.disconnect();
    }, { rootMargin: '100px 160px' });
    observer.observe(photo.current!);
    return () => observer.disconnect();
  }, []);
  return <img ref={photo} src={near ? src : undefined} decoding="async" alt="" />;
}

export default function HomePage() {
  const { data } = useBootstrap();
  const [journal, setJournal] = useState<HomeData | null>(null);
  const [albums, setAlbums] = useState<AlbumListData | null>(null);
  const [dates, setDates] = useState<HomeDates | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    void api.home().then(value => active && setJournal(value)).catch(() => active && setFailed(true));
    void api.homeAlbums().then(value => active && setAlbums(value)).catch(() => {});
    const refreshDates = () => {
      void api.homeDates().then(value => active && setDates(value)).catch(() => {});
    };
    refreshDates();
    const refreshVisible = () => {
      if (document.visibilityState === 'visible') refreshDates();
    };
    document.addEventListener('visibilitychange', refreshVisible);
    const timer = window.setInterval(refreshVisible, 600_000);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', refreshVisible);
      window.clearInterval(timer);
      window.dispatchEvent(new Event('shore-stop'));
    };
  }, []);

  if (!data) return null;
  const { site, me } = data;
  const today = dates?.today ?? data.today ?? new Date().toLocaleDateString('sv-SE');
  const day = dayNumber(site.loveStartedAt, today);
  const met = dayNumber(site.metStartedAt, today);
  const next = dates?.next;
  const notes = [site.homeSentence, site.dailyNote, journal?.loveLetter].map(customText).filter(Boolean);
  const signatures = [[site.boyName, site.boySentence], [site.girlName, site.girlSentence]]
    .filter(([, text]) => customText(text));
  const latest = journal?.latestMoments ?? [];

  return (
    <>
      <Orbit site={site} me={me} today={today} message={customText(journal?.loveLetter) || customText(site.dailyNote)} />
      <div className="shell home-pages" id="recent">
        <div className="home-latest">
          <section className="recent-block" aria-labelledby="recent-title">
            <div className="home-heading">
              <h2 id="recent-title"><small>01 / JOURNAL</small>最近的点滴</h2>
              {me.isOwner && <a className="text-link" href="/admin/moments/edit"><PenLine />写一篇</a>}
              <Link to="/moments" className="text-link">全部点滴 <ArrowRight /></Link>
            </div>
            {failed ? <ErrorState description="暂时无法读取点滴。" onRetry={() => window.location.reload()} />
              : !journal ? <LoadingLine /> : latest.length ? <div className="story-frames">
                  {latest.map((item, index) => (
                    <Link key={item.id} to={`/moments/${item.slug}`} className="story-frame" data-reveal>
                      <div className="story-still">
                        {!item.isLocked && (item.coverThumb || item.coverUrl)
                          ? <NearCover src={item.coverThumb || item.coverUrl} />
                          : item.isLocked ? <LockKeyhole /> : <BookOpen />}
                        <span>0{index + 1}</span>
                      </div>
                      <div className="story-caption">
                        <div><time>{formatDate(item.momentDate)}</time>{item.location && <span> / {item.location}</span>}</div>
                        <h3>{item.title}</h3>
                        <p>{item.isLocked ? '输入密码后可查看' : item.excerpt}</p>
                      </div>
                      <ArrowUpRight />
                    </Link>
                  ))}
                </div> : (
                <div className="start-journal">
                  <BookOpen />
                  <h3>还没有发布的点滴</h3>
                  {me.isOwner ? <a className="text-link" href="/admin/moments/edit">写下第一篇 <ArrowRight /></a>
                    : <Link className="text-link" to="/gallery">先看相册 <ArrowRight /></Link>}
                </div>
              )}
            {latest.length > 0 && <Link to="/replay" className="btn replay-link"><Play />照片漫游</Link>}
          </section>
          <aside className="home-days" data-reveal>
            <div className="home-heading">
              <h2><small>02 / CALENDAR</small><Link to="/anniversaries">纪念日</Link></h2>
              <Link to="/anniversaries?view=calendar" className="text-link">月历 <CalendarDays /></Link>
            </div>
            <div className="day-sheet">
              {next && (
                <Link className="day-next" to={`/anniversaries/${next.id}`}>
                  <span>{next.title}</span>
                  <strong>{next.isToday ? '就是今天' : `还有 ${next.daysUntil} 天`}</strong>
                  <span>{formatMonthDay(next.nextDate ?? next.originalDate)} <ArrowRight /></span>
                </Link>
              )}
              <div className="day-line"><Heart /><span>在一起{day > 0 && `第 ${day} 天`}</span><time>{formatDate(site.loveStartedAt)}</time></div>
              <div className="day-line"><CalendarDays /><span>认识{met > 0 && `第 ${met} 天`}</span><time>{formatDate(site.metStartedAt)}</time></div>
              {!next && me.isOwner && <a className="text-link" href="/admin/anniversaries/edit">添加纪念日 <ArrowRight /></a>}
            </div>
            {(notes.length > 0 || signatures.length > 0) && (
              <blockquote>
                {notes.map((note, i) => <p key={i}>{note}</p>)}
                {signatures.map(([name, text], i) => <p key={i}>{text} <cite>— {name}</cite></p>)}
              </blockquote>
            )}
          </aside>
        </div>
        {albums && albums.albums.length > 0 && (
          <section aria-labelledby="albums-title">
            <div className="home-heading">
              <h2 id="albums-title"><small>03 / EXPOSURES</small>相册</h2>
              <Link to="/gallery" className="text-link">全部相册 <ArrowRight /></Link>
            </div>
            <div className="home-albums">
              {albums.albums.slice(0, 3).map(album => (
                <Link to={`/gallery/${album.id}`} key={album.id}>
                  <div>{album.cover ? <NearCover src={album.cover} /> : <Images />}</div>
                  <h3>{album.title}</h3><span>{album.photoCount} 张</span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}

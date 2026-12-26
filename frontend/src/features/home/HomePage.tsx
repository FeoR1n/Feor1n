import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight, BookOpen, CalendarDays, Heart, Images, PenLine, Play } from 'lucide-react';
import { api } from '../../lib/api';
import { dayNumber, formatDate, formatMonthDay } from '../../lib/time';
import { useBootstrap } from '../../context/BootstrapContext';
import { LoadingLine, ErrorState } from '../../components/editorial';
import { MomentList } from '../moments/MomentList';
import type { AlbumListData, HomeData, AnniversariesData } from '../../lib/types';
import './home.css';

function customText(text?: string) {
  return text?.trim() === '[xxxx 文案]' ? '' : text?.trim();
}

export default function HomePage() {
  const { data } = useBootstrap();
  const [journal, setJournal] = useState<HomeData | null>(null);
  const [albums, setAlbums] = useState<AlbumListData | null>(null);
  const [dates, setDates] = useState<AnniversariesData | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    void api.home().then(value => active && setJournal(value)).catch(() => active && setFailed(true));
    void api.albums().then(value => active && setAlbums(value)).catch(() => {});
    const refreshDates = () => {
      void api.anniversaries().then(value => active && setDates(value)).catch(() => {});
    };
    refreshDates();
    const timer = window.setInterval(refreshDates, 600_000);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.dispatchEvent(new Event('shore-stop'));
    };
  }, []);

  if (!data) return null;
  const { site, me } = data;
  const today = dates?.today ?? data.heartbeat?.summary?.today ?? new Date().toLocaleDateString('sv-SE');
  const day = dayNumber(site.loveStartedAt, today);
  const met = dayNumber(site.metStartedAt, today);
  const next = dates?.items
    .filter(item => !item.isArchived && item.daysUntil !== null && item.daysUntil >= 0)
    .sort((a, b) => a.daysUntil! - b.daysUntil!)[0];
  const notes = [site.homeSentence, site.dailyNote, journal?.loveLetter].map(customText).filter(Boolean);
  const signatures = [[site.boyName, site.boySentence], [site.girlName, site.girlSentence]]
    .filter(([, text]) => customText(text));
  const latest = journal?.latestMoments ?? [];

  return (
    <>
      <section className="journal-cover shore-scene" aria-labelledby="journal-title">
        <div className="cover-copy">
          <p className="cover-start">SINCE {formatDate(site.loveStartedAt)}</p>
          <h1 id="journal-title">
            我们的日记
            <svg viewBox="0 0 86 76" aria-hidden="true">
              <path d="M33 65C28 52 1 30 11 19 17 12 30 21 35 31 42 10 66-1 72 12 79 27 47 56 28 68M68 45l10-5M71 52l9 1" />
            </svg>
          </h1>
          <p className="cover-byline">
            <span>{site.boyName}</span><em>&amp;</em><span>{site.girlName}</span>
            {day > 0 && <span className="cover-elapsed">在一起第 <strong>{day}</strong> 天</span>}
          </p>
          <div className="cover-links">
            <a href="#recent" className="cover-action"><BookOpen />翻开日记</a>
            {me.isOwner
              ? <a href="/admin/moments/edit" className="cover-action secondary"><PenLine />写一篇</a>
              : <Link to="/gallery" className="cover-action secondary"><Images />看相册</Link>}
          </div>
        </div>
        <button type="button" className="shore-audio" aria-pressed="false" aria-label="海浪声" title="播放或暂停海浪声">
          <i aria-hidden="true"><b /><b /><b /><b /><b /></i>听海
        </button>
        <a className="cover-down" href="#recent" aria-label="查看最近的点滴"><ArrowDown /></a>
      </section>
      <div className="shell home-pages" id="recent">
        <div className="home-latest">
          <section className="recent-block" aria-labelledby="recent-title">
            <div className="home-heading">
              <h2 id="recent-title">最近的点滴</h2>
              <Link to="/moments" className="text-link">全部点滴 <ArrowRight /></Link>
            </div>
            {failed ? <ErrorState description="暂时无法读取点滴。" onRetry={() => window.location.reload()} />
              : !journal ? <LoadingLine /> : latest.length ? <MomentList moments={latest} /> : (
                <div className="start-journal">
                  <BookOpen />
                  <h3>还没有发布的点滴</h3>
                  {me.isOwner ? <a className="text-link" href="/admin/moments/edit">写下第一篇 <ArrowRight /></a>
                    : <Link className="text-link" to="/gallery">先看相册 <ArrowRight /></Link>}
                </div>
              )}
            {data.counts.moments > 0 && <Link to="/replay" className="btn replay-link"><Play />照片漫游</Link>}
          </section>
          <aside className="home-days">
            <div className="home-heading">
              <h2>纪念日</h2>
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
              <h2 id="albums-title">相册</h2>
              <Link to="/gallery" className="text-link">全部相册 <ArrowRight /></Link>
            </div>
            <div className="home-albums">
              {albums.albums.slice(0, 3).map(album => (
                <Link to={`/gallery/${album.id}`} key={album.id}>
                  <div>{album.cover ? <img src={album.cover} loading="lazy" alt="" /> : <Images />}</div>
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

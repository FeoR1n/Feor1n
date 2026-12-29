import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { api } from '../../lib/api';
import { useBootstrap } from '../../context/BootstrapContext';
import { SignOff } from './SignOff';
import { Duet } from './Duet';
import { NightWatch } from './NightWatch';
import { Bearings, Daybreak, Launch, Postscript, Undertow } from './Passages';
import { Orbit } from './Orbit';
import { Almanac, Overture, Pages, Prints } from './Chapters';
import { useScrollLayers } from './useScrollLayers';
import type { AlbumListData, HomeData, HomeDates } from '../../lib/types';
import './home.css';

// A stale tab can outlive a deployment. A missing optional chunk should
// leave every other chapter usable and allow a fresh request for the book.
const BlueHour = lazy(() => import('./BlueHour').catch(() => ({
  default: () => <button type="button" className="cast-loading" onClick={() => location.reload()}>
    浮光暂未载入，点此刷新
  </button>,
})));

// Reserve the chapter's full height before loading its renderer. This keeps
// chapter jumps and browser-back positions stable, even on a slow connection.
function BlueChapter({ today }: { today: string }) {
  const root = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setNear(true);
      observer.disconnect();
    }, { rootMargin: '65% 0px' });
    observer.observe(root.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <section ref={root} id="blue" className="blue-chapter" data-scene aria-label="浮光">
      {near && <Suspense fallback={<span className="cast-loading" role="status">正在点亮海面…</span>}>
        <BlueHour today={today} />
      </Suspense>}
    </section>
  );
}

function customText(text?: string) {
  return text?.trim() === '[xxxx 文案]' ? '' : text?.trim();
}

export default function HomePage() {
  const { data } = useBootstrap();
  const [journal, setJournal] = useState<HomeData | null>(null);
  const [albums, setAlbums] = useState<AlbumListData | null>(null);
  const [dates, setDates] = useState<HomeDates | null>(null);
  const [failed, setFailed] = useState(false);
  const [albumsFailed, setAlbumsFailed] = useState(false);

  useEffect(() => {
    let active = true;
    void api.home().then(value => active && setJournal(value)).catch(() => active && setFailed(true));
    void api.homeAlbums().then(value => active && setAlbums(value)).catch(() => active && setAlbumsFailed(true));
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

  const book = useScrollLayers(!!journal || failed, !!albums || albumsFailed);
  if (!data) return null;
  const { site, me } = data;
  const today = dates?.today ?? data.today ?? new Date().toLocaleDateString('sv-SE');
  const message = customText(journal?.loveLetter) || customText(site.dailyNote);
  // The daily letter already appears inside the envelope on the cover.
  const notes = [...new Set([site.homeSentence, site.dailyNote].map(customText)
    .filter((text): text is string => !!text && text !== message))];
  const signatures = [[site.boyName, site.boySentence], [site.girlName, site.girlSentence]]
    .filter(([, text]) => customText(text));

  return (
    <div ref={book} className="home-book">
      <Orbit site={site} me={me} today={today} message={message} />
      <Launch />
      <Overture />
      <Pages items={journal?.latestMoments} failed={failed} owner={me.isOwner} />
      <Postscript items={journal?.latestMoments} albums={albums?.albums} />
      <Prints start={site.metStartedAt} albums={albums?.albums} failed={albumsFailed} />
      <Almanac site={site} today={today} next={dates?.next} owner={me.isOwner} />
      <Bearings />
      <NightWatch />
      <Daybreak />
      <Duet site={site} today={today} />
      <Undertow />
      <BlueChapter today={today} />
      <SignOff site={site} today={today} notes={notes} signatures={signatures} />
    </div>
  );
}

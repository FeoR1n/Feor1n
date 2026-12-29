import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { useBootstrap } from '../../context/BootstrapContext';
import { Launch, Overture, Pages } from './Opening';
import { Orbit } from './Orbit';
import { useBookOpen, useScrollLayers } from './useScrollLayers';
import type { AlbumListData, HomeData, HomeDates } from '../../lib/types';
import './home.css';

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
  const [AfterTide, setAfterTide] = useState<typeof import('./AfterTide').default>();
  const [missing, setMissing] = useState(false);
  const [open, begin] = useBookOpen();

  useEffect(() => {
    let active = true;
    void api.home().then(value => active && setJournal(value)).catch(() => active && setFailed(true));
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

  useEffect(() => {
    if (!open) return;
    let active = true;
    void import('./AfterTide').then(module => {
      if (active) setAfterTide(() => module.default);
    }).catch(() => active && setMissing(true));
    void api.homeAlbums().then(value => active && setAlbums(value)).catch(() => active && setAlbumsFailed(true));
    return () => { active = false; };
  }, [open]);

  const book = useScrollLayers(!!journal || failed, !!albums || albumsFailed, !!AfterTide || missing);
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
      {AfterTide ?
        <AfterTide site={site} owner={me.isOwner} items={journal?.latestMoments} albums={albums?.albums}
          albumsFailed={albumsFailed} today={today} next={dates?.next} notes={notes} signatures={signatures} />
        : <div className="waiting-pages" role="status">
          {missing ? <button type="button" onClick={() => location.reload()}>后面的几页没有打开，点此刷新</button>
            : open ? '正在翻到相册…' : <button type="button" onClick={begin}>继续往下读</button>}
        </div>}
    </div>
  );
}

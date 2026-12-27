import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { useBootstrap } from '../../context/BootstrapContext';
import { Duet } from './Duet';
import { NightWatch } from './NightWatch';
import { Orbit } from './Orbit';
import { Almanac, Overture, Pages, Prints } from './Chapters';
import { useScrollLayers } from './useScrollLayers';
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
  const notes = [site.homeSentence, site.dailyNote, journal?.loveLetter].map(customText).filter((text): text is string => !!text);
  const signatures = [[site.boyName, site.boySentence], [site.girlName, site.girlSentence]]
    .filter(([, text]) => customText(text));

  return (
    <div ref={book} className="home-book">
      <Orbit site={site} me={me} today={today} message={message} />
      <Overture />
      <Pages items={journal?.latestMoments} failed={failed} owner={me.isOwner} />
      <Prints albums={albums?.albums} failed={albumsFailed} />
      <Almanac site={site} today={today} next={dates?.next} owner={me.isOwner}
        notes={notes} signatures={signatures} />
      <NightWatch />
      <Duet site={site} today={today} />
    </div>
  );
}

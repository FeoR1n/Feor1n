import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { AlbumListData, HomeData, HomeDates, SiteInfo } from '../../lib/types';
import { SignOff } from './SignOff';
import { Duet } from './Duet';
import { NightWatch } from './NightWatch';
import { Bearings, Daybreak, Postscript, Undertow } from './Passages';
import { Almanac, Prints } from './Chapters';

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

type Props = {
  site: SiteInfo;
  owner: boolean;
  today: string;
  next?: HomeDates['next'];
  items?: HomeData['latestMoments'];
  albums?: AlbumListData['albums'];
  albumsFailed: boolean;
  notes: string[];
  signatures: string[][];
};

export default function AfterTide({ site, owner, today, next, items, albums, albumsFailed, notes, signatures }: Props) {
  return <>
    <Postscript items={items} albums={albums} />
    <Prints start={site.metStartedAt} albums={albums} failed={albumsFailed} />
    <Almanac site={site} today={today} next={next} owner={owner} />
    <Bearings />
    <NightWatch />
    <Daybreak />
    <Duet site={site} today={today} />
    <Undertow />
    <BlueChapter today={today} />
    <SignOff site={site} today={today} notes={notes} signatures={signatures} />
  </>;
}

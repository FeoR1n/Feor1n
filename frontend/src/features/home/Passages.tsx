import { Link } from 'react-router-dom';
import { ArrowUpRight, Play } from 'lucide-react';
import { DayButton } from '../day/DayButton';
import { JournalCover } from '../../components/JournalCover';
import { formatDate } from '../../lib/time';
import type { AlbumCard, MomentCard } from '../../lib/types';
import skiff from '../../assets/tides/skiff.svg';
import './passages.css';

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

export function Postscript({ items, albums }: { items?: MomentCard[]; albums?: AlbumCard[] }) {
  const leaf = items?.filter(item => !item.isLocked).at(-1);
  const hasReplay = items?.some(item => !item.isLocked && item.coverUrl);
  const frames = albums?.filter(item => item.cover) ?? [];
  return (
    <div className="postscript" data-scene>
      <span className="ink-title" aria-hidden="true">P.S.</span>
      <div className="aside-words">
        <p>那天的光，怎么也写不像。<br />{frames.length || hasReplay ? '随信夹了照片。' : '留个空，等一张照片。'}</p>
        {hasReplay ? <Link to="/replay" className="film-link"><Play /> 照片漫游</Link>
          : <Link to="/gallery" className="film-link">去相册 <ArrowUpRight /></Link>}
      </div>
      <div className="film-curl" aria-hidden="true">
        {leaf && <div><JournalCover id={leaf.id} src={leaf.coverThumb || leaf.coverUrl} load="scene" /></div>}
        {frames.map(item => <div key={item.id}><JournalCover id={item.id} src={item.cover} load="scene" /></div>)}
        {Array.from({ length: Math.max(0, 3 - frames.length - (leaf ? 1 : 0)) }, (_, i) =>
          <div className="unexposed" key={'blank' + i}>0{i + 1}</div>)}
      </div>
    </div>
  );
}

// Each cover is the most recent upload in its own album. This date is from
// the site clock and may be different from the day the picture was taken.
export function Verso({ albums, start }: { albums?: AlbumCard[]; start: string }) {
  const cover = albums?.filter(item => item.cover && item.latestUpload)
    .sort((a, b) => b.latestUpload!.localeCompare(a.latestUpload!))[0];
  const date = cover?.latestUpload ?? start;
  return (
    <div className="verso" data-scene>
      <div className="verso-copy">
        <p>{cover ? '照片的背面，留给日期。' : '记得最早的那个日子吗？'}</p>
        <DayButton className="chapter-link" date={date}>
          <span>翻到这一天</span><ArrowUpRight />
        </DayButton>
      </div>
      <div className="verso-mark" aria-hidden="true">
        <div className="sea-stamp" aria-hidden="true">
          {cover ? <JournalCover id={cover.id} src={cover.cover} load="scene" /> : <PaperBoat />}
        </div>
        <div className="sea-cancel">
          <svg viewBox="0 0 200 100" fill="none" aria-hidden="true">
            <circle cx="150" cy="50" r="47" /><circle cx="150" cy="50" r="42" />
            <path d="M108 34H192M108 65H192M143 22H157M150 15V29" />
            {[37,47,57].map(y => <path key={y} d={`M0 ${y} q12-12 24 0t24 0 24 0 24 0`} />)}
          </svg>
          <time dateTime={date}>{formatDate(date)}</time>
          <small>{cover ? '入册' : '初识'}</small>
        </div>
      </div>
    </div>
  );
}

export function Bearings() {
  return (
    <div className="bearings" data-scene>
      <svg viewBox="0 0 440 128" aria-hidden="true" fill="none">
        <path pathLength="1" d="M-10 57Q10 57 52 85T140 78Q282-7 340 33C358 46 344 61 333 45S394 9 452 51" />
        <path d="M-32 58Q34 43 49 67M160 73Q212 38 247 36M355 25Q396 3 460 53" />
        <g><circle cx="52" cy="85" r="1.6"/><circle cx="140" cy="78" r="1.8"/>
          <circle cx="334" cy="46" r="1.7"/><circle cx="426" cy="34" r="1.5"/>
          <path d="M244 28q1-10 7-11-6-1-7-12-1 11-7 12 6 1 7 11M33 45q1-6 4-7-3-1-4-7-1 6-4 7 3 1 4 7"/>
        </g>
      </svg>
      <p>每逢这一天，<br />海上就多一盏灯。</p>
    </div>
  );
}

export function Daybreak() {
  return (
    <div className="daybreak" data-scene>
      <div className="dawn-sky">
        <span className="ink-title" aria-hidden="true">Daybreak</span>
        <svg className="shore-birds" viewBox="0 0 160 60" aria-hidden="true">
          <path d="M1 6q22 2 33 18Q53 5 78 12 53 12 34 31L30 30Q22 12 1 6m92 44q9-12 24-11 14-21 40-21-22 6-37 25-15-1-27 7" />
        </svg>
      </div>
      <div className="dawn-water">
        <svg viewBox="0 0 800 130" preserveAspectRatio="none" fill="none" aria-hidden="true">
          <path d="M-12 40V7l28 10 26-1 50 14 21-2 56 8 59 1-25 2H-12Zm821 0V4l-37 14-12-3-24 7-12-1-35 8-25-1-31 7-75 4z" />
          <path d="M0 40H800M17 46q79 2 130 0m56 0q19 2 76 0m124 6q59-1 86 0m54-6q38-1 112 0m-45 11q44-1 96 0m-78 10q28 2 142-1M380 88q68-1 97 1m68 16q25-2 57-1"/>
          <path d="M380 44q29-1 46 0l-8 2h30m-12 4h36m-67-1h17m-32 6h39m-21 6h28m-45 4h11m-36 6h19m5 6h37m-16 6h13m-30 11h21m30-30h12m-63 41h7m56-21h10m92 7h39m24-32h30m46 20h53"/>
        </svg>
        <PaperBoat />
      </div>
      <p>天快亮了。<br />再跳一支，好吗？</p>
    </div>
  );
}

export function Undertow() {
  return (
    <div className="undertow" data-scene aria-hidden="true">
      <svg viewBox="0 0 400 122" fill="none">
        <g><ellipse cx="177" cy="50" rx="62" ry="9" /><ellipse cx="177" cy="50" rx="40" ry="5" /></g>
        <g><ellipse cx="230" cy="68" rx="87" ry="14" /><ellipse cx="230" cy="68" rx="51" ry="8" /></g>
        <path d="M163 33Q163 48 154 50Q163 52 163 64Q164 51 172 50Q164 49 163 33M233 46Q232 67 221 68Q233 70 233 88Q235 70 245 68Q235 66 233 46"/>
      </svg>
    </div>
  );
}

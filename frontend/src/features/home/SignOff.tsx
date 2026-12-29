import { ArrowUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { SiteInfo } from '../../lib/types';
import { formatDate } from '../../lib/time';
import { ReplyButton } from '../reply/ReplyButton';
import { PaperBoat } from './Passages';
import './signOff.css';

type Props = {
  site: SiteInfo;
  today: string;
  notes: string[];
  signatures: string[][];
};

export function SignOff({ site, today, notes, signatures }: Props) {
  return (
    <section id="yours" className="sign-off" aria-labelledby="sign-title" data-scene>
      <div className="chapter-band">
        <h2 id="sign-title" className="plate-label">07 &nbsp; / &nbsp; 落款</h2>
        <time className="plate-label" dateTime={today}>{formatDate(today)}</time>
      </div>
      <div className="last-tide" aria-hidden="true">
        <div className="returning-sun" />
        <span className="ink-title">Yours,</span>
        <div className="last-water">
          <svg viewBox="0 0 600 116" preserveAspectRatio="none">
            <path d="M0 2H600M77 5h106m-45 4h39m216-3h102m-64 8h112M24 21h122m61 7h-84m-5 12h88m143-14h56m-3 6h73m36 21h-68m-157-4h135M0 63h133m49 11h93m109 14h187m-262 21h86" />
            <path d="M241 4h99m-66 4h43m11 2h25m-97 3h67m-49 3h36m-57 3h83m-80 4h43m-25 4h39m-15 4h53m-112 4h47m5 7h37m-70 4h32m-13 8h31m-5 13h45m-90 7h11m29 15h12m21-30h21M227 16h15m-51 15h29m163-4h32"/>
          </svg>
        </div>
        <PaperBoat />
      </div>
      <div className="valediction">
        <blockquote>
          {notes.length ? notes.map(note => <p key={note}>{note}</p>)
            : <p>信就写到这里。<br />余下的，见面说。</p>}
          {signatures.map(([name, text], i) => <p key={i}>{text} <cite>— {name}</cite></p>)}
        </blockquote>
        <div className="signed-by">
          <span>{site.boyName}</span>
          <svg viewBox="0 0 26 26" aria-hidden="true"><path d="M13 1Q13 12 24 13Q13 14 13 25Q12 14 2 13Q12 12 13 1"/></svg>
          <span>{site.girlName}</span>
        </div>
        <div className="sign-actions">
          <ReplyButton date={today} label="写一封回信" paper={3} />
          <Link to="/?chapter=cover" className="chapter-link">回到封面 <ArrowUp /></Link>
        </div>
      </div>
    </section>
  );
}

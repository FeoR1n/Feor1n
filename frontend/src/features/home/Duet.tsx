import { lazy, Suspense, useState } from 'react';
import { Aperture, Heart } from 'lucide-react';
import type { SiteInfo } from '../../lib/types';
import { dayNumber, formatDate } from '../../lib/time';
import { prefersReducedMotion } from '../motion/useReducedMotion';
import couple from '../../assets/tides/dance.webp';
import smallCouple from '../../assets/tides/dance-small.webp';
import strand from '../../assets/tides/strand.webp';
import tern from '../../assets/tides/tern.webp';
import './duet.css';

const Keepsake = lazy(() => import('./Keepsake'));
const pairSources = smallCouple + ' 610w, ' + couple + ' 980w';

function Two() {
  return (
    <svg className="duet-type" viewBox="0 0 982 282" fill="currentColor" aria-hidden="true">
      <path d="M1 6H248V68H162V276H87V68H1Z"/>
      <path d="M263 6H341L385 178L431 6H495L540 178L584 6H661L579 276H504L462 118L419 276H345Z"/>
      <path transform="translate(-8 0) scale(1.05 1)" fillRule="evenodd"
        d="M792 0C880 0 938 58 938 141S880 282 792 282C704 282 646 224 646 141S704 0 792 0ZM792 66C750 66 722 97 722 141S750 216 792 216C834 216 862 185 862 141S834 66 792 66Z"/>
    </svg>
  );
}

// The print's second instance uses the same decoded asset. Its feet meet
// the reflection on a single shared baseline while the camera moves.
function Dancers() {
  const [trace, setTrace] = useState(0);
  return (
    <button type="button" className="dancers" aria-label="轻触牵起的手，画一颗心"
      onClick={() => setTrace(n => n && prefersReducedMotion() ? 0 : n + 1)}>
      {[false, true].map(reflected => (
        <img key={String(reflected)} className={reflected ? 'sand-mirror' : 'duet-pair'}
          data-src={couple} data-srcset={pairSources} sizes="(max-width: 720px) 74vw, 46vh"
          width="980" height="980" alt="" decoding="async" />
      ))}
      <span className="joined-hands" aria-hidden="true" />
      {!!trace && <svg className="duet-trace" key={trace} viewBox="0 0 400 400" fill="none" aria-hidden="true"
        onAnimationEnd={e => { if (e.target === e.currentTarget && !prefersReducedMotion()) setTrace(0); }}>
        <path pathLength="1" d="M186 17C123 -107 -50 -25 -18 110S150 351 224 406" />
        <path pathLength="1" d="M186 17C245 -111 417 -46 401 103S240 337 159 408" />
        <ellipse cx="187" cy="391" rx="81" ry="8" />
        <ellipse cx="187" cy="391" rx="81" ry="8" />
      </svg>}
    </button>
  );
}

export function Duet({ site, today }: { site: SiteInfo; today: string }) {
  const [print, setPrint] = useState(false);
  const day = dayNumber(site.loveStartedAt, today);

  return (
    <section id="duet" className="duet" data-scene aria-labelledby="duet-title">
      <div className="duet-window">
        <div className="duet-land">
          <img className="duet-sky" data-src={strand} alt="" width="1536" height="1024" decoding="async" />
          <div className="duet-sun" />
          <Two />
          <img className="duet-tern" alt="" data-src={tern} width="680" height="453" decoding="async" />
          <Dancers />
          <div className="duet-sparks" aria-hidden="true">
            {Array.from({ length: 16 }, (_, i) => <i key={i} style={{
              left: (i * 67 + 5) % 100 + '%', top: (i * 53 + 7) % 97 + '%',
              animationDelay: -(i * .77) + 's',
            }} />)}
          </div>
          <span className="ink-title" aria-hidden="true">of us</span>
        </div>
        <div className="duet-top">
          <h2 id="duet-title" className="plate-label">05 &nbsp; / &nbsp; 双人舞</h2><i />
          <time dateTime={today}>{formatDate(today)}</time>
        </div>
        <div className="duet-signature">
          <div>
            <div className="duet-names"><span>{site.boyName}</span><Heart /><span>{site.girlName}</span></div>
            <p>{day > 0 ? '在一起的第 ' + day + ' 天' : '海边，天刚亮'}</p>
          </div>
          <button type="button" className="duet-shutter" aria-haspopup="dialog" onClick={() => setPrint(true)}>
            <Aperture />印一张票根
          </button>
        </div>
      </div>
      {print && <Suspense fallback={<span className="cast-loading" role="status">正在准备票根…</span>}>
        <Keepsake key={today} day={day} site={site} date={today} onClose={() => setPrint(false)} />
      </Suspense>}
    </section>
  );
}

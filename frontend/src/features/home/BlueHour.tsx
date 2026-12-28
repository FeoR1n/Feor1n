import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Aperture, ArrowUp, Hand, RotateCw } from 'lucide-react';
import { useBootstrap } from '../../context/BootstrapContext';
import { dayNumber } from '../../lib/time';
import small from '../../assets/tides/medusa-small.webp';
import large from '../../assets/tides/medusa.webp';
import { bringToLife } from './shoal';
import './blue.css';

const Keepsake = lazy(() => import('./Keepsake'));

function BlueType() {
  return (
    <svg className="blue-type" viewBox="0 0 932 246" aria-hidden="true" fill="currentColor">
      <path fillRule="evenodd" d="M0 4H137C188 4 216 26 216 66C216 91 202 107 181 116C210 121 227 141 227 172C227 217 194 242 143 242H0ZM65 56V95H121C140 95 149 88 149 75S139 56 121 56ZM65 144V190H129Q160 190 160 166Q160 144 129 144Z" />
      <path d="M244 4H310V184H436V242H244Z" />
      <path d="M449 4H515V137C515 168 530 185 564 185C598 185 613 168 613 137V4H679V141C679 207 638 246 564 246S449 207 449 141Z" />
      <path d="M702 4H929V59H768V95H908V149H768V187H932V242H702Z" />
    </svg>
  );
}

export default function BlueHour({ today }: { today: string }) {
  const field = useRef<HTMLButtonElement>(null);
  const water = useRef<HTMLCanvasElement>(null);
  const light = useRef<HTMLCanvasElement>(null);
  const { data } = useBootstrap();
  const [open, setOpen] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState(false);

  useEffect(() => {
    let disposed = false;
    let stop: (() => void) | undefined;
    const image = new Image();
    const slim = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
      || Math.min(innerWidth * .9, innerHeight * .62) * devicePixelRatio <= 730;
    image.src = slim ? small : large;
    image.decode().then(() => {
      if (!disposed) stop = bringToLife(field.current!, water.current!, light.current!, image);
    }).catch(() => { if (!disposed) setError(true); });
    return () => { disposed = true; stop?.(); };
  }, [attempt]);

  return (
    <div className="blue-scene">
      <button type="button" ref={field} className="blue-field" aria-label="轻点海面，放一只小水母">
        <canvas ref={water} className="blue-sea" aria-hidden="true" />
        <BlueType />
        <canvas ref={light} className="blue-lights" aria-hidden="true" />
        <span className="ink-title" aria-hidden="true">Hour</span>
      </button>
      <div className="blue-top">
        <h2 id="blue-title">06 &nbsp; / &nbsp; 浮光</h2>
        <a href="#cover" className="chapter-link">回到封面 <ArrowUp /></a>
      </div>
      {error && <button type="button" className="blue-retry cast-button" onClick={() => {
        setError(false);
        setAttempt(n => n + 1);
      }}><RotateCw />重新点亮</button>}
      <div className="blue-base">
        <div>
          <p>原来海底，<br />也有月亮。</p>
          <small><Hand />轻点海面，放一只水母</small>
        </div>
        <button type="button" className="cast-button" aria-haspopup="dialog" onClick={() => setOpen(true)}>
          <Aperture />印一张浮光
        </button>
      </div>
      {open && data && <Suspense fallback={<span className="cast-loading" role="status">正在准备票根…</span>}>
        <Keepsake key={today} site={data.site} date={today} day={dayNumber(data.site.loveStartedAt, today)}
          startEdition={3} onClose={() => setOpen(false)} />
      </Suspense>}
    </div>
  );
}

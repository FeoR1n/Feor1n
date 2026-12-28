import { useEffect, useRef, useState } from 'react';
import { ArrowDown, Plus } from 'lucide-react';
import { dayNumber, formatDate } from '../../lib/time';
import type { BootstrapData } from '../../lib/types';
import { SeaLetter } from './SeaLetter';

type OrbitProps = Pick<BootstrapData, 'site' | 'me' | 'today'> & { message?: string };

export function Orbit({ site, me, today, message }: OrbitProps) {
  const stage = useRef<HTMLElement>(null);
  const [met, setMet] = useState(false);
  const loveDay = dayNumber(site.loveStartedAt, today);
  const since = met ? site.metStartedAt : site.loveStartedAt;
  const days = dayNumber(since, today);
  const count = String(days);
  const canSwitch = site.metStartedAt.slice(0, 10) !== site.loveStartedAt.slice(0, 10);
  const partner = me.isOwner ? (me.role === 'boy' ? site.girlName : site.boyName) : undefined;

  useEffect(() => {
    const node = stage.current!;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const ring = node.querySelector<HTMLElement>('.orbital-path')!;
    let frame = 0;
    const track = (e: PointerEvent) => {
      if (motion.matches || e.pointerType === 'touch' || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        ring.style.setProperty('--tilt', (e.clientX / innerWidth - .5) * 13 + 'deg');
        ring.style.setProperty('--rise', (e.clientY / innerHeight - .5) * 14 + 'px');
      });
    };
    node.addEventListener('pointermove', track, { passive: true });
    const observer = new IntersectionObserver(([entry]) => {
      node.toggleAttribute('data-outside', !entry.isIntersecting);
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      node.removeEventListener('pointermove', track);
      cancelAnimationFrame(frame);
    };
  }, []);

  const start = useRef(0);
  const changeDay = () => {
    setMet(n => !n);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    stage.current?.querySelector('.orbital-path')?.animate(
      [{ transform: 'rotate(0) scale(1)' }, { transform: 'rotate(38deg) scale(1.11)', offset: .42 },
        { transform: 'rotate(180deg) scale(1)' }],
      { duration: 850, easing: 'cubic-bezier(.28,.75,.12,1)' },
    );
  };
  return (
    <section id="cover" className="journal-cover" data-scene ref={stage} aria-labelledby="journal-title">
      <div className="orbit-world" aria-hidden="true" />
      <shore-lights aria-hidden="true" />
      <div className="orbital-path" aria-hidden="true">
        <span className="orbital-arc" />
        <i /><i />
      </div>
      <div className="orbit-center">
        <h1 id="journal-title"><span>{site.boyName}</span>
          <svg viewBox="0 0 22 22" aria-hidden="true"><path d="M11 0Q12 10 22 11Q12 12 11 22Q10 12 0 11Q10 10 11 0"/></svg>
          <span>{site.girlName}</span>
        </h1>
        <button type="button" className="orbit-date" disabled={!canSwitch}
          aria-label={`${met ? '认识' : '在一起'}第 ${days} 天${canSwitch ? '，切换纪念日' : ''}`}
          onPointerDown={e => { start.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerUp={e => {
            if (canSwitch && Math.abs(e.clientX - start.current) > 32) changeDay();
          }}
          onClick={e => {
            if (!e.detail || Math.abs(e.clientX - start.current) <= 32) changeDay();
          }}>
          <span aria-hidden="true" key={String(met)} className="orbit-digits" data-length={Math.min(count.length, 5)}>
            {count.split('').map((value, i) => <span key={i}>{value}</span>)}
          </span>
          <span className="orbit-since">{met ? '相识' : '相恋'} <small lang="en">{met ? 'Since we met' : 'Days together'}</small></span>
        </button>
        {canSwitch && <div className="orbit-toggle" aria-hidden="true"><i data-active={!met} /><i data-active={met} /></div>}
      </div>
      <div className="orbit-side start"><Plus /><time>{formatDate(since)}</time></div>
      <div className="orbit-side end"><time>{formatDate(today)}</time><Plus /></div>
      <div className="orbit-controls">
        <button type="button" className="shore-audio" aria-pressed="false" aria-label="海浪声">
          <i aria-hidden="true"><b /><b /><b /><b /><b /></i><span>听海</span>
        </button>
        <a href="#tide" className="cover-action"><ArrowDown />往下读</a>
        <SeaLetter today={today} day={loveDay} message={message} partner={partner} />
      </div>
    </section>
  );
}

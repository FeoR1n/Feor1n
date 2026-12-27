import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../features/motion/useReducedMotion';
import tern from '../../assets/tides/tern.webp';
import saturn from '../../assets/tides/saturn.webp';
import './edition.css';

export function Edition({ motif }: { motif: 'tide' | 'orbit' }) {
  const hero = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const tide = motif === 'tide';

  useEffect(() => {
    const node = hero.current!;
    if (reduced) {
      node.style.removeProperty('--page-turn');
      return;
    }
    let height = node.offsetHeight;
    let frame = 0;
    let last = -1;
    const update = () => {
      frame = 0;
      const value = Math.max(0, Math.min(1, scrollY / (height || 1)));
      if (value !== last) node.style.setProperty('--page-turn', value.toFixed(3));
      last = value;
    };
    const scroll = () => {
      if (!frame && (last !== 1 || scrollY < height)) frame = requestAnimationFrame(update);
    };
    const resize = () => { height = node.offsetHeight; scroll(); };
    update();
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('resize', resize);
    };
  }, [reduced]);

  return (
    <div ref={hero} aria-hidden="true" className={'edition-cover edition-' + motif}>
      <div className="edition-sky" />
      <div className="edition-art">
        <div className="edition-block">{tide ? 'TIDAL' : 'ORBIT'}</div>
        <img alt="" src={tide ? tern : saturn} width="680" height="453" decoding="async" />
        <span>{tide ? 'Notes' : 'Days'}</span>
      </div>
    </div>
  );
}

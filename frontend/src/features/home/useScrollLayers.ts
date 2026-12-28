import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

// A browser may restore the native scroll offset before the journal and
// album rows have arrived. Retain just the most recent in-app reading place.
let lastPage: { key: string; y: number } | undefined;

function useReadingPlace(ready: boolean) {
  const { key, state } = useLocation();
  const navigation = useNavigationType();
  // A scanned ticket can lead straight to a scene. Wait for the rows above it
  // to settle, but don't interrupt a visitor who has already started reading.
  const chapter = navigation === 'REPLACE' && ['duet', 'tide', 'watch', 'blue'].includes(state?.chapter)
    ? state.chapter : 0;
  const pending = useRef<number | string>(navigation === 'POP' && lastPage?.key === key ? lastPage.y : chapter);
  useLayoutEffect(() => {
    const cancel = () => { pending.current = 0; };
    if (pending.current) {
      window.addEventListener('wheel', cancel, { passive: true, once: true });
      window.addEventListener('pointerdown', cancel, { passive: true, once: true });
      window.addEventListener('keydown', cancel, { once: true });
    }
    return () => {
      lastPage = { key, y: window.scrollY };
      window.removeEventListener('wheel', cancel);
      window.removeEventListener('pointerdown', cancel);
      window.removeEventListener('keydown', cancel);
    };
  }, [key]);
  useLayoutEffect(() => {
    if (ready && pending.current) {
      if (typeof pending.current === 'string') {
        document.getElementById(pending.current)?.scrollIntoView({ block: 'center', behavior: 'instant' });
      } else {
        window.scrollTo({ top: pending.current, behavior: 'instant' });
      }
      pending.current = 0;
    }
  }, [ready]);
}

// Native scroll and links stay in charge. Only the small number of visible
// layers change, with no React renders or layout reads during a scroll.
export function useScrollLayers(journalReady: boolean, albumsReady: boolean) {
  const root = useRef<HTMLDivElement>(null);
  useReadingPlace(journalReady && albumsReady);

  useEffect(() => {
    const book = root.current;
    if (!book) return;
    const shell = book.closest<HTMLElement>('.app-shell');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const layers = Array.from(book.querySelectorAll<HTMLElement>('[data-scene]'), node => ({
      node, top: 0, height: 0, previous: NaN, prepared: false, visible: false,
    }));
    const print = book.querySelector<HTMLElement>('.print-chapter');
    let paperStart = 0, paperEnd = 0, viewport = 0;
    let frame = 0;
    let remeasure = true;
    let lastY = Math.max(0, window.scrollY);

    function update() {
      frame = 0;
      const y = Math.max(0, window.scrollY);
      if (remeasure) {
        viewport = document.documentElement.clientHeight;
        for (const layer of layers) {
          const rect = layer.node.getBoundingClientRect();
          layer.top = rect.top + window.scrollY;
          layer.height = rect.height;
          layer.previous = NaN;
        }
        if (print) {
          const rect = print.getBoundingClientRect();
          paperStart = rect.top + window.scrollY;
          paperEnd = paperStart + rect.height;
        }
        remeasure = false;
      }
      if (Math.abs(lastY - y) > 8 || y < 100) {
        shell?.classList.toggle('reading', y > 125 && lastY < y);
        lastY = y;
      }
      shell?.classList.toggle('paper-top', y + 45 >= paperStart && y + 45 < paperEnd);
      shell?.classList.toggle('paper-bottom', y + viewport - 32 >= paperStart && y + viewport - 32 < paperEnd);
      for (const layer of layers) {
        const { node, top, height } = layer;
        const offset = y + viewport - top;
        const inside = offset > 0 && offset < height + viewport;
        if (inside !== layer.visible) {
          node.toggleAttribute('data-visible', inside);
          layer.visible = inside;
        }
        // Leave the first screen's bandwidth entirely to the eclipse.
        // The empty album sleeve can already be visible when covers arrive.
        // Recheck newly inserted images whenever a data source settles.
        const nearby = offset > -Math.min(viewport * .55, 510) && offset < height + viewport + 180;
        if (!layer.prepared && nearby && (node.id !== 'tide' || y > 0)) {
          layer.prepared = true;
          node.setAttribute('data-ready', '');
          for (const image of node.querySelectorAll<HTMLImageElement>('img[data-src]:not([src])')) {
            if (image.dataset.srcset) image.srcset = image.dataset.srcset;
            image.src = image.dataset.src!;
          }
        }
        if (reduced.matches) {
          if (node.style.getPropertyValue('--drift')) node.style.removeProperty('--drift');
          continue;
        }
        const position = Math.max(-1, Math.min(1, 2 * offset / (height + viewport) - 1));
        if (position === layer.previous) continue;
        layer.previous = position;
        node.style.setProperty('--drift', position.toFixed(4));
      }
    }
    const scroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    const measure = () => { remeasure = true; scroll(); };
    const observer = window.ResizeObserver && new ResizeObserver(measure);
    observer?.observe(book);
    layers.forEach(({ node }) => observer?.observe(node));
    update();
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('resize', measure);
    reduced.addEventListener('change', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('resize', measure);
      reduced.removeEventListener('change', measure);
      cancelAnimationFrame(frame);
      shell?.classList.remove('paper-top', 'paper-bottom', 'reading');
    };
  }, [journalReady, albumsReady]);

  return root;
}

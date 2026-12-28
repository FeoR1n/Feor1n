import { useEffect, useRef, useState } from 'react';
import type { Negative } from './paper';

export const samples: Negative[] = ['11', '09', '01', '08', '12', '07', '02', '03', '04', '05', '06', '10']
  .map(id => ({ url: '/gallery-samples/sample-' + id + '.webp', thumb: '/gallery-samples/sample-' + id + '-thumb.webp' }));

function release(canvas: HTMLCanvasElement) {
  canvas.width = canvas.height = 0;
}

// Decode one photograph at a time. Freeze a frame at print resolution to
// keep large phone originals out of subsequent drags and animated previews.
async function decode(src: string, signal: AbortSignal) {
  const url = new URL(src, location.href);
  if (!['https:', 'http:', 'blob:'].includes(url.protocol)) throw new Error();
  const img = new Image();
  if (url.origin !== location.origin) img.crossOrigin = 'anonymous';
  img.decoding = 'async';
  img.referrerPolicy = 'no-referrer';
  const stop = () => img.removeAttribute('src');
  signal.addEventListener('abort', stop, { once: true });
  try {
    img.src = url.href;
    await img.decode();
    if (signal.aborted) throw new Error();
    const w = img.naturalWidth, h = img.naturalHeight;
    if (!w || !h) throw new Error();
    const scale = Math.min(1, 2800 / Math.max(w, h), Math.sqrt(3_700_000 / (w * h)));
    const frame = document.createElement('canvas');
    frame.width = Math.max(1, Math.round(w * scale));
    frame.height = Math.max(1, Math.round(h * scale));
    const ctx = frame.getContext('2d', { alpha: false });
    if (!ctx) throw new Error();
    ctx.fillStyle = '#fff8ee';
    ctx.fillRect(0, 0, frame.width, frame.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, frame.width, frame.height);
    return frame;
  } finally {
    signal.removeEventListener('abort', stop);
    stop();
  }
}

type Result = { key: string; images?: HTMLCanvasElement[]; error?: number };

export function useNegatives(shots: Negative[]) {
  const cache = useRef(new Map<string, HTMLCanvasElement>());
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify(shots.map(p => p.url));
  const [result, setResult] = useState<Result>();
  useEffect(() => {
    const entries = cache.current;
    return () => {
      for (const picture of entries.values()) release(picture);
      entries.clear();
    };
  }, []);
  useEffect(() => {
    const urls: string[] = JSON.parse(key);
    const controller = new AbortController();
    const { signal } = controller;
    const entries = cache.current;
    for (const [url, negative] of entries) {
      if (!urls.includes(url)) { release(negative); entries.delete(url); }
    }
    setResult(undefined);
    async function open() {
      const images: HTMLCanvasElement[] = [];
      for (const url of urls) {
        let negative = entries.get(url);
        if (!negative) {
          try {
            negative = await decode(url, signal);
            if (signal.aborted) { release(negative); return; }
            entries.set(url, negative);
          } catch {
            if (!signal.aborted) setResult({ key, error: images.length });
            return;
          }
        }
        images.push(negative);
      }
      if (!signal.aborted) setResult({ key, images });
    }
    void open();
    return () => controller.abort();
  }, [key, attempt]);

  return { ...(result?.key === key ? result : undefined), retry: () => setAttempt(n => n + 1) };
}

// Only keep object URLs for files that actually occupy a window. Remote
// thumbnails for the other choices stay lazy, even for very long albums.
export function useFileURLs(shots: Negative[]) {
  const files = useRef(new Set<string>());
  useEffect(() => {
    const registered = files.current;
    return () => {
      registered.forEach(url => URL.revokeObjectURL(url));
      registered.clear();
    };
  }, []);
  useEffect(() => {
    for (const url of files.current) {
      if (!shots.some(item => item.url === url)) {
        URL.revokeObjectURL(url);
        files.current.delete(url);
      }
    }
  }, [shots]);
  return (file: File): Negative => {
    const url = URL.createObjectURL(file);
    files.current.add(url);
    return { url };
  };
}

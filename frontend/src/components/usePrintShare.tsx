import { useMemo, useState } from 'react';
import { Share } from 'lucide-react';

export function makePrint(blob: Blob, name: string) {
  return { name, blob, url: URL.createObjectURL(blob) };
}

export type PrintImage = ReturnType<typeof makePrint>;

// Prepare the exact JPEGs shown in the preview before the tap. Waiting for
// a canvas or a fetch in the click handler can lose mobile user activation.
export function usePrintShare(label: string, first?: PrintImage, second?: PrintImage) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string>();
  const offer = useMemo(() => {
    if (!first || typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') return;
    try {
      const files = (second ? [first, second] : [first]).map(({ name, blob }) =>
        new File([blob], name, { type: blob.type }));
      if (navigator.canShare({ files })) return { files };
    } catch {
      // Browsers that only share text still have download and long press.
    }
  }, [first, second]);

  async function open() {
    if (!offer || busy) return;
    setBusy(true);
    setFailed(undefined);
    try {
      await navigator.share(offer);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setFailed(first?.url);
    } finally {
      setBusy(false);
    }
  }

  return {
    button: offer && <button className="share-print" type="button" onClick={open}
      aria-label={'分享' + label} disabled={busy} aria-busy={busy}>
      <Share aria-hidden="true" /><span>{second ? '分享两张' : '分享'}</span>
    </button>,
    hint: failed && failed === first?.url ? '暂时无法分享，请先保存图片' : undefined,
  };
}

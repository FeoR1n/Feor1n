// Covers are decorative. Keep a missing picture out of the real album,
// counts and replay. A locked entry never mounts this component.
const prints = ['ordinary', 'rail', 'supper', 'cake'] as const;

export function JournalCover({ src, id, load = 'lazy' }: {
  src?: string | null;
  id: number;
  load?: 'scene' | 'lazy' | 'eager';
}) {
  const art = '/assets/journal/' + prints[Math.abs(id) % prints.length] + '-thumb.webp';
  const source = src || art;
  const scene = load === 'scene';
  return (
    <img key={source} alt="" decoding="async" draggable={false}
      data-art={!src || undefined} data-src={scene ? source : undefined}
      src={scene ? undefined : source} loading={load === 'lazy' ? 'lazy' : undefined}
      onError={event => {
        const picture = event.currentTarget;
        if (picture.dataset.art) {
          picture.hidden = true;
          return;
        }
        picture.dataset.art = 'true';
        picture.src = art;
      }} />
  );
}

import { useLayoutEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import type { Frame } from './ReplayImage';

// A bookmark belongs to one history entry. Keep the id in memory only.
// On return, locate it in the freshly authorized list, which may have
// changed order, lost a cover, or become private while we were reading.
let place: { key: string; id: number; spatial: boolean } | undefined;

export function useReplayView() {
  const { key } = useLocation();
  return useState(() => place?.key === key && place.spatial);
}

export function useReplayFrame(photos: Frame[], spatial: boolean) {
  const { key } = useLocation();
  const [start] = useState(() => {
    if (place?.key !== key) return 0;
    const { id } = place;
    return Math.max(0, photos.findIndex(item => item.id === id));
  });
  const [current, setCurrent] = useState(start);
  const id = photos[current].id;
  useLayoutEffect(() => {
    place = { key, id, spatial };
  }, [key, id, spatial]);
  return { start, current, setCurrent };
}

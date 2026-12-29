export const chapters = [
  ['cover', '00', '日食', 'Eclipse'],
  ['tide', '01', '潮汐', 'Tidal notes'],
  ['recent', '＋', '最近几页', 'Journal'],
  ['prints', '02', '相册', 'Still frames'],
  ['almanac', '03', '纪念日', 'Orbit'],
  ['watch', '04', '夜航', 'Night signal'],
  ['duet', '05', '双人舞', 'Two of us'],
  ['blue', '06', '浮光', 'Blue hour'],
  ['yours', '07', '落款', 'Yours,'],
] as const;

type Chapter = typeof chapters[number][0];

export function sectionFor(pathname: string) {
  switch (pathname.split('/')[1]) {
    case 'moments': return 'recent';
    case 'gallery': return 'prints';
    case 'anniversaries': return 'almanac';
    default: return undefined;
  }
}

export function isChapter(id: unknown): id is Chapter {
  return chapters.some(([key]) => key === id);
}

export function visitChapter(id: Chapter) {
  const el = document.getElementById(id);
  if (!el) return;
  // Sticky scenes are composed for the middle of the hold. Text chapters
  // start with a heading and can be many screens long.
  const middle = id === 'tide' || id === 'watch' || id === 'duet' || id === 'blue';
  el.scrollIntoView({ block: middle ? 'center' : 'start', behavior: 'instant' });
  el.tabIndex = -1;
  el.focus({ preventScroll: true });
}

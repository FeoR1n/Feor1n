import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { chapters, sectionFor } from '../../features/home/chapterNav';
import atlas from '../../assets/tides/atlas.webp';
import './nextChapter.css';

const turns = {
  recent: ['prints', '还有些光，留在了照片里。'],
  prints: ['almanac', '翻到背面，读一读那些日期。'],
  almanac: ['watch', '等天黑，去看那盏灯。'],
} as const;

// Each spread can be read on its own or joined back to the voyage.
// Use the index contact sheet only when this link comes into view.
export function NextChapter() {
  const { pathname } = useLocation();
  const section = sectionFor(pathname);
  if (!section) return null;
  const [id, text] = turns[section];
  const image = chapters.findIndex(([key]) => key === id);
  const [, no, title, type] = chapters[image];
  return (
    <nav className="next-chapter" aria-label="接着读">
      <Link to={'/?chapter=' + id}>
        <span className="next-stamp" aria-hidden="true">
          <span><img loading="lazy" decoding="async" src={atlas} alt="" width="174" height="896"
            style={{ top: -100 * image + '%' }} /></span>
          <svg viewBox="0 0 108 56" fill="none" stroke="currentColor">
            <circle cx="79" cy="28" r="25" /><circle cx="79" cy="28" r="20" />
            <path d="M72 24h14m-7-7v14M67 35q6-5 12 0t12 0M0 21q6-6 12 0t12 0 12 0 12 0M0 28q6-6 12 0t12 0 12 0 12 0M0 35q6-6 12 0t12 0 12 0 12 0"/>
          </svg>
        </span>
        <span className="next-copy">
          <small>下一章 &nbsp; {no} &nbsp; / &nbsp; {title}</small>
          <em aria-hidden="true" lang="en">{type}</em>
          <span>{text}</span>
        </span>
        <span className="next-arrow"><ArrowUpRight /></span>
      </Link>
    </nav>
  );
}

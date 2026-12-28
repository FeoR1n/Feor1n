import { Link } from 'react-router-dom';
import { ArrowUpRight, LockKeyhole, MapPin, MessageCircle } from 'lucide-react';
import { formatDate } from '../../lib/time';
import { JournalCover } from '../../components/JournalCover';
import type { MomentCard } from '../../lib/types';

export function MomentList({ moments }: { moments: MomentCard[] }) {
  return (
    <ol className="archive-list">
      {moments.map(item => (
        <li key={item.id} data-reveal>
          <Link className="archive-row" to={`/moments/${item.slug}`} state={{ fromArchive: true }}>
            <span className="archive-thumb">
              {item.isLocked ? <LockKeyhole /> :
                <JournalCover id={item.id} src={item.coverThumb || item.coverUrl} />}
            </span>
            <span className="archive-text">
              <span className="archive-date">
                <time>{formatDate(item.momentDate)}</time>
                {item.location && <span className="archive-location"><MapPin /><span>{item.location}</span></span>}
                {!!item.commentCount && !item.isLocked && <span><MessageCircle />{item.commentCount}</span>}
              </span>
              <span className="archive-title">{item.title}</span>
              <span className="archive-summary">{item.isLocked ? '输入密码后可查看' : item.excerpt}</span>
            </span>
            <ArrowUpRight className="archive-go" />
          </Link>
        </li>
      ))}
    </ol>
  );
}

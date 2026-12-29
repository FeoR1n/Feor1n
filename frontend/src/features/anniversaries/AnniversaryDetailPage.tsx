// 纪念日故事页：文章式详情，保留 storyHtml / note / 前后导航与动态天数状态。

import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowUpRight, ArrowLeft, CalendarHeart, PenLine } from 'lucide-react';
import { useBootstrap } from '../../context/BootstrapContext';
import moon from '../../assets/tides/moon.webp';
import { api } from '../../lib/api';
import { formatDateLong } from '../../lib/time';
import type { AnniversaryDetailData } from '../../lib/types';
import ArticleBody from '../../components/ArticleBody';
import { DayButton } from '../day/DayButton';
import { TicketButton } from '../../components/TicketButton';
import { EmptyState, ErrorState, LoadingLine, MetaLine } from '../../components/editorial';
import '../moments/detail.css';

export default function AnniversaryDetailPage() {
  const owner = useBootstrap().data?.me.isOwner;
  const { id = '' } = useParams();
  const [data, setData] = useState<AnniversaryDetailData | null>(null);
  const [missing, setMissing] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const numeric = Number(id);
    if (!Number.isFinite(numeric)) {
      setMissing(true);
      return;
    }
    setData(null);
    setFailed(false);
    setMissing(false);
    void api
      .anniversary(numeric)
      .then(setData)
      .catch((err) => {
        if (err instanceof Error && 'status' in err && (err as { status: number }).status === 404) {
          setMissing(true);
        } else {
          setFailed(true);
        }
      });
  }, [id]);

  if (missing) {
    return (
      <div className="shell detail-shell">
        <EmptyState icon={CalendarHeart}
          title="找不到这个纪念日"
          action={{ to: '/anniversaries', label: '回到纪念日' }}
        />
      </div>
    );
  }

  if (failed) {
    return (
      <div className="shell detail-shell">
        <ErrorState description="暂时无法读取纪念日。" onRetry={() => window.location.reload()} />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="shell detail-shell">
        <LoadingLine label="正在加载纪念日…" />
      </div>
    );
  }

  const item = data.item;
  const future = item.nextDate !== null && item.daysUntil !== null;
  const days = future ? item.daysUntil : Math.max(0, item.dayNumber - 1);

  return (
    <article className="article calendar-story">
      <div className="shell detail-shell">
        <div className="article__tools">
          <Link to="/anniversaries" className="article__back text-link"><ArrowLeft /> 纪念日</Link>
          <TicketButton date={item.originalDate} />
          {owner && <a className="text-link" href={'/admin/anniversaries/edit/' + item.id}><PenLine /> 编辑</a>}
        </div>

        <header className="article__head">
          <p className="eyebrow">{item.kindName}</p>
          <h1 className="display-xl" data-reveal>
            {item.title}
          </h1>
          <MetaLine
            items={[
              <DayButton date={item.originalDate}>{formatDateLong(item.originalDate)} <ArrowUpRight /></DayButton>,
              item.lunarDate ? `农历 ${item.lunarDate}` : null,
              item.repeatYearly ? '每年重复' : null,
              item.isPrivate ? '私密' : null,
              `${item.authorName}`,
            ]}
          />
          <div className="day-orbit">
            <div className="day-eclipse" aria-hidden="true">
              <img src={moon} width="800" height="800" alt="" decoding="async" />
              <i /><i />
            </div>
            <span aria-hidden="true" className="day-lettering">Orbit</span>
            <p className="article__status">
              <span>{item.isToday ? '就是今天' : future ? '还有' : '已过去'}</span>
              {!item.isToday && <span><strong>{days}</strong> 天</span>}
            </p>
          </div>
        </header>
      </div>

      {(data.storyHtml || item.note) && <div className="shell detail-shell article__body-wrap">
        {data.storyHtml
          ? <ArticleBody title={item.title} html={data.storyHtml} group={`anniversary-${item.id}`} />
          : <div className="article-body"><p>{item.note}</p></div>}
      </div>}

      {(data.previous || data.next) && <nav className="shell detail-shell article-nav" aria-label="纪念日导航">
        <div className="article-nav__item">
          {data.previous ? (
            <Link to={`/anniversaries/${data.previous.id}`}>
              <span className="meta">← 上一个</span>
              <span className="article-nav__title">{data.previous.title}</span>
            </Link>
          ) : (
            null
          )}
        </div>
        <div className="article-nav__item article-nav__item--next">
          {data.next ? (
            <Link to={`/anniversaries/${data.next.id}`}>
              <span className="meta">下一个 →</span>
              <span className="article-nav__title">{data.next.title}</span>
            </Link>
          ) : (
            null
          )}
        </div>
      </nav>}

      <div className="shell detail-shell" style={{ paddingTop: 48, textAlign: 'center' }}>
        <Link to="/anniversaries" className="text-link">
          返回纪念日
        </Link>
      </div>
    </article>
  );
}

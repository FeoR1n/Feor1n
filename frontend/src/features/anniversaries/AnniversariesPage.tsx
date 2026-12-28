import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarHeart, ChevronRight, LockKeyhole, Plus } from 'lucide-react';
import { anniversaryList, anniversaryMonth } from '../../lib/api';
import { useBootstrap } from '../../context/BootstrapContext';
import { formatDate } from '../../lib/time';
import { Edition } from '../../components/editorial/Edition';
import { EmptyState, ErrorState, LoadingLine, PageIntro } from '../../components/editorial';
import type { AnniversaryCounts, AnniversaryList, AnniversaryMonth } from '../../lib/types';
import './anniversaries.css';

const MonthGrid = lazy(() => import('./MonthGrid').catch(() => ({
  default: () => <ErrorState description="月历暂时无法打开。" onRetry={() => location.reload()} />,
})));

const views = [
  ['timeline', '时间轴'],
  ['upcoming', '即将到来'],
  ['calendar', '月历'],
] as const;

export default function AnniversariesPage() {
  const { data } = useBootstrap();
  const [counts, setCounts] = useState<AnniversaryCounts | null>(null);
  const [params, setParams] = useSearchParams();
  const tab = views.find(([key]) => key === params.get('view'))?.[0] ?? 'timeline';
  return (
    <div className="anniversaries-page shell">
      <PageIntro art={<Edition motif="orbit" />} title="纪念日"
        meta={counts ? [
          `${counts.totalCount} 个纪念日`,
          counts.privateCount > 0 && `${counts.privateCount} 个私密`,
        ] : []}
        actions={data?.me.isOwner &&
          <a className="btn btn--solid" href="/admin/anniversaries/edit"><Plus />添加纪念日</a>}
      />
      <div className="anniv-tabs" role="group" aria-label="纪念日视图">
        {views.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={tab === key}
            onClick={() => setParams({ view: key }, { replace: true })}>{label}</button>
        ))}
      </div>
      {tab === 'calendar'
        ? <CalendarPanel onCounts={setCounts} />
        : <DayList key={tab} upcoming={tab === 'upcoming'} onCounts={setCounts} />}
    </div>
  );
}

type PanelProps = { onCounts: (counts: AnniversaryCounts) => void };

function DayList({ upcoming, onCounts }: PanelProps & { upcoming: boolean }) {
  const [data, setData] = useState<AnniversaryList | null>(null);
  const [skip, setSkip] = useState(0);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    setFailed(false);
    void anniversaryList(upcoming ? 'upcoming' : 'timeline', skip, signal)
      .then(payload => {
        if (signal.aborted) return;
        const { totalCount, privateCount } = payload;
        onCounts({ totalCount, privateCount });
        setData(prev => skip && prev ? { ...payload, items: [...prev.items, ...payload.items] } : payload);
      })
      .catch(() => { if (!signal.aborted) setFailed(true); })
      .finally(() => { if (!signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [skip, upcoming, retry, onCounts]);

  return (
    <>
      {data && (data.items.length === 0
        ? <EmptyState icon={CalendarHeart} title={upcoming ? '近期没有纪念日' : '还没有纪念日'}
            description={upcoming ? '每年重复的纪念日会按倒计时排列。' : undefined} />
        : <ol className={upcoming ? 'upcoming' : 'timeline'}>
          {data.items.map(item => (
            <li key={item.id} data-reveal>
              <Link to={`/anniversaries/${item.id}`} className="day-entry">
                <div className="day-stamp">
                  {upcoming ? (
                    <><strong>{item.isToday ? '今天' : item.daysUntil}</strong>{!item.isToday && '天后'}</>
                  ) : (
                    <><strong>{formatDate(item.originalDate).slice(5)}</strong>{item.originalDate.slice(0, 4)}</>
                  )}
                </div>
                <div className="day-copy">
                  <h2>{item.title}</h2>
                  <p>{[item.kindName, upcoming ? formatDate(item.nextDate ?? item.originalDate) :
                    item.lunarDate, !upcoming && item.repeatYearly && '每年重复'].filter(Boolean).join(' · ')}
                    {item.isPrivate && <LockKeyhole aria-label="私密" />}
                  </p>
                </div>
                {item.coverThumb && <img src={item.coverThumb} loading="lazy" decoding="async" alt="" />}
                <ChevronRight aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ol>)}
      {failed ? <ErrorState description="暂时无法读取纪念日。" onRetry={() => setRetry(n => n + 1)} />
        : !data ? <LoadingLine /> : data.hasMore && (
          <button type="button" className="btn anniv-more" disabled={loading} onClick={() => setSkip(data.items.length)}>
            {loading ? '正在加载…' : '加载更多'}
          </button>
        )}
    </>
  );
}

type CalendarQuery = Parameters<typeof anniversaryMonth>[0];
type Direction = 'next' | 'previous';

function CalendarPanel({ onCounts }: PanelProps) {
  const [data, setData] = useState<AnniversaryMonth | null>(null);
  const [query, setQuery] = useState<CalendarQuery>({ calendar: 'solar' });
  const [selected, setSelected] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);
  const lastMonth = useRef('');
  const [direction, setDirection] = useState<Direction | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setFailed(false);
    setPending(true);
    void anniversaryMonth(query, signal).then(payload => {
      if (signal.aborted) return;
      const { cells, totalCount, privateCount } = payload;
      const first = cells.find(cell => !cell.outside)!;
      const day = cells.find(cell => !cell.outside && cell.isToday)
        ?? cells.find(cell => !cell.outside && cell.records.length > 0) ?? first;
      const before = lastMonth.current;
      setDirection(!before || first.solarDate === before ? null : first.solarDate > before ? 'next' : 'previous');
      lastMonth.current = first.solarDate;
      setSelected(day.solarDate);
      setData(payload);
      onCounts({ totalCount, privateCount });
    }).catch(() => { if (!signal.aborted) setFailed(true); })
      .finally(() => { if (!signal.aborted) setPending(false); });
    return () => controller.abort();
  }, [query, onCounts]);

  const error = failed && <ErrorState description="月历加载失败。" onRetry={() => setQuery({ ...query })} />;
  if (!data && error) return error;
  // Load the month grid and its records in parallel on the first visit.
  return <Suspense fallback={<LoadingLine />}>
    <MonthGrid data={data} selected={selected} setSelected={setSelected} setQuery={setQuery}
      pending={pending} error={error} direction={direction} />
  </Suspense>;
}

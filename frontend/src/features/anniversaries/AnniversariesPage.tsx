import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarHeart, ChevronLeft, ChevronRight, LockKeyhole, Plus } from 'lucide-react';
import { api } from '../../lib/api';
import { useBootstrap } from '../../context/BootstrapContext';
import { formatDate } from '../../lib/time';
import { EmptyState, ErrorState, LoadingLine, PageIntro } from '../../components/editorial';
import type { AnniversariesData, CalendarData, TimelineData } from '../../lib/types';
import './anniversaries.css';

const views = [
  ['timeline', '时间轴'],
  ['upcoming', '即将到来'],
  ['calendar', '月历'],
] as const;

export default function AnniversariesPage() {
  const { data } = useBootstrap();
  const [overview, setOverview] = useState<AnniversariesData | null>(null);
  const [params, setParams] = useSearchParams();
  const tab = views.find(([key]) => key === params.get('view'))?.[0] ?? 'timeline';
  useEffect(() => {
    void api.anniversaries().then(setOverview).catch(() => {});
  }, []);

  return (
    <div className="anniversaries-page shell">
      <PageIntro eyebrow="Anniversaries" title="纪念日"
        meta={overview ? [
          `${overview.items.length} 个纪念日`,
          overview.privateCount > 0 && `${overview.privateCount} 个私密`,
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
      {tab === 'calendar' ? <CalendarPanel /> : <DayList key={tab} upcoming={tab === 'upcoming'} />}
    </div>
  );
}

function DayList({ upcoming }: { upcoming: boolean }) {
  const [data, setData] = useState<TimelineData | null>(null);
  const [skip, setSkip] = useState(0);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);
    void (upcoming ? api.upcoming(skip) : api.timeline(skip))
      .then(payload => {
        if (active) setData(prev => skip && prev ? { ...payload, items: [...prev.items, ...payload.items] } : payload);
      })
      .catch(() => active && setFailed(true))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [skip, upcoming, retry]);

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
                    item.lunarDate && `农历${item.lunarDate}`, !upcoming && item.repeatYearly && '每年重复'].filter(Boolean).join(' · ')}
                    {item.isPrivate && <LockKeyhole aria-label="私密" />}
                  </p>
                </div>
                {item.coverThumb && <img src={item.coverThumb} loading="lazy" alt="" />}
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

type CalendarQuery = Parameters<typeof api.calendar>[0];

function CalendarPanel() {
  const [data, setData] = useState<CalendarData | null>(null);
  const [query, setQuery] = useState<CalendarQuery>({ calendar: 'solar' });
  const [selected, setSelected] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setFailed(false);
    void api.calendar(query).then(payload => {
      if (!active) return;
      setData(payload);
      setSelected(payload.cells.find(c => c.isToday)?.solarDate ?? null);
    }).catch(() => active && setFailed(true));
    return () => { active = false; };
  }, [query]);

  if (failed) return <ErrorState description="月历加载失败。" onRetry={() => setQuery({ ...query })} />;
  if (!data) return <LoadingLine />;

  const { year, month, leap, calendar } = data;
  const selectedCell = data.cells.find(cell => cell.solarDate === selected);
  const minYear = Math.min(data.minimumYear, year);
  return (
    <section className="calendar" aria-label="月历">
      <div className="calendar-toolbar">
        <div className="switch-calendar" role="group" aria-label="历法">
          <button type="button" aria-pressed={calendar === 'solar'} onClick={() => setQuery({ calendar: 'solar' })}>公历</button>
          <button type="button" aria-pressed={calendar === 'lunar'} onClick={() => setQuery({ calendar: 'lunar' })}>农历</button>
        </div>
        <button type="button" className="text-link" onClick={() => setQuery({ calendar })}>回到今天</button>
      </div>
      <div className="calendar-nav">
        <button type="button" className="chrome-btn" aria-label="上一个月"
          onClick={() => setQuery({ calendar, ...data.previous })}><ChevronLeft /></button>
        <div>
          <select aria-label="年份" value={year}
            onChange={e => setQuery({ calendar, year: Number(e.target.value), month, leap })}>
            {Array.from({ length: data.maximumYear - minYear + 1 }, (_, index) => minYear + index).map(value => (
              <option key={value} value={value}>{value} 年</option>
            ))}
          </select>
          <select aria-label="月份" value={data.monthKey} onChange={e => {
            const [value, extra] = e.target.value.split('-');
            setQuery({ calendar, year, month: Number(value), leap: extra === 'leap' });
          }}>
            {data.months.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </div>
        <button type="button" className="chrome-btn" aria-label="下一个月"
          onClick={() => setQuery({ calendar, ...data.next })}><ChevronRight /></button>
      </div>
      <div className="calendar-grid">
        {['一', '二', '三', '四', '五', '六', '日'].map(day => <span key={day}>{day}</span>)}
        {data.cells.map(cell => (
          <button key={cell.solarDate} type="button" className={`calendar-cell${cell.outside ? ' is-outside' : ''}`}
            aria-label={`${cell.solarLabel} ${cell.lunarLabel}，${cell.records.length} 个纪念日`}
            aria-current={cell.isToday ? 'date' : undefined} aria-pressed={cell.solarDate === selected}
            onClick={() => {
              setSelected(cell.solarDate);
              requestAnimationFrame(() => {
                document.querySelector('.calendar-day')?.scrollIntoView({ block: 'nearest' });
              });
            }}>
            {cell.primary}
            <span>{cell.secondary}</span>
            {!!cell.records.length && <i aria-hidden="true" />}
          </button>
        ))}
      </div>
      {selectedCell && (
        <div className="calendar-day" aria-live="polite">
          <h3>{selectedCell.solarLabel} · {selectedCell.lunarLabel}</h3>
          {selectedCell.records.length ? selectedCell.records.map(record => (
            <Link key={record.id} to={`/anniversaries/${record.id}`}>{record.title}<ChevronRight /></Link>
          )) : <p>当天没有纪念日</p>}
        </div>
      )}
    </section>
  );
}

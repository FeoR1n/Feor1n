import { useEffect, useRef, useState, type TouchEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarHeart, ChevronLeft, ChevronRight, LockKeyhole, Plus } from 'lucide-react';
import { anniversaryList, anniversaryMonth } from '../../lib/api';
import { useBootstrap } from '../../context/BootstrapContext';
import { formatDate } from '../../lib/time';
import { Edition } from '../../components/editorial/Edition';
import { TicketButton } from '../../components/TicketButton';
import { EmptyState, ErrorState, LoadingLine, PageIntro } from '../../components/editorial';
import type { AnniversaryCounts, AnniversaryList, AnniversaryMonth } from '../../lib/types';
import './anniversaries.css';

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
  const start = useRef<{ x: number; y: number } | null>(null);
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
  if (!data) return error || <LoadingLine />;

  const { year, month, leap, calendar } = data;
  const selectedCell = data.cells.find(cell => cell.solarDate === selected);
  const minYear = Math.min(data.minimumYear, year);

  function step(direction: Direction) {
    if (!data) return;
    setQuery(previous => {
      // 连按时从上一次请求的月份继续。闰月和跨年优先沿用服务端给出的顺序。
      if (previous.calendar === calendar && previous.year && previous.month) {
        const delta = direction === 'next' ? 1 : -1;
        if (calendar === 'solar') {
          const target = new Date(previous.year, previous.month - 1 + delta, 1);
          return { calendar, year: target.getFullYear(), month: target.getMonth() + 1 };
        }
        if (previous.year === year) {
          const key = `${previous.month}${previous.leap ? '-leap' : ''}`;
          const index = data.months.findIndex(item => item.value === key);
          const option = index >= 0 && data.months[index + delta];
          if (option) return monthQuery(year, option.value);
        }
      }
      return { calendar, ...data[direction] };
    });
  }

  function monthQuery(year: number, key: string) {
    const [value, extra] = key.split('-');
    return { calendar, year, month: Number(value), leap: extra === 'leap' };
  }

  function swipe(event: TouchEvent) {
    const origin = start.current;
    start.current = null;
    if (!origin || event.touches.length) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - origin.x;
    const dy = touch.clientY - origin.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 'next' : 'previous');
  }

  return (
    <section className="calendar" aria-label="月历" aria-busy={pending}>
      <div className="calendar-toolbar">
        <div className="switch-calendar" role="group" aria-label="历法">
          <button type="button" aria-pressed={calendar === 'solar'} onClick={() => setQuery({ calendar: 'solar' })}>公历</button>
          <button type="button" aria-pressed={calendar === 'lunar'} onClick={() => setQuery({ calendar: 'lunar' })}>农历</button>
        </div>
        <button type="button" className="text-link" onClick={() => setQuery({ calendar })}>回到今天</button>
      </div>
      <div className="calendar-nav">
        <button type="button" className="chrome-btn" aria-label="上一个月" onClick={() => step('previous')}><ChevronLeft /></button>
        <div>
          <select aria-label="年份" value={year} onChange={e => setQuery({ calendar, year: Number(e.target.value), month, leap })}>
            {Array.from({ length: data.maximumYear - minYear + 1 }, (_, index) => minYear + index).map(value => (
              <option key={value} value={value}>{value} 年</option>
            ))}
          </select>
          <select aria-label="月份" value={data.monthKey} onChange={e => setQuery(monthQuery(year, e.target.value))}>
            {data.months.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </div>
        <button type="button" className="chrome-btn" aria-label="下一个月" onClick={() => step('next')}><ChevronRight /></button>
      </div>
      {error}
      <div className="calendar-grid" onTouchStart={event => {
        const finger = event.touches[0];
        start.current = event.touches.length === 1 ? { x: finger.clientX, y: finger.clientY } : null;
      }} onTouchCancel={() => { start.current = null; }} onTouchEnd={swipe}>
        {['一', '二', '三', '四', '五', '六', '日'].map(day => <span key={day}>{day}</span>)}
        <div className="calendar-month" key={`${calendar}-${year}-${data.monthKey}`} data-direction={direction}>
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
      </div>
      {selectedCell && (
        <div className="calendar-day" aria-live="polite">
          <h3>{selectedCell.solarLabel} · {selectedCell.lunarLabel}</h3>
          {selectedCell.records.length ? selectedCell.records.map(record => (
            <Link key={record.id} to={`/anniversaries/${record.id}`}>{record.title}<ChevronRight /></Link>
          )) : <p>当天没有纪念日</p>}
          <TicketButton date={selectedCell.solarDate} label="印这一天的票根" />
        </div>
      )}
    </section>
  );
}

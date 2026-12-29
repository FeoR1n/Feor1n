import { useRef, type Dispatch, type ReactNode, type SetStateAction, type TouchEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { anniversaryMonth } from '../../lib/api';
import type { AnniversaryMonth } from '../../lib/types';
import { LoadingLine } from '../../components/editorial';
import { DayButton } from '../day/DayButton';
import { TicketButton } from '../../components/TicketButton';
import './month.css';

type CalendarQuery = Parameters<typeof anniversaryMonth>[0];
type Props = {
  data: AnniversaryMonth | null;
  setQuery: Dispatch<SetStateAction<CalendarQuery>>;
  selected: string | null;
  setSelected: (day: string) => void;
  direction: 'next' | 'previous' | null;
  pending: boolean;
  error: ReactNode;
};

export default function MonthGrid({ data, selected, setSelected, setQuery, pending, error, direction }: Props) {
  const start = useRef<{ x: number; y: number } | null>(null);
  if (!data) return <LoadingLine />;
  const { year, month, leap, calendar } = data;
  const selectedCell = data.cells.find(cell => cell.solarDate === selected);
  const minYear = Math.min(data.minimumYear, year);

  function step(direction: 'next' | 'previous') {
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
          <div className="cell-actions">
            <DayButton date={selectedCell.solarDate}>翻到这一天 <ArrowUpRight /></DayButton>
            <TicketButton date={selectedCell.solarDate} label="印票根" />
          </div>
        </div>
      )}
    </section>
  );
}

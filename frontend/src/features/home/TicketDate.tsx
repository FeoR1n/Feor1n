import { useState } from 'react';
import { Check, ChevronLeft } from 'lucide-react';
import type { SiteInfo } from '../../lib/types';
import { dayNumber } from '../../lib/time';

const roundDays = [100, 365, 520, 1000, 1314];
const ms = 86_400_000;
export function isCalendarDate(date: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && !date.startsWith('0000') && Number.isFinite(Date.parse(date))
    && new Date(date).toISOString().slice(0, 10) === date;
}

export function TicketDate({ site, date, today, done }: {
  site: SiteInfo; date: string; today: string; done: (date?: string) => void;
}) {
  const since = site.loveStartedAt.slice(0, 10);
  const first = site.metStartedAt.slice(0, 10);
  const [draft, setDraft] = useState(date);
  const [day, setDay] = useState(String(dayNumber(since, date) || ''));
  const choose = (iso: string) => {
    setDraft(iso);
    setDay(isCalendarDate(iso) ? String(dayNumber(since, iso) || '') : '');
  };
  // Count whole civil dates in UTC. The first day is one, including across
  // February 29, daylight savings and the date change on a travelling phone.
  const count = (n: string) => {
    setDay(n);
    const delta = Number(n) - 1;
    const stamp = Date.parse(since) + delta * ms;
    setDraft(/^\d{1,7}$/.test(n) && delta >= 0 && stamp <= Date.parse('9999-12-31')
      ? new Date(stamp).toISOString().slice(0, 10) : '');
  };
  const valid = isCalendarDate(draft);

  return (
    <form className="ticket-date" onSubmit={e => { e.preventDefault(); if (valid) done(draft); }}>
      <div className="ticket-date-top">
        <button type="button" aria-label="返回原票面" onClick={() => done()}><ChevronLeft /></button>
        <span lang="en">ADMIT TWO</span>
      </div>
      <h2 tabIndex={-1} id="keepsake-heading">想回到哪一天？</h2>
      <label>票面日期
        <input type="date" min="0001-01-01" max="9999-12-31" required value={draft}
          onChange={e => choose(e.currentTarget.value)} />
      </label>
      <div role="group" aria-label="选纪念日">
        {[[first, '初识'], [since, '相恋'], [today, '今天']].map(([iso, label]) =>
          <button key={label} type="button" aria-pressed={draft === iso} onClick={() => choose(iso)}>{label}</button>)}
      </div>
      <label>相恋天数
        <input inputMode="numeric" type="text" autoComplete="off" maxLength={7} value={day}
          placeholder={valid ? '相恋之前' : '输入天数'} onChange={e => count(e.currentTarget.value.replace(/\D/g, ''))} />
      </label>
      <div role="group" aria-label="常用天数">
        {roundDays.map(n => <button key={n} type="button" aria-pressed={Number(day) === n}
          onClick={() => count(String(n))}>{n}</button>)}
      </div>
      <p aria-live="polite">{!valid ? '请选日期，或填入从 1 开始的相恋天数' :
        day ? '在一起的第 ' + Number(day) + ' 天' : '相恋之前的日子，会印上序章 PRELUDE'}</p>
      <button className="ticket-date-done" type="submit" disabled={!valid}><Check />就这一天</button>
    </form>
  );
}

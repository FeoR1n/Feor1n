/** 与服务端 LoveTimeline.DayNumber 一致，起始日期为第 1 天。 */
export function dayNumber(start: string, date: string): number {
  const days = (Date.parse(date.slice(0, 10)) - Date.parse(start.slice(0, 10))) / 86400000;
  return Math.max(0, days + 1);
}

/** 2025-02-14 → 2025.02.14 */
export function formatDate(iso: string): string {
  const [year, month, day] = iso.slice(0, 10).split('-');
  return `${year}.${month}.${day}`;
}

/** 2025-02-14 → 2025 年 2 月 14 日 */
export function formatDateLong(iso: string): string {
  const date = new Date(iso.slice(0, 10) + 'T00:00:00');
  return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日`;
}

/** 2025-02-14 → 2 月 14 日 */
export function formatMonthDay(iso: string): string {
  const [, month, day] = iso.slice(0, 10).split('-').map(Number);
  return `${month} 月 ${day} 日`;
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

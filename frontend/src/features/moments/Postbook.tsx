import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, Download, Printer, X } from 'lucide-react';
import { api } from '../../lib/api';
import type { MomentFilter, MomentMonth } from '../../lib/types';
import { JournalCover } from '../../components/JournalCover';
import { makePrint, usePrintShare, type PrintImage } from '../../components/usePrintShare';
import './postbook.css';

const labels = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const digits = (n: number) => String(n).padStart(2, '0');
const iso = (year: number, month: number) => String(year).padStart(4, '0') + '-' + digits(month);

type Props = { filter: MomentFilter; close: () => void; select: (month: string) => void };

export default function Postbook({ filter, close, select }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [stamps, setStamps] = useState<MomentMonth[]>();
  const [failed, fail] = useState(false);
  const [retry, again] = useState(0);
  const [print, preview] = useState<PrintImage>();
  const share = usePrintShare('月份邮册', print);
  const [printing, setPrinting] = useState(false);
  const [problem, setProblem] = useState(false);
  const exposure = useRef<AbortController>();
  const [chosen, setChosen] = useState(() => Number(filter.month.slice(0, 4)));
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => { exposure.current?.abort(); el.close(); };
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    fail(false);
    setStamps(undefined);
    api.months(filter, signal).then(data => { if (!signal.aborted) setStamps(data); })
      .catch(() => { if (!signal.aborted) fail(true); });
    return () => controller.abort();
  }, [filter, retry]);

  useLayoutEffect(() => {
    dialog.current!.scrollTop = 0;
    dialog.current!.querySelector('h2')?.focus({ preventScroll: true });
    return () => { if (print) URL.revokeObjectURL(print.url); };
  }, [print]);

  const years = [...new Set(stamps?.map(s => s.year))];
  const index = Math.max(0, years.indexOf(chosen));
  const year = years[index];
  const sheet = stamps?.filter(s => s.year === year) ?? [];
  const total = sheet.reduce((n, s) => n + s.count, 0);
  const filtered = !!(filter.text || filter.photosOnly);

  function choose(value: number) {
    setProblem(false);
    setChosen(value);
  }

  function leave() {
    if (print) preview(undefined);
    else if (printing) {
      exposure.current?.abort();
      exposure.current = undefined;
      setPrinting(false);
    } else close();
  }

  async function develop() {
    if (exposure.current) return;
    const controller = new AbortController();
    exposure.current = controller;
    setProblem(false);
    setPrinting(true);
    try {
      const { printYear } = await import('./yearPrint');
      if (controller.signal.aborted) return;
      const image = await printYear(year, sheet, labels, dialog.current!, controller.signal);
      if (!controller.signal.aborted) preview(makePrint(image, '月份邮册-' + year + '.jpg'));
    } catch {
      if (!controller.signal.aborted) setProblem(true);
    } finally {
      if (exposure.current === controller) {
        exposure.current = undefined;
        if (!controller.signal.aborted) setPrinting(false);
      }
    }
  }

  return (
    <dialog ref={dialog} className="postbook" aria-labelledby="post-title"
      onKeyDown={e => {
        e.stopPropagation();
        if (e.key === 'Escape') {
          e.preventDefault();
          if (!e.repeat) leave();
        }
      }}
      onCancel={e => { if (!e.cancelable) return close(); e.preventDefault(); leave(); }}
      onClick={e => { if (e.target === e.currentTarget) leave(); }}>
      {print ? <div className="post-result">
        <header>
          <button type="button" onClick={leave}><ArrowLeft />返回邮册</button>
          <h2 tabIndex={-1} id="post-title">{year} 年</h2>
          <button type="button" onClick={close} aria-label="合上邮册"><X /></button>
        </header>
        <img src={print.url} alt={year + ' 年的月份邮册，可长按保存'} width="1500" height="2220" />
        <footer>
          <div>
            <a href={print.url} download={print.name}><Download />保存这一页</a>
            {share.button}
          </div>
          <p role="status">{share.hint ?? '1500 × 2220 JPG　·　也可以长按图片保存'}</p>
        </footer>
      </div> : <div className="post-page">
        <header className="post-title">
          <h2 tabIndex={-1} id="post-title"><em lang="en">Days</em>月份邮册</h2>
          <button type="button" aria-label="合上邮册" onClick={close} disabled={printing}><X /></button>
        </header>
        <div {...(printing ? { inert: '' } : {})}>
          {year ? <>
            <div className="post-year">
              <button type="button" aria-label="上一个有记录的年份" disabled={index === years.length - 1}
                onClick={() => choose(years[index + 1])}><ArrowLeft /></button>
              <div>
                <span>{year}{years.length > 1 && <ChevronDown />}</span>
                {years.length > 1 && <select aria-label="选择年份" value={year} onChange={e => choose(Number(e.target.value))}>
                  {years.map(y => <option key={y} value={y}>{y} 年</option>)}
                </select>}
              </div>
              <p aria-live="polite">{filtered ? '匹配' : '共'} {total} 篇</p>
              <button type="button" aria-label="下一个有记录的年份" disabled={!index}
                onClick={() => choose(years[index - 1])}><ArrowRight /></button>
            </div>
            <div className="post-sheet" key={year} role="group" aria-label={year + ' 年'}>
              {labels.map((label, i) => {
                const month = i + 1;
                const stamp = sheet.find(s => s.month === month);
                const code = iso(year, month);
                if (!stamp) return (
                  <span className="post-empty" key={label} aria-hidden="true">
                    <em>{digits(month)}</em><small lang="en">{label}</small>
                  </span>
                );
                return <button type="button" className="post-stamp" key={label} data-month={month} aria-pressed={code === filter.month}
                  aria-label={year + ' 年 ' + month + ' 月，' + stamp.count + ' 篇'} onClick={() => select(code)}
                  style={{ '--order': sheet.length - sheet.indexOf(stamp) } as CSSProperties}>
                  <span>
                    <JournalCover id={stamp.id} src={stamp.coverThumb} load="eager" />
                    <small><b>{month} 月</b>{stamp.count} 篇</small>
                  </span>
                </button>;
              })}
            </div>
          </> : <div className="post-message" role="status">
            {failed ? <><p>没能打开这册邮票。</p>
              <button type="button" onClick={() => again(n => n + 1)}>再试一次</button></>
              : !stamps ? '正在整理邮票…' : filtered ? '没有匹配的月份，试试换个条件。' : '有了第一篇手记，这里就会多一枚邮票。'}
          </div>}
          <footer>
            {filter.month ? <button type="button" className="post-clear" onClick={() => select('')}>不限月份</button>
              : <p>{year ? '点邮票，翻到那个月。' : '每月一枚，按年装订。'}</p>}
            {year ? <button type="button" className="post-print" onClick={develop}><Printer />印成一页</button>
              : <button type="button" onClick={close}>回到点滴</button>}
          </footer>
          {problem && <p role="alert" className="post-error">有封面暂时无法印制，请检查图片后重试。</p>}
        </div>
        {printing && <button type="button" className="post-busy" onClick={leave}>印制中 · 点此取消</button>}
      </div>}
    </dialog>
  );
}

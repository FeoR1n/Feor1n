import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownUp, Check, Dices, Image, PenLine, Play, Search, SlidersHorizontal, Stamp, X } from 'lucide-react';
import { useBootstrap } from '../../context/BootstrapContext';
import { Edition } from '../../components/editorial/Edition';
import { EmptyState, ErrorState, LoadingLine, PageIntro } from '../../components/editorial';
import { MomentList } from './MomentList';
import { all, useArchive } from './useArchive';
import { dayNumber } from '../../lib/time';
import type { MomentFilter } from '../../lib/types';
import './moments.css';

const DrawPage = lazy(() => import('./DrawPage').catch(() => ({
  default: ({ close }: { close: () => void }) =>
    <button type="button" className="ticket-status" onClick={close}>暂时无法翻页，请刷新后重试</button>,
})));

const Postbook = lazy(() => import('./Postbook').catch(() => ({
  default: ({ close }: { close: () => void }) =>
    <button type="button" className="ticket-status" onClick={close}>邮册暂时无法打开，请刷新后重试</button>,
})));

export default function MomentsPage() {
  const { data } = useBootstrap();
  const { rows, busy, active, filter, apply, next, error, expanded, expand, total } = useArchive();
  const [words, write] = useState(filter.text);
  const [composing, compose] = useState(false);
  const [overlay, show] = useState<'draw' | 'months'>();
  const input = useRef<HTMLInputElement>(null);
  const days = data ? dayNumber(data.site.loveStartedAt, data.today) : 0;
  const count = active ? rows?.totalCount : total;
  const options = filter.month || filter.photosOnly || filter.oldest;
  const pending = words.trim() !== filter.text;

  function change(patch: Partial<MomentFilter>) {
    apply({ ...filter, text: words.trim(), ...patch });
  }
  function reset() {
    write('');
    apply(all);
  }

  useEffect(() => {
    if (composing || !pending) return;
    const job = window.setTimeout(() => apply({ ...filter, text: words.trim() }), 300);
    return () => window.clearTimeout(job);
  }, [words, composing, filter, pending, apply]);

  return (
    <div className="moments-page shell">
      <PageIntro art={<Edition motif="tide" />} title="点滴"
        meta={[total !== undefined && '共 ' + total + ' 篇', days > 0 && '相恋 ' + days + ' 天']}
        actions={<>
          {(!!total || active) && <Link to="/replay" className="btn"><Play />照片漫游</Link>}
          {data?.me.isOwner && <a className="btn btn--solid" href="/admin/moments/edit"><PenLine />写点滴</a>}
        </>} />
      <form role="search" className="archive-filter" onSubmit={e => {
        e.preventDefault();
        if (composing) return;
        if (pending) change({});
        input.current?.blur();
      }}>
        <div className="archive-controls">
          <div className="archive-input"><Search aria-hidden="true" />
            <input ref={input} type="search" aria-label="搜索点滴" autoComplete="off" enterKeyHint="search"
              placeholder="搜文字、地点、心情" maxLength={80} value={words}
              onCompositionStart={() => compose(true)} onCompositionEnd={e => { compose(false); write(e.currentTarget.value); }}
              onChange={e => write(e.currentTarget.value)} />
            {words && <button type="button" aria-label="清除关键词"
              onClick={() => { write(''); change({ text: '' }); input.current?.focus(); }}><X /></button>}
          </div>
          <button type="button" className="archive-switch" aria-label="筛选点滴" aria-controls="archive-options"
            aria-expanded={expanded} data-set={!!options} onClick={() => expand(!expanded)}><SlidersHorizontal /></button>
          <button type="button" className="archive-draw" aria-haspopup="dialog" onClick={() => {
            if (pending) change({});
            show('draw');
          }}><Dices />随机翻页</button>
        </div>
        <div className="archive-options" id="archive-options" hidden={!expanded}>
          <button type="button" className="archive-calendar" aria-haspopup="dialog" aria-pressed={!!filter.month}
            aria-label={'月份邮册' + (filter.month ? '，当前' + filter.month : '')}
            onClick={() => { if (pending) change({}); show('months'); }}>
            <Stamp />{filter.month ? filter.month.replace('-', '.') : '月份邮册'}
          </button>
          <button type="button" aria-pressed={filter.photosOnly} onClick={() => change({ photosOnly: !filter.photosOnly })}>
            {filter.photosOnly ? <Check /> : <Image />}只看有图
          </button>
          <button type="button" aria-pressed={filter.oldest} onClick={() => change({ oldest: !filter.oldest })}>
            <ArrowDownUp />{filter.oldest ? '最早在前' : '最新在前'}
          </button>
        </div>
        {active && <div className="archive-hits">
          <span role="status">{busy || pending ? '正在找…' : error ? '暂时无法查找' : '找到 ' + (count ?? 0) + ' 篇'}
            {!expanded && [filter.month, filter.photosOnly && '有图', filter.oldest && '最早在前'].filter(Boolean)
              .map(label => <span key={String(label)}> · {label}</span>)}
          </span>
          <button type="button" onClick={reset}>清空筛选 <X /></button>
        </div>}
      </form>
      {rows && (rows.items.length
        ? <MomentList moments={rows.items} />
        : active ? <EmptyState icon={Search} title="没有找到这一页" description="试试另一个词，或放宽月份和照片条件。" />
          : <EmptyState title="还没有发布的点滴" description={data?.me.isOwner ? '第一页，留给今天。' : undefined} />)}
      {error ? <ErrorState description="暂时无法读取点滴。" onRetry={next} />
        : !rows ? <LoadingLine /> : rows.hasNext && (
          <div className="archive-more">
            <button type="button" className="btn" disabled={busy || pending} onClick={next}>
              {busy ? '正在加载…' : filter.oldest ? '再往后读' : '更早的点滴'}
            </button>
          </div>
        )}
      {overlay && <Suspense fallback={<span className="ticket-status" role="status">正在翻页…</span>}>
        {overlay === 'draw' ? <DrawPage filter={filter} close={() => show(undefined)} />
          : <Postbook filter={filter} close={() => show(undefined)} select={month => {
            show(undefined);
            if (filter.month !== month) change({ month });
          }} />}
      </Suspense>}
    </div>
  );
}

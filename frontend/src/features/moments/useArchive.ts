import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { api } from '../../lib/api';
import type { MomentFilter, MomentsPageData } from '../../lib/types';

export const all: MomentFilter = { text: '', month: '', photosOnly: false, oldest: false };
export const filtering = (filter: MomentFilter) =>
  !!(filter.text.trim() || filter.month || filter.photosOnly || filter.oldest);

// Retain just the reader's most recent position in this tab. On return we
// ask the server again. A locked, deleted or unpublished card is never cached.
type Place = { key: string; filter: MomentFilter; pages: number; top: number; expanded: boolean; total?: number };
let bookmark: Place | undefined;

export function useArchive() {
  const { key } = useLocation();
  const navigation = useNavigationType();
  const start = useRef(navigation === 'POP' && key === bookmark?.key ? bookmark : undefined).current;
  const [expanded, expand] = useState(start?.expanded ?? false);
  const [task, setTask] = useState({ filter: start?.filter ?? all, page: 1, through: start?.pages ?? 1 });
  const [rows, setRows] = useState<MomentsPageData>();
  const [total, setTotal] = useState(start?.total);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState(false);
  const pending = useRef(start?.top);
  const latest = useRef({ filter: task.filter, pages: 1, expanded, total });
  const { filter } = task;
  const active = filtering(filter);

  useLayoutEffect(() => {
    latest.current = { filter, pages: rows?.page ?? 1, expanded, total };
    if (rows && !busy && pending.current) {
      window.scrollTo({ top: pending.current, behavior: 'instant' });
      pending.current = undefined;
    }
  }, [filter, expanded, rows, busy, total]);

  useLayoutEffect(() => {
    const cancel = () => { pending.current = undefined; };
    if (pending.current) {
      window.addEventListener('wheel', cancel, { once: true, passive: true });
      window.addEventListener('pointerdown', cancel, { once: true, passive: true });
      window.addEventListener('keydown', cancel, { once: true });
    }
    return () => {
      bookmark = { key, ...latest.current, top: window.scrollY };
      window.removeEventListener('wheel', cancel);
      window.removeEventListener('pointerdown', cancel);
      window.removeEventListener('keydown', cancel);
    };
  }, [key]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setBusy(true);
    setError(false);
    if (task.page === 1) setRows(undefined);
    async function read() {
      for (let page = task.page; page <= task.through; page++) {
        const data = await (active ? api.find(filter, signal, page) : api.moments(page, signal));
        if (signal.aborted) return;
        if (!active) setTotal(data.totalCount);
        setRows(before => {
          if (!before || page === 1) return data;
          const ids = new Set(before.items.map(row => row.id));
          return { ...data, items: [...before.items, ...data.items.filter(item => !ids.has(item.id))] };
        });
        if (!data.hasNext) break;
      }
    }
    void read().catch(() => { if (!signal.aborted) setError(true); })
      .finally(() => { if (!signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [task, active, filter]);

  function next() {
    if (busy) return;
    const page = (rows?.page ?? 0) + 1;
    setTask({ filter, page, through: page });
  }
  const apply = useCallback((filter: MomentFilter) => {
    pending.current = undefined;
    setTask({ filter, page: 1, through: 1 });
  }, []);

  return { filter, active, rows, busy, error, apply, next, expanded, expand, total };
}

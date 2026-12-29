// 轻量 fetch 封装：统一 JSON 解析、错误提示与防伪令牌头。

import type {
  AnniversariesData,
  AnniversaryDetailData,
  BootstrapData,
  CalendarData,
  AlbumDetailData,
  AlbumListData,
  AlbumFrame,
  DayData,
  HomeData,
  HomeDates,
  MomentDetailData,
  MomentFilter,
  MomentMonth,
  MomentsPageData,
  TimelineData,
} from './types';

let antiforgeryToken = '';

export function setAntiforgeryToken(token: string) {
  antiforgeryToken = token;
}

export class ApiError extends Error {
  status: number;
  payload: { ok?: boolean; error?: string; [key: string]: unknown };

  constructor(status: number, payload: Record<string, unknown>) {
    super((payload.error as string) || `请求失败（${status}）`);
    this.status = status;
    this.payload = payload as { ok?: boolean; error?: string };
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !(init.body instanceof URLSearchParams) && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (init?.method && init.method !== 'GET' && antiforgeryToken) {
    headers.set('RequestVerificationToken', antiforgeryToken);
  }

  const response = await fetch(path, { ...init, headers, credentials: 'same-origin' });

  if (response.status === 204) {
    return undefined as T;
  }

  let payload: Record<string, unknown> = {};
  try {
    payload = (await response.json()) as Record<string, unknown>;
  } catch {
    if (response.ok) throw new ApiError(response.status, { error: '无法读取站点数据，请刷新后重试。' });
  }

  if (!response.ok) {
    // 令牌过期：刷新一次防伪令牌后重放一次请求
    if (response.status === 400 && typeof payload.error === 'string' && payload.error.includes('刷新')) {
      const token = await refreshAntiforgery();
      if (token && init) {
        headers.set('RequestVerificationToken', token);
        const retry = await fetch(path, { ...init, headers, credentials: 'same-origin' });
        if (retry.ok) {
          return (await retry.json()) as T;
        }
      }
    }
    throw new ApiError(response.status, payload);
  }

  return payload as T;
}

export async function refreshAntiforgery(): Promise<string | null> {
  try {
    const response = await fetch('/api/antiforgery', { credentials: 'same-origin' });
    const data = (await response.json()) as { token: string };
    setAntiforgeryToken(data.token);
    return data.token;
  } catch {
    return null;
  }
}

export const api = {
  bootstrap: () => request<BootstrapData>('/api/bootstrap?compact=true'),
  sendHeartbeat: async () => {
    const { token } = await request<{ token: string }>('/api/heartbeat/token');
    return request<{ accepted: number; limited: boolean }>('/api/heartbeat', {
      method: 'POST',
      body: new URLSearchParams({ _: token, 'taps[]': '0' }),
    });
  },
  day: (date: string, page: number, signal: AbortSignal) =>
    request<DayData>('/api/day?' + new URLSearchParams({ date, page: String(page) }), { signal, cache: 'no-store' }),
  homeDates: () => request<HomeDates>('/api/anniversaries?summary=true'),
  homeAlbums: () => request<AlbumListData>('/api/gallery/albums?preview=true'),
  home: () => request<HomeData>('/api/home'),
  replay: (signal: AbortSignal) => request<{
    id: number; title: string; slug: string; date: string; url: string; preview: string; thumb: string;
  }[]>('/api/replay', { signal }),
  moments: (page: number, signal?: AbortSignal) =>
    request<MomentsPageData>(`/api/moments?page=${page}`, { signal }),
  find: (filter: MomentFilter, signal: AbortSignal, page = 1, draw?: { previousId?: number }) =>
    request<MomentsPageData>('/api/moments/find', {
      method: 'POST', signal, body: JSON.stringify({
        ...filter, text: filter.text.trim(), month: filter.month ? filter.month + '-01' : null,
        page, surprise: !!draw, previousId: draw?.previousId,
      }),
    }),
  months: (filter: MomentFilter, signal: AbortSignal) =>
    request<MomentMonth[]>('/api/moments/find?months=true', {
      method: 'POST', signal, body: JSON.stringify({ text: filter.text.trim(), photosOnly: filter.photosOnly }),
    }),
  moment: (slug: string) => request<MomentDetailData>(`/api/moments/${encodeURIComponent(slug)}`),
  unlockMoment: (slug: string, password: string) =>
    request<{ ok: boolean; error?: string }>(`/api/moments/${encodeURIComponent(slug)}/unlock`, {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
  postComment: (slug: string, body: { author?: string; mail?: string; url?: string; text: string; replyTo?: number }) =>
    request<{ ok: boolean; error?: string; id?: number }>(`/api/moments/${encodeURIComponent(slug)}/comments`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  anniversaries: () => request<AnniversariesData>('/api/anniversaries'),
  anniversary: (id: number) => request<AnniversaryDetailData>(`/api/anniversaries/${id}`),
  timeline: (skip: number, take = 10) =>
    request<TimelineData>(`/api/anniversaries/timeline?skip=${skip}&take=${take}`),
  upcoming: (skip: number, take = 10) =>
    request<TimelineData>(`/api/anniversaries/upcoming?skip=${skip}&take=${take}`),
  calendar: (params: { calendar?: 'solar' | 'lunar'; year?: number; month?: number; leap?: boolean }) => {
    const query = new URLSearchParams();
    if (params.calendar) query.set('calendar', params.calendar);
    if (params.year) query.set('year', String(params.year));
    if (params.month) query.set('month', String(params.month));
    if (params.leap) query.set('leap', 'true');
    return request<CalendarData>(`/api/anniversaries/calendar?${query.toString()}`);
  },
  login: (userName: string, password: string, rememberMe: boolean) =>
    request<{ ok: boolean; error?: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ userName, password, rememberMe }),
    }),
  reel: (signal: AbortSignal) =>
    request<AlbumFrame[]>('/api/gallery/reel', { signal }),
  albums: () => request<AlbumListData>('/api/gallery/albums'),
  album: (id: number, signal?: AbortSignal) => request<AlbumDetailData>(`/api/gallery/albums/${id}`, { signal }),
  createAlbum: (body: { title: string; description?: string }) =>
    request<{ ok: boolean; id?: number; error?: string }>('/api/gallery/albums', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateAlbum: (id: number, body: { title: string; description?: string }) =>
    request<{ ok: boolean; error?: string }>(`/api/gallery/albums/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  deleteAlbum: (id: number) =>
    request<{ ok: boolean; error?: string }>(`/api/gallery/albums/${id}`, { method: 'DELETE' }),
  uploadPhoto: (id: number, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return request<{ ok: boolean; count?: number; error?: string }>(`/api/gallery/albums/${id}/photos`, {
      method: 'POST',
      body: form,
    });
  },
  updateCaption: (albumId: number, photoId: number, caption: string, originalCaption: string | null) =>
    request<{ caption: string | null }>(`/api/gallery/albums/${albumId}/photos/${photoId}`, {
      method: 'PATCH',
      body: JSON.stringify({ caption, originalCaption }),
    }),
  deletePhoto: (albumId: number, photoId: number) =>
    request<{ ok: boolean; error?: string }>(`/api/gallery/albums/${albumId}/photos/${photoId}`, {
      method: 'DELETE',
    }),
  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST', body: '{}' }),
};

export function anniversaryList(view: 'timeline' | 'upcoming', skip: number, signal: AbortSignal) {
  return request<import('./types').AnniversaryList>(
    `/api/anniversaries/${view}?compact=true&skip=${skip}`, { signal });
}

export function anniversaryMonth(params: Parameters<typeof api.calendar>[0], signal: AbortSignal) {
  const query = new URLSearchParams({ compact: 'true' });
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) query.set(key, String(value));
  }
  return request<import('./types').AnniversaryMonth>(`/api/anniversaries/calendar?${query}`, { signal });
}

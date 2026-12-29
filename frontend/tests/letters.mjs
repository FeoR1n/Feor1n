import assert from 'node:assert/strict';
import { test } from 'node:test';
import { journal, origin } from './site.mjs';

const album = { id: 1, title: '路上', photoCount: 2, cover: '/assets/journal/rail-thumb.webp', latestUpload: '2024-02-29' };
const blank = date => ({ date, notes: [], anniversaries: [], photos: [], hasMore: false });
const frame = id => ({
  albumId: 1, albumTitle: album.title, photo: {
    id, caption: '窗外 ' + id, thumb: album.cover, url: '/assets/journal/rail.webp',
    uploadedAt: '2024-02-29 20:30', uploadedOn: '2024-02-29',
  },
});

test('从邮戳进入同日，照片、手记和纪念日可互读，关闭预览仍留在原页', async t => {
  const { page, routes, errors, requested, tap } = await journal(t);
  routes['/api/gallery/albums'].albums = [album];
  await page.goto(origin + '/?chapter=prints', { waitUntil: 'networkidle' });
  assert(!requested.some(p => p === '/api/day' || p.includes('DaySheet-')));
  const calls = [];
  await page.route('**/api/day?*', async route => {
    const query = new URL(route.request().url()).searchParams;
    const date = query.get('date');
    calls.push(date);
    if (date !== '2024-02-29') return route.fulfill({ json: blank(date) });
    if (query.get('page') === '2') {
      return route.fulfill({ json: { ...blank(date), photos: [frame(1), frame(2)] } });
    }
    return route.fulfill({ json: {
      date, notes: [{ id: 1, slug: 'letter', title: '回家', coverThumb: album.cover }],
      anniversaries: [{ id: 8, title: '两周年', originalDate: '2022-01-12' }],
      photos: [frame(1)], hasMore: true,
    } });
  });
  await page.tap('.verso button');
  await page.waitForSelector('.day-photos');
  assert.deepEqual(calls, ['2024-02-29']);
  assert.match(await page.locator('.day-caption').innerText(), /2024\.02\.29\s*相恋第 2 天/);
  assert.equal(await page.getAttribute('.day-entries a:has-text("回家")', 'href'), '/moments/letter');
  assert.equal(await page.getAttribute('.day-entries a:has-text("两周年")', 'href'), '/anniversaries/8');
  await tap('继续读这一天');
  await page.waitForSelector('.day-strips button:nth-child(2)');
  assert.equal(await page.locator('.day-strips button').count(), 2);
  await page.tap('.day-strips button:nth-child(2)');
  await page.waitForSelector('.photo-high');
  await page.tap('.lightbox-flip');
  assert.equal(await page.locator('.lightbox .print-day').count(), 0);
  await page.keyboard.press('Escape');
  await page.waitForSelector('.lightbox', { state: 'hidden' });
  assert(await page.isVisible('dialog.day-dialog[open]'));
  await tap('后一天');
  await page.waitForSelector('.day-blank');
  assert.equal(await page.inputValue('.day-number input'), '2024-03-01');
  await tap('今天');
  await page.waitForSelector('.day-photos');
  await page.tap('.day-foot .ticket-button');
  await page.waitForSelector('.keepsake[open]');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.keepsake', { state: 'hidden' });
  assert(await page.isVisible('dialog.day-dialog[open]'));
  await page.touchscreen.tap(3, 300);
  await page.waitForSelector('.day-dialog', { state: 'hidden' });
  assert.deepEqual(errors, []);
});

test('切日时丢弃上次的迟到响应，出错能重试，也能从相纸背面原路返回', async t => {
  const { page, routes, errors, tap } = await journal(t);
  routes['/api/gallery/albums/1'] = { album, photos: [frame(1).photo] };
  let resume;
  const wait = new Promise(resolve => { resume = resolve; });
  let fail = true;
  await page.route('**/api/day?*', async route => {
    const date = new URL(route.request().url()).searchParams.get('date');
    if (date === '2024-02-29') {
      await wait;
      return route.fulfill({ json: { ...blank(date), photos: [frame(1)] } });
    }
    if (fail) {
      fail = false;
      return route.fulfill({ status: 503, json: {} });
    }
    return route.fulfill({ json: blank(date) });
  });
  await page.goto(origin + '/gallery/1');
  await page.locator('button[aria-label^="查看照片"]').first().tap();
  await page.waitForSelector('.photo-high');
  await page.tap('.lightbox-flip');
  await page.tap('.print-day');
  await tap('前一天');
  await page.locator('.day-more button').tap();
  await page.waitForSelector('.day-blank');
  resume();
  await page.waitForLoadState('networkidle');
  assert.equal(await page.inputValue('.day-number input'), '2024-02-28');
  assert.equal(await page.locator('.day-photos').count(), 0);
  await page.keyboard.press('Escape');
  await page.waitForSelector('.day-dialog', { state: 'hidden' });
  assert(await page.isVisible('.lightbox[data-flip=true]'));
  assert.deepEqual(errors, []);
});

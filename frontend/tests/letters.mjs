import assert from 'node:assert/strict';
import { test } from 'node:test';
import { journal, origin, mockShare, matchesDownload } from './site.mjs';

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

test('五款信纸按需加载，本机填写和导出，分享只带预览中的原文件', async t => {
  const { page, requested, errors, tap } = await journal(t);
  await mockShare(page);
  await page.goto(origin, { waitUntil: 'networkidle' });
  assert(!requested.some(p => p.includes('Reply-')));
  await tap('来信');
  await tap('写回信');
  await page.waitForSelector('.reply-page');
  assert(await page.isDisabled('.reply-confirm'));
  await tap('借一句');
  const message = '一起听海 🌊\n上次落在明信片里的那句话，\n今天说给你听。';
  await page.fill('.reply-page textarea', message);
  await page.fill('.reply-page input[aria-label="称呼"]', '纸船');
  await page.fill('.reply-page input[aria-label="落款"]', '微光');
  assert.equal(await page.getByText('换一句').count(), 0);
  for (const name of ['日食', '潮汐', '夜航', '双人舞', '浮光']) {
    await tap(name);
    assert.equal(await page.inputValue('.reply-page textarea'), message);
    await tap('预览信纸');
    const print = page.locator('.reply-finished img');
    await print.evaluate(img => img.decode());
    assert.deepEqual(await print.evaluate(img => [img.naturalWidth, img.naturalHeight]), [1440, 2024]);
    assert.equal(await page.getAttribute('.reply-finished a', 'download'), '海边的信-2024-02-29-' + name + '.jpg');
    await tap('分享信纸');
    assert(await matchesDownload(page, '.reply-finished a'));
    await page.keyboard.press('Escape');
    await page.waitForSelector('.reply-page');
  }
  await tap('收起信纸');
  await page.waitForSelector('.post-dialog[open]');
  await tap('写回信');
  assert.equal(await page.inputValue('.reply-page textarea'), message);
  await page.fill('.reply-page textarea', '晚风\n'.repeat(19));
  await tap('预览信纸');
  await page.waitForSelector('.reply-error');
  await page.fill('.reply-page textarea', '晚风\n'.repeat(10));
  await tap('预览信纸');
  assert.equal(await page.locator('.reply-finished img').evaluate(async img => {
    await img.decode();
    return img.naturalHeight;
  }), 2400);
  await tap('接着写');
  await tap('收起信纸');
  await tap('收起信件');
  assert.deepEqual(await page.evaluate(() => Object.values(localStorage).filter(v => v.includes('纸船'))), []);
  assert.deepEqual(errors, []);
});

test('从内页的目录和下一章衔接首页，相册、纪念日与夜航一一对应', async t => {
  const { page, errors, routes, tap } = await journal(t, { viewport: { width: 320, height: 568 } });
  routes['/api/gallery/albums'].albums = [album];
  routes['/api/gallery/albums/1'] = { album, photos: [frame(1).photo] };
  await page.goto(origin + '/gallery/1');
  await tap('章节目录');
  assert.equal(await page.getAttribute('.atlas [aria-current]', 'href'), '/?chapter=prints');
  await page.tap('.atlas a[href="/?chapter=watch"]');
  await page.waitForFunction(() => document.activeElement?.id === 'watch');
  await page.goto(origin + '/gallery?view=index');
  await page.tap('.next-chapter a');
  await page.waitForFunction(() => document.activeElement?.id === 'almanac');
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 320);
  assert.deepEqual(errors, []);
});

test('慢网可取消内层预览或信纸，失败不丢日期也不关闭外层', async t => {
  const { page, routes, errors } = await journal(t);
  routes['/api/gallery/albums'].albums = [album];
  routes['/api/day'] = { ...blank('2024-02-29'), photos: [frame(1)] };
  await page.goto(origin + '/?chapter=prints', { waitUntil: 'networkidle' });
  await page.tap('.verso button');
  await page.waitForSelector('.day-photos');
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  await page.route('**/assets/Reply-*.js', async route => {
    await pending;
    await route.fallback();
  });
  await page.tap('.day-foot .reply-open');
  await page.waitForSelector('.paper-wait[open]');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.paper-wait', { state: 'hidden' });
  release();
  await page.waitForLoadState('networkidle');
  assert(!await page.isVisible('.reply-page'));
  assert(await page.isVisible('.day-photos'));
  await page.route('**/assets/AlbumLightbox-*.js', route => route.abort());
  await page.tap('.day-strips button');
  await page.waitForSelector('.paper-wait[data-failed]');
  await page.tap('.paper-wait button');
  await page.waitForSelector('.paper-wait', { state: 'hidden' });
  assert.equal(await page.inputValue('.day-number input'), '2024-02-29');
  await page.tap('.day-foot .reply-open');
  await page.waitForSelector('.reply-page');
  assert.deepEqual(errors, []);
});

test('照片背面能夹进信里，切换插画不丢文字，出片不再下载照片', async t => {
  const { page, errors, routes, requested, tap } = await journal(t, { viewport: { width: 320, height: 568 } });
  const picture = frame(1).photo;
  routes['/api/gallery/albums/1'] = { album, photos: [picture] };
  await mockShare(page);
  await page.goto(origin + '/gallery/1');
  await page.locator('button[aria-label^="查看照片"]').first().tap();
  await page.locator('.photo-high').evaluate(i => i.decode());
  const loads = () => requested.filter(path => path === picture.url).length;
  const before = loads();
  await page.tap('.lightbox-flip');
  await tap('夹进信里');
  await page.waitForSelector('.paper-select button[aria-pressed=true]:has-text("相片")');
  assert.equal(await page.innerText('.reply-greeting time'), '2024.02.29');
  await tap('借一句');
  const text = await page.inputValue('.reply-page textarea');
  assert(text.includes('这张照片'));
  const checkPrint = async name => {
    await tap('预览信纸');
    await page.waitForSelector('.reply-finished img');
    assert.equal(await page.getAttribute('.reply-finished a', 'download'), '海边的信-2024-02-29-' + name + '.jpg');
  };
  await checkPrint('相片');
  const size = await page.locator('.reply-finished img').evaluate(async i => {
    await i.decode();
    return [i.naturalWidth, i.naturalHeight];
  });
  assert.equal(size[0], 1440);
  assert(size[1] >= 2024 && size[1] <= 2600);
  assert.equal(await page.evaluate(() => window.offers.length), 0);
  await tap('分享信纸');
  assert(await matchesDownload(page, '.reply-finished a'));
  await tap('接着写');
  await tap('日食');
  assert.equal(await page.inputValue('.reply-page textarea'), text);
  await checkPrint('日食');
  await page.keyboard.press('Escape');
  await tap('相片');
  await tap('收起信纸');
  assert(await page.isVisible('.lightbox[data-flip=true]'));
  await tap('夹进信里');
  assert.equal(await page.inputValue('.reply-page textarea'), text);
  await tap('收起信纸');
  assert.equal(loads(), before);
  assert.deepEqual(errors, []);
});

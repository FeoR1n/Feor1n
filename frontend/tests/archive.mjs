import assert from 'node:assert/strict';
import { test } from 'node:test';
import { journal, origin, mockShare, matchesDownload } from './site.mjs';

const cards = ['first', 'rail', 'walk'].map((name, i) => ({
  id: i + 1, slug: name, title: '海边 ' + name, excerpt: '在海边', mood: '', location: '',
  coverThumb: '/assets/journal/' + name + '-thumb.webp', momentDate: i === 2 ? '2021-06-01' : '2024-02-29',
}));
const result = items => ({ items, page: 1, totalCount: items.length, hasNext: false });

test('月份邮册按需载入，跨年选择、本地出片和翻页都保留筛选条件', async t => {
  const { page, routes, tap, errors, requested } = await journal(t, { viewport: { width: 320, height: 568 } });
  await mockShare(page);
  routes['/api/moments'] = result(cards);
  const calls = [];
  // Only the local fixture accepts these two shapes of read-only POST.
  await page.route(origin + '/api/moments/find*', async route => {
    const request = route.request();
    const uri = new URL(request.url());
    const search = request.postDataJSON();
    if (request.method() !== 'POST' || uri.pathname !== '/api/moments/find' ||
      !['', '?months=true'].includes(uri.search)) {
      errors.push('Unexpected search request');
      return route.abort();
    }
    calls.push(search);
    if (uri.search) {
      return route.fulfill({ json: [
        { year: 2024, month: 2, id: 1, count: 2, coverThumb: cards[0].coverThumb },
        { year: 2021, month: 6, id: 3, count: 1, coverThumb: cards[2].coverThumb },
      ] });
    }
    const items = cards.filter(c => !search.month || c.momentDate.startsWith(search.month.slice(0, 7)));
    if (search.surprise) return route.fulfill({ json: {
      ...result(items), items: [items.find(c => c.id !== search.previousId) ?? items[0]],
    } });
    return route.fulfill({ json: result(items) });
  });

  await page.goto(origin + '/moments');
  await page.waitForSelector('.archive-row');
  assert(!requested.some(s => /Postbook-|yearPrint-|DrawPage-/.test(s)));
  await page.fill('.archive-input input', '海边');
  await tap('筛选点滴');
  await tap('只看有图');
  await tap('月份邮册');
  await page.waitForSelector('.post-stamp');
  assert.deepEqual(calls.at(-1), { text: '海边', photosOnly: true });
  assert(!requested.some(s => /yearPrint-/.test(s)));
  assert.equal(await page.locator('.post-empty').count(), 11);
  await tap('上一个有记录的年份');
  assert.equal(await page.inputValue('.post-year select'), '2021');
  await tap('印成一页');
  const img = page.locator('.post-result img');
  await img.evaluate(el => el.decode());
  assert.deepEqual(await img.evaluate(el => [el.naturalWidth, el.naturalHeight]), [1500, 2220]);
  assert.equal(await page.getAttribute('.post-result a', 'download'), '月份邮册-2021.jpg');
  assert.match(await page.getAttribute('.post-result a', 'href'), /^blob:/);
  await tap('分享月份邮册');
  assert(await matchesDownload(page, '.post-result a'));
  await page.keyboard.press('Escape');
  await tap('2021 年 6 月，1 篇');
  await page.waitForSelector('.archive-calendar[aria-pressed=true]');
  await page.waitForFunction(() => document.querySelectorAll('.archive-row').length === 1);
  assert.equal(calls.at(-1).month, '2021-06-01');
  await tap('月份邮册，当前2021-06');
  await page.waitForSelector('.post-stamp[aria-pressed=true]');
  await tap('不限月份');
  await page.waitForSelector('.archive-list li:nth-child(3)');
  assert.equal(await page.inputValue('.archive-input input'), '海边');
  assert.equal(await page.getAttribute('.archive-options button:nth-child(2)', 'aria-pressed'), 'true');
  await tap('随机翻页');
  await page.waitForSelector('a.draw-leaf');
  const first = await page.innerText('.draw-leaf h2');
  await tap('再翻一页');
  await page.waitForFunction(title => document.querySelector('.draw-leaf h2')?.textContent !== title, first);
  assert.equal(calls.at(-1).previousId, 1);
  assert.equal(new URL(page.url()).search, '');
  assert.deepEqual(errors, []);
});

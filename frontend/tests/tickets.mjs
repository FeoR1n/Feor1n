// Exercise the actual build and decode the pixels with a separate reader.
// The browser never needs a running site, a login or any real journal data.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { journal, origin, site, mockShare, matchesDownload } from './site.mjs';

const reader = createRequire(import.meta.url).resolve('jsqr');

test('仅在主动点分享后交给系统当前的票根原图，取消或不可用时仍可保存', async t => {
  const { page, tap, errors } = await journal(t, { viewport: { width: 320, height: 568 } });
  await mockShare(page);
  await page.goto(origin);
  await page.tap('.cover-action');
  await page.tap('.duet-shutter');
  await tap('扫码');
  await page.waitForSelector('.keepsake-qr img');
  assert.equal(await page.evaluate(() => window.offers.length), 0);
  await tap('分享票根原图');
  assert(await matchesDownload(page, '.keepsake-save'));
  await tap('票面');
  await tap('浮光');
  await page.evaluate(() => { window.refusal = 'AbortError'; });
  await tap('分享票根原图');
  assert(await matchesDownload(page, '.keepsake-save'));
  assert.match(await page.getAttribute('.keepsake-save', 'download'), /浮光/);
  assert.doesNotMatch(await page.innerText('.keepsake-box p'), /无法/);
  await page.evaluate(() => { window.refusal = 'NotAllowedError'; });
  await tap('分享票根原图');
  await page.getByText('暂时无法分享，请先保存图片').waitFor();
  assert.match(await page.getAttribute('.keepsake-save', 'href'), /^blob:/);
  for (const [type, edition] of [['text', '夜航'], ['error', '潮汐']]) {
    await page.evaluate(type => { window.support = type; }, type);
    await tap(edition);
    await page.waitForSelector('.keepsake-save[href]');
    assert.equal(await page.locator('.share-print').count(), 0);
    assert.match(await page.getAttribute('.keepsake-save', 'download'), new RegExp(edition));
  }
  assert.equal(await page.evaluate(() => window.offers.length), 3);
  assert.deepEqual(errors, []);
});

async function decode(page, src) {
  return page.evaluate(async url => {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    const w = canvas.width = image.naturalWidth;
    const h = canvas.height = image.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    return window.jsQR(ctx.getImageData(0, 0, w, h).data, w, h)?.data;
  }, src);
}

test('四张票根都能从保存的图片和放大码回到原来的日期与票面', async t => {
  const { page, errors, fixture } = await journal(t);
  await page.goto(origin + '/?source=other#unticketed');
  await page.addScriptTag({ path: reader });
  await page.tap('.cover-action');
  await page.tap('.duet-shutter');
  const links = [];
  const editions = [['双人舞', 'd'], ['潮汐', 't'], ['夜航', 'n'], ['浮光', 'b']];
  for (const [name, code] of editions) {
    const expected = origin + '/t/20240229/' + code;
    await page.getByRole('button', { name, exact: true }).tap();
    const save = page.locator('.keepsake-save[href]');
    const jpg = await save.getAttribute('href');
    assert.equal(await decode(page, jpg), expected);
    await page.getByRole('button', { name: '放大二维码' }).tap();
    assert.equal(await decode(page, await page.locator('.keepsake-qr img').getAttribute('src')), expected);
    assert.equal(await save.getAttribute('href'), jpg);
    links.push(expected);
  }

  // A date change keeps the chosen scene and must invalidate both the
  // previous JPEG and its overlaid QR, even after all editions were cached.
  await page.tap('.ticket-switch');
  await page.getByRole('button', { name: '520', exact: true }).tap();
  const milestone = new Date(Date.parse(site.loveStartedAt) + 519 * 86_400_000).toISOString().slice(0, 10);
  assert.equal(await page.inputValue('.ticket-date input[type=date]'), milestone);
  await page.tap('.ticket-date-done');
  const expected = origin + '/t/' + milestone.replaceAll('-', '') + '/b';
  assert.equal(await decode(page, await page.getAttribute('.keepsake-save[href]', 'href')), expected);
  await page.tap('.keepsake-qr');
  assert.equal(await decode(page, await page.getAttribute('.keepsake-qr img', 'src')), expected);
  await page.tap('.ticket-switch');
  await page.fill('.ticket-date input[type=text]', '0');
  assert(await page.isDisabled('.ticket-date-done'));
  await page.fill('.ticket-date input[type=date]', '2024-02-29');
  assert.equal(await page.inputValue('.ticket-date input[type=text]'), '2');
  await page.keyboard.press('Escape');
  assert.match(await page.getAttribute('.keepsake-paper > img', 'alt'), /第 520 天/);
  await page.tap('.ticket-switch');
  await page.getByRole('button', { name: '初识', exact: true }).tap();
  await page.tap('.ticket-date-done');
  await page.waitForSelector('.keepsake-save[href]');
  assert.doesNotMatch(await page.getAttribute('.keepsake-paper > img', 'alt'), /在一起/);
  assert.equal(await decode(page, await page.getAttribute('.keepsake-save', 'href')), origin + '/t/20240101/b');

  fixture.today = '2025-03-01';
  for (const [i, url] of links.entries()) {
    await page.goto(url);
    await page.waitForSelector('.keepsake-save[href]');
    assert.equal(await page.innerText('#keepsake-heading'), '2024.02.29 · 票根');
    assert.equal(await page.innerText('.keepsake-options [aria-pressed=true]'), editions[i][0]);
    assert.match(await page.getAttribute('.keepsake-paper > img', 'alt'), /第 2 天/);
  }
  for (const invalid of ['20250229/d', '20240431/t', '20240229/x', '2024-02-29/n']) {
    await page.goto(origin + '/t/' + invalid);
    await page.waitForSelector('.notfound');
  }
  assert.deepEqual(errors, []);
});

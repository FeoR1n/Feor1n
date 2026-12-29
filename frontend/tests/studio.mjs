import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { journal, origin, root, mockShare, matchesDownload } from './site.mjs';

test('章节目录按需载入，返回上次的位置，手机不启动未打开的冲印室', async t => {
  const { page, requested, errors } = await journal(t);
  await page.goto(origin, { waitUntil: 'networkidle' });
  assert(!requested.some(url => /Atlas-|atlas-|BlueHour-|medusa-|Studio-|usePrintShare-/.test(url)));
  await page.tap('.atlas-toggle');
  await page.waitForSelector('.atlas[open]');
  assert.equal(await page.locator('.atlas nav a').count(), 9);
  await page.tap('.atlas a[href="/?chapter=blue"]');
  await page.waitForFunction(() => document.querySelector('.blue-lights')?.width > 300);
  assert(!requested.some(url => /Studio-|humpback-|lighthouse-/.test(url)));
  const read = () => page.evaluate(() => scrollY);
  const y = await read();
  await page.evaluate(() => scrollBy({ top: -30, behavior: 'instant' }));
  await page.waitForSelector('.app-shell:not(.reading)');
  await page.tap('.atlas-toggle');
  assert.equal(await page.getAttribute('.atlas a[aria-current]', 'href'), '/?chapter=blue');
  await page.tap('.atlas a[href="/?chapter=prints"]');
  await page.waitForFunction(() => document.activeElement.id === 'prints');
  await page.goBack();
  await page.waitForFunction(y => Math.abs(scrollY - y) < 2, y - 30);
  await page.tap('#blue a[href="/?chapter=yours"]');
  await page.waitForFunction(() => document.activeElement.id === 'yours');
  assert(await page.isVisible('#yours .reply-open'));
  assert.deepEqual(errors, []);
});

test('快速滑到短胶片能显影，跳过锁定的手记，邮戳以站点的入册日为准', async t => {
  const { page, routes, errors, requested } = await journal(t);
  const cover = '/assets/journal/rail-thumb.webp';
  const entry = { id: 1, title: '南下', slug: 'south', momentDate: '2024-02-28', coverUrl: cover };
  routes['/api/home'].latestMoments = [entry, { ...entry, id: 2, isLocked: true, coverUrl: '/private.webp' }];
  routes['/api/gallery/albums'].albums = [
    { id: 7, title: '窗景', cover, latestUpload: '2024-02-29', photoCount: 1 },
    { id: 8, title: '林深', cover, latestUpload: '2024-02-27', photoCount: 1 },
  ];
  await page.goto(origin, { waitUntil: 'networkidle' });
  assert(!requested.includes(cover));
  assert(!requested.some(p => p.includes('AfterTide-') || p === '/api/gallery/albums'));
  await page.mouse.wheel(0, 18);
  await page.waitForFunction(() => document.querySelectorAll('.film-curl img[data-src]:not([src])').length === 3);
  await page.locator('.postscript').evaluate(el => el.scrollIntoView({ block: 'center' }));
  await page.waitForSelector('.film-curl img[src]');
  assert.deepEqual(await page.locator('.film-curl img').evaluateAll(imgs => imgs.map(i => i.getAttribute('src'))),
    [cover, cover, cover]);
  assert.deepEqual(await page.locator('.film-curl a').evaluateAll(links => links.map(link => link.pathname)),
    ['/moments/south', '/gallery/7', '/gallery/8']);
  assert.equal(await page.getAttribute('.sea-cancel time', 'datetime'), '2024-02-29');
  assert(!requested.includes('/private.webp'));
  assert.equal(requested.filter(p => p === '/api/gallery/albums').length, 1);
  await page.goto(origin + '/?chapter=yours');
  await page.waitForFunction(() => document.activeElement?.id === 'yours');
  await page.locator('#yours a[href="/?chapter=cover"]').tap();
  await page.waitForFunction(() => scrollY === 0);
  assert.deepEqual(errors, []);
});

test('后半卷暂时断网仍能读手记，从原章节刷新可继续', async t => {
  const { page, errors } = await journal(t);
  const url = origin + '/?chapter=duet';
  const chunk = '**/assets/AfterTide-*.js';
  await page.route(chunk, route => route.abort());
  await page.goto(url);
  const retry = page.locator('.waiting-pages button');
  await retry.getByText(/刷新/).waitFor();
  assert(await page.isVisible('.journal-cover'));
  assert(await page.isVisible('#recent a[href="/moments"]'));
  await page.unroute(chunk);
  await retry.tap();
  await page.waitForFunction(() => document.activeElement?.id === 'duet');
  assert.equal(page.url(), url);
  assert.deepEqual(errors, []);
});

test('本地选片、四款成片、构图还原和坏图重选均在浏览器内完成', async t => {
  const { page, errors, tap } = await journal(t);
  await page.goto(origin + '/gallery');
  await page.tap('.studio-open');
  const canvas = '.work-print canvas';
  await page.waitForSelector(canvas);
  const pick = photo => page.setInputFiles('.studio-select input[type=file]', photo);
  const files = ['first', 'rail', 'cake'].map(name =>
    fileURLToPath(new URL('assets/journal/' + name + '.webp', root)));
  await tap('三连拍');
  await tap('选片');
  await pick(files);
  await page.waitForSelector(canvas);
  await tap('中格');
  await tap('构图');
  await tap('向右旋转');
  await tap('暖调');
  await page.locator(canvas).press('+');
  assert.equal(await page.inputValue('.studio-adjust input'), '1.1');
  await tap('还原构图');
  assert.equal(await page.inputValue('.studio-adjust input'), '1');
  await tap('题字');
  await page.fill('.studio-words input[type=text]', '给海风一封信');
  await tap('版式');
  for (const [name, w, h] of [['三连拍', 1180, 2580], ['明信片', 1350, 1710], ['唱片', 1600, 1600], ['锁屏', 1290, 2796]]) {
    await tap(name);
    await tap('出片');
    const photo = page.locator('.studio-output img');
    await photo.evaluate(i => i.decode());
    assert.deepEqual(await photo.evaluate(i => [i.naturalWidth, i.naturalHeight]), [w, h]);
    const save = page.locator('.studio-delivery a');
    assert.match(await save.getAttribute('href'), /^blob:/);
    assert.match(await save.getAttribute('download'), new RegExp('^' + name + '-.+\\.jpg$'));
    await page.keyboard.press('Escape');
    await page.waitForSelector(canvas);
  }
  await tap('题字');
  assert.equal(await page.inputValue('.studio-words input[type=text]'), '给海风一封信');
  await tap('选片');
  await pick({ name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('not an image') });
  await page.waitForSelector('.studio-trouble');
  assert(await page.isDisabled('.studio-done'));
  await pick(files[0]);
  await page.waitForSelector(canvas);
  await tap('关闭冲印室');
  await page.waitForSelector('.studio', { state: 'hidden' });
  assert.deepEqual(errors, []);
});

test('双人屏可对调署名、单独题字，导出的左右两张沿同一条线拼回原图', async t => {
  const { page, tap, errors } = await journal(t, { viewport: { width: 320, height: 568 } });
  await mockShare(page);
  await page.goto(origin + '/gallery');
  await page.tap('.studio-open');
  await tap('双人屏');
  await tap('选片');
  await tap('手绘');
  await tap('靠窗的座位');
  await tap('题字');
  const left = page.getByLabel('左图题字');
  const right = page.getByLabel('右图题字');
  assert.equal(await left.inputValue(), '分你一半橘子。');
  await right.fill('窗外的海也是。');
  await tap('对调左右署名');
  await tap('构图');
  await tap('题字');
  assert.equal(await right.inputValue(), '窗外的海也是。');
  await tap('切换落款，当前署名');
  assert.equal(await page.locator('.studio-swap').count(), 0);
  await tap('切换落款，当前匿名');
  assert(await left.isDisabled());
  await tap('选片');
  const png = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 860;
    canvas.height = 932;
    const ctx = canvas.getContext('2d');
    const shade = ctx.createLinearGradient(0, 0, 860, 0);
    shade.addColorStop(0, 'black');
    shade.addColorStop(1, 'white');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 860, 932);
    return canvas.toDataURL().split(',')[1];
  });
  await page.setInputFiles('.studio-select input', {
    name: 'gradient.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64'),
  });
  await tap('出片');
  await page.waitForSelector('.studio-output img:nth-child(2)');
  const sheets = await page.locator('.studio-output img').evaluateAll(els => Promise.all(els.map(async image => {
    await image.decode();
    const line = document.createElement('canvas');
    line.width = image.naturalWidth;
    line.height = 1;
    const ctx = line.getContext('2d');
    ctx.drawImage(image, 0, -1400);
    return {
      size: [image.naturalWidth, image.naturalHeight],
      values: [0, 645, 1289].map(x => ctx.getImageData(x, 0, 1, 1).data[0]),
    };
  })));
  assert.equal(sheets.length, 2);
  for (const [i, side] of ['左图', '右图'].entries()) {
    assert.deepEqual(sheets[i].size, [1290, 2796]);
    const expected = i === 0 ? [0, 64, 127] : [128, 191, 255];
    assert(sheets[i].values.every((v, j) => Math.abs(v - expected[j]) < 3));
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('link', { name: '保存' + side }).tap(),
    ]);
    assert.equal(download.suggestedFilename(), '双人屏-' + side + '.jpg');
    assert.equal(await download.failure(), null);
  }
  assert(Math.abs(sheets[0].values[2] - sheets[1].values[0]) <= 2);
  await tap('分享左右两张壁纸');
  assert(await matchesDownload(page, '.studio-delivery a'));
  await tap('返回编辑');
  await tap('版式');
  await tap('唱片');
  await tap('出片');
  await tap('分享唱片');
  assert(await matchesDownload(page, '.studio-delivery a'));
  assert.deepEqual(await page.evaluate(() => window.offers.map(o => o.data.files.length)), [2, 1]);
  await tap('返回编辑');
  await tap('关闭冲印室');
  assert.deepEqual(errors, []);
});

test('主程序或旧版章节没有载入时能手动恢复，保留原来的章节地址', async t => {
  const { page, errors, requested } = await journal(t);
  const url = origin + '/?chapter=prints';
  await page.route('**/assets/index-*.js', route => route.abort(), { times: 1 });
  await page.goto(url);
  await page.waitForSelector('#boot-retry', { timeout: 11_000 });
  await page.tap('#boot-retry');
  await page.waitForSelector('.studio-open');
  assert.equal(page.url(), url);
  assert(!requested.some(s => /LetterPage-|MonthGrid-|AlbumStage-|AlbumForm-|Studio-/.test(s)));
  // A stale URL fails both preload and import. Aborting only the first
  // request lets Chromium load a working page on the second request.
  await page.route('**/assets/AlbumPage-*.js', route => route.abort());
  await page.goto(origin + '/gallery/2');
  await page.waitForSelector('.notfound[role=alert]');
  await page.tap('.mobile-nav a[href="/"]');
  await page.waitForSelector('.journal-cover');
  assert.equal(await page.locator('.notfound').count(), 0);
  // Chromium can report the intentionally aborted request via window.onerror.
  assert(!errors.some(s => !/Failed to fetch dynamically imported module.*AlbumPage/.test(s)));
});

test('只读来信不取后半卷，第一次按 End 能直达落款', async t => {
  const { page, requested, errors } = await journal(t);
  await page.goto(origin, { waitUntil: 'networkidle' });
  await page.tap('.post-open');
  await page.waitForSelector('.letter-lines');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.post-dialog', { state: 'hidden' });
  assert(!requested.some(p => p.includes('AfterTide-') || p === '/api/gallery/albums'));
  await page.keyboard.press('End');
  await page.waitForFunction(() => document.querySelector('#yours')?.getBoundingClientRect().top < innerHeight / 2);
  assert.equal(requested.filter(p => p === '/api/gallery/albums').length, 1);
  assert.deepEqual(errors, []);
});

test('横屏点击底片后从相册返回，仍然停在原来的一行', async t => {
  const { page, routes, errors } = await journal(t, {
    viewport: { width: 844, height: 390 }, reducedMotion: 'no-preference',
  });
  const cover = '/assets/journal/rail-thumb.webp';
  const album = { id: 7, title: '海岸', photoCount: 1, cover, latestUpload: '2024-02-27' };
  routes['/api/gallery/albums'].albums = [album];
  routes['/api/gallery/albums/7'] = { album, photos: [{ id: 1, url: cover, thumb: cover }] };
  await page.goto(origin, { waitUntil: 'networkidle' });
  await page.mouse.wheel(0, 30);
  await page.waitForSelector('.film-curl a');
  await page.locator('.postscript').evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const start = await page.evaluate(() => scrollY);
  await page.tap('.film-curl a');
  await page.waitForSelector('button[aria-label^="查看照片"]');
  await page.goBack();
  await page.waitForSelector('.film-curl a img[src]');
  await page.waitForFunction(y => Math.abs(scrollY - y) <= 1, start);
  await page.waitForLoadState('networkidle');
  assert(Math.abs(await page.evaluate(() => scrollY) - start) <= 1);
  assert.deepEqual(errors, []);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { journal, origin, root } from './site.mjs';

test('章节目录按需载入，返回上次的位置，手机不启动未打开的冲印室', async t => {
  const { page, requested, errors } = await journal(t);
  await page.goto(origin, { waitUntil: 'networkidle' });
  assert(!requested.some(url => /Atlas-|atlas-|BlueHour-|medusa-|Studio-/.test(url)));
  await page.tap('.atlas-toggle');
  await page.waitForSelector('.atlas[open]');
  assert.equal(await page.locator('.atlas nav a').count(), 8);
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

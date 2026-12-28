import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

export const root = new URL('../../src/OurStory.Web/wwwroot/', import.meta.url);
export const origin = 'https://journal.test';
export const site = {
  title: 'Test', description: '', boyName: 'One', girlName: 'Two', colorMode: 'auto',
  loveStartedAt: '2024-02-28', metStartedAt: '2024-01-01',
};

// Stand in for the phone's native sheet. Keep the files in the test page
// so the test can compare every byte against the download without sending it.
export async function mockShare(page) {
  await page.addInitScript(() => {
    window.offers = [];
    window.support = 'files';
    Object.defineProperties(navigator, {
      canShare: { value: data => {
        if (window.support === 'error') throw new Error('Unavailable');
        return window.support === 'files' && data.files?.every(f => f instanceof File && f.type === 'image/jpeg');
      } },
      share: { value: async data => {
        window.offers.push({ data, active: navigator.userActivation.isActive });
        if (window.refusal) throw new DOMException('Not shared', window.refusal);
      } },
    });
  });
}

export async function matchesDownload(page, selector) {
  return page.evaluate(async selector => {
    const { data, active } = window.offers.at(-1);
    const links = [...document.querySelectorAll(selector)];
    if (!active || Object.keys(data).join() !== 'files' || data.files.length !== links.length) return false;
    for (const [i, file] of data.files.entries()) {
      if (file.name !== links[i].download || file.type !== 'image/jpeg') return false;
      const a = new Uint8Array(await file.arrayBuffer());
      const b = new Uint8Array(await (await fetch(links[i].href)).arrayBuffer());
      if (a.length !== b.length || !a.every((byte, j) => byte === b[j])) return false;
    }
    return true;
  }, selector);
}

// Only serve a compiled checkout and synthetic records. Capture unexpected
// writes as test failures without sending them to a network or a database.
export async function journal(t, options = {}) {
  const browser = await chromium.launch(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true,
    isMobile: true, reducedMotion: 'reduce', serviceWorkers: 'block', ...options,
  });
  page.setDefaultTimeout(15_000);
  const errors = [];
  const requested = [];
  const fixture = { today: '2024-02-29', site, me: { isOwner: false } };
  const routes = {
    '/api/bootstrap': fixture,
    '/api/home': { latestMoments: [] },
    '/api/gallery/albums': { albums: [], total: 0 },
  };
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const { origin: host, pathname } = new URL(route.request().url());
    const method = route.request().method();
    requested.push(pathname);
    if (host !== origin || method !== 'GET') {
      errors.push('Unexpected request ' + method + ' ' + pathname);
      return route.abort();
    }
    if (pathname in routes) return route.fulfill({ json: routes[pathname] });
    if (pathname === '/api/anniversaries') return route.fulfill({ json: { today: fixture.today, next: null } });
    if (pathname.startsWith('/api/')) {
      errors.push('Unmocked API ' + pathname);
      return route.abort();
    }
    const path = /^\/(spa|gallery-samples|assets)\//.test(pathname) ? pathname.slice(1) : 'spa/index.html';
    return route.fulfill({ path: fileURLToPath(new URL(path, root)) });
  });
  const tap = name => page.getByRole('button', { name, exact: true }).tap();
  return { page, errors, requested, fixture, routes, tap };
}

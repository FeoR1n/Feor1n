// A single small contact sheet for the chapter drawer. No album or journal
// records are used here. Run with node artwork/atlas.mjs from frontend.
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const artwork = new URL('../src/assets/tides/', import.meta.url);
const files = [
  '../../../public/coast/orbit', 'ocean', 'humpback-small',
  '../../../../src/OurStory.Web/wwwroot/assets/journal/rail-thumb',
  '../../../public/coast/summer', 'moon', 'lighthouse', 'strand', 'dance-small', 'medusa-small',
];
const sources = await Promise.all(files.map(async file => {
  const bytes = await readFile(new URL(file + '.webp', artwork));
  return 'data:image/webp;base64,' + bytes.toString('base64');
}));

async function sheet(files) {
  const [orbit, ocean, whale, rail, summer, moon, lighthouse, beach, couple, medusa] =
    await Promise.all(files.map(async src => {
      const pic = new Image();
      pic.src = src;
      await pic.decode();
      return pic;
    }));
  const canvas = document.createElement('canvas');
  const w = canvas.width = 174, h = 112;
  canvas.height = h * 8;
  const c = canvas.getContext('2d');
  c.imageSmoothingQuality = 'high';
  function frame(i, fill, draw) {
    c.save();
    c.translate(0, i * h);
    c.fillStyle = fill;
    c.fillRect(0, 0, w, h);
    c.beginPath();
    c.rect(0, 0, w, h);
    c.clip();
    draw();
    c.restore();
  }
  function photo(src, x, y, width, angle = 0) {
    const height = width * src.naturalHeight / src.naturalWidth;
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.drawImage(src, -width / 2, -height / 2, width, height);
    c.restore();
  }
  frame(0, '#091728', () => photo(orbit, 87, 66, 264));
  frame(1, '#122445', () => {
    photo(ocean, 87, 56, 182);
    photo(whale, 87, 62, 150, -.2);
  });
  frame(2, '#171911', () => photo(rail, 87, 56, 182));
  frame(3, '#dcc3aa', () => {
    photo(summer, 87, 56, 180);
    c.translate(94, 64);
    c.rotate(.14);
    c.fillStyle = '#fff9ee';
    c.fillRect(-53, -52, 106, 104);
    photo(beach, 0, -7, 92);
    photo(couple, 0, -5, 48);
  });
  frame(4, '#000', () => {
    photo(moon, 87, 56, 108);
    c.lineWidth = 1.4;
    c.strokeStyle = '#ffb089';
    c.beginPath();
    c.ellipse(87, 56, 87, 15, -.4, 0, Math.PI);
    c.stroke();
  });
  frame(5, '#111a40', () => {
    photo(lighthouse, 52, 60, 299);
    c.fillStyle = '#ffcf80';
    c.shadowColor = '#f87227';
    c.shadowBlur = 8;
    c.beginPath();
    c.arc(92, 43, 3, 0, 6.28);
    c.fill();
  });
  frame(6, '#e29467', () => {
    photo(beach, 87, 52, 186);
    photo(couple, 87, 56, 107);
  });
  frame(7, '#073553', () => {
    photo(medusa, 81, 86, 115, .45);
    photo(medusa, 146, 81, 39, -.36);
  });
  return canvas.toDataURL('image/webp', .82);
}

const browser = await chromium.launch(process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
try {
  const page = await browser.newPage();
  const url = await page.evaluate(sheet, sources);
  await writeFile(new URL('atlas.webp', artwork), Buffer.from(url.split(',')[1], 'base64'));
} finally {
  await browser.close();
}

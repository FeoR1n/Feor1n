// The bell is a fluted surface of revolution viewed from slightly below.
// Bake its fibres and the four curled oral arms once. The thin trailing
// filaments are drawn separately in the current at runtime.
import { chromium } from 'playwright-core';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

function draw() {
  const paper = document.createElement('canvas');
  paper.width = 1800;
  paper.height = 2840;
  const ctx = paper.getContext('2d');
  ctx.scale(2, 2);
  ctx.translate(450, 344);
  const { PI, sin, cos } = Math;
  let seed = 77026;
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  const tau = 2 * PI;
  function halo(x, y, width, height, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(width, height);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, color.slice(0, 7) + '00');
    ctx.fillStyle = gradient;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  function curve(point, color, width, steps, from = 0, to = 1) {
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const [x, y] = point(from + (to - from) * i / steps);
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function dome(angle, t) {
    const v = t * PI * .48;
    const flutes = cos(16 * angle + .48 * sin(7 * angle + t) + 2 * t);
    const r = 367 * sin(v) * (1 + t ** 2 * (.017 * flutes + .016 * sin(7 * angle - t) + .033 * sin(3 * angle) - .11 * t ** 4));
    const y = -281 * cos(v) + r * sin(angle) * .31 + t ** 6 * (14 * flutes + 5 * cos(32 * angle) + 19 * cos(5 * angle));
    return [r * cos(angle) + 16 * cos(4 * t), y];
  }
  const ice = '#90eaff', fire = '#ff7c42', gold = '#ffcd73', pearl = '#fffef1';
  const fleck = (x, y, color, radius) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, tau);
    ctx.fill();
  };
  halo(0, -27, 440, 260, '#a1446991');
  halo(0, -30, 380, 206, '#ff85459f');
  ctx.globalCompositeOperation = 'lighter';

  // Undulating radial canals, then the scalloped fringe at the near edge.
  function shell(far) {
    const start = far ? PI : 0;
    const film = ctx.createLinearGradient(-50, -290, 0, 60);
    film.addColorStop(0, '#bdcfff36');
    film.addColorStop(.38, '#7454bf88');
    film.addColorStop(.8, '#ff7045');
    film.addColorStop(1, '#ffc453');
    for (let i = 0; i < 710; i++) {
      const a = start + i / 710 * PI;
      const ridge = cos(a * 16 + 1.7);
      const flicker = sin(43 * a + .9) * cos(72 * a);
      const cool = a < .5 || (a > PI && a < 1.4 * PI);
      ctx.globalAlpha = (.135 + .091 * ridge + .090 * flicker) * (far ? .28 : .64);
      curve(t => dome(a + .042 * sin(9 * t + 2 * a) + .015 * cos(26 * t + a), t), cool && i % 3 === 0 ? ice : film, 1.7, 80, rand() * .18, 1);
    }
    for (let i = 0; i < 16; i++) {
      const a = start + PI * (i + .55) / 16;
      const warp = rand() * .15 - .075;
      for (let k = 0; k < 20; k++) {
        const s = rand() - .5;
        ctx.globalAlpha = (.09 + .25 * rand()) * (far ? .25 : .66);
        curve(t => dome(a + s * .087 * t + (1 - t) * warp + .022 * sin(13 * t + 7 * a + s) + .012 * sin(34 * t + s + a), t),
          k % 6 === 0 ? pearl : i % 4 ? film : gold, rand() * 1.5, 50, .16 + .25 * rand(), 1);
      }
    }
    for (let i = 0; i < 100; i++) {
      const f = i / 100;
      ctx.globalAlpha = (.04 + .28 * f ** 6) * (far ? .46 : .8);
      curve(a => {
        const t = .866 + .135 * f + .011 * sin(43 * a + f) + .003 * sin(125 * a);
        const [x, y] = dome(a, t);
        return [x, y + (18 + 8 * sin(13 * a)) * f * sin(96 * a + .76 * f) * sin(17 * a)];
      }, i % 7 ? fire : pearl, .92, 750, start, start + PI);
    }
    for (let i = 0; i < 3500; i++) {
      const a = start + rand() * PI;
      const [x, y] = dome(a, .9 + rand() * .12);
      ctx.globalAlpha = rand() ** 3 * (far ? .32 : .83);
      fleck(x + rand() * 5, y + rand() * 14, rand() > .19 ? gold : pearl, rand() * 2.2);
    }
    ctx.globalAlpha = 1;
  }
  shell(true);

  // Folded sheets of tissue. Project their ridges as many fine threads.
  for (let k = 0; k < 4; k++) {
    const height = [815, 1082, 678, 951][k];
    const root = [-125, 73, 142, -38][k];
    const phase = k * 2.91;
    const n = 390;
    function strand(t, s) {
      const bend = phase + 15 * t + 1.4 * sin(12 * t);
      const width = 80 * (.88 + .22 * sin(t * 20)) * (1 - t ** 1.8);
      const wave = 44 * t + 1.5 * sin(30 * t + phase) + s * .72;
      const lace = (18 * sin(48 * t + phase) + 11 * sin(138 * t + s) + 5 * sin(301 * t + phase)) * s ** 2;
      const keel = 49 * sin(bend * .71) - t * 98 + 83 * t * sin(7.5 * t + 1);
      const x = root * (1 + t * .26) + keel + width * s * cos(wave + phase) + lace * (1 - t);
      const y = t * height - 85 + s * width * sin(wave + phase) * .64 + lace;
      return [x, y];
    }
    const tint = ctx.createLinearGradient(0, -71, 0, height - 83);
    [fire, '#f25741', k % 2 ? '#e24448' : '#a24591', '#4070d4', '#2d76cd00'].forEach((c, i) => tint.addColorStop(i / 4, c));
    for (let i = 0; i < n; i++) {
      const s = i / n * 2 - 1;
      ctx.globalAlpha = (.065 + .036 * rand() + .12 * s ** 6) * (k === 3 ? 1 : .78);
      curve(t => strand(t, s), tint, .83, 660);
    }
    for (let i = 0; i < 12500; i++) {
      const t = rand();
      const s = (rand() > .5 ? 1 : -1) * (1 - rand() ** 3);
      const [x, y] = strand(t, s);
      ctx.globalAlpha = (.06 + .56 * rand() ** 4) * (1 - t);
      fleck(x + 8 * rand(), y + 11 * rand(), rand() > t ? gold : ice, rand() * 1.66);
    }
  }
  ctx.globalAlpha = 1;
  halo(0, -10, 295, 184, '#f452335a');
  halo(-22, -74, 178, 146, '#ff88367b');
  ctx.globalCompositeOperation = 'source-over';
  const skin = ctx.createRadialGradient(-42, -58, 18, 0, -41, 380);
  skin.addColorStop(0, '#c2443577');
  skin.addColorStop(.48, '#802e474f');
  skin.addColorStop(.82, '#322d72a0');
  skin.addColorStop(1, '#46a1f3d5');
  ctx.fillStyle = skin;
  ctx.beginPath();
  for (let i = 0; i <= 180; i++) ctx.lineTo(...dome(0, 1 - i / 180));
  for (let i = 0; i <= 180; i++) ctx.lineTo(...dome(PI, i / 180));
  for (let i = 0; i <= 400; i++) ctx.lineTo(...dome(PI * (1 - i / 400), 1));
  ctx.fill();
  ctx.globalCompositeOperation = 'lighter';
  shell(false);
  for (let i = 0; i < 16500; i++) {
    const a = rand() * PI;
    const t = Math.sqrt(rand());
    const [x, y] = dome(a, t);
    ctx.globalAlpha = (.03 + rand() ** 5 * .49) * (.74 + .25 * sin(a * 8 + 9 * t));
    fleck(x, y, t < .62 && a < 1.5 ? ice : gold, rand() ** 2 * 1.45 + .1);
  }
  ctx.globalAlpha = 1;
  halo(40, -242, 227, 119, '#65bef46a');
  halo(-15, -264, 155, 62, '#ddefff4d');
  halo(-80, -62, 331, 172, '#fa4f1e6f');
  halo(-45, -62, 180, 121, '#ff964850');
  halo(-140, -226, 192, 57, '#ff946a1c');
  for (let i = 0; i < 50; i++) {
    const a = PI * (i + rand()) / 50;
    const [x, y] = dome(a, 1);
    const size = rand() ** 2 * 31 + 3;
    halo(x, y, size * 1.45, size, a < .6 ? '#94edff69' : '#ff946745');
  }
  return paper.toDataURL();
}

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
try {
  const page = await browser.newPage();
  const url = await page.evaluate(draw);
  const file = process.argv[2] || fileURLToPath(new URL('./medusa.png', import.meta.url));
  await writeFile(file, Buffer.from(url.split(',')[1], 'base64'));
} finally {
  await browser.close();
}

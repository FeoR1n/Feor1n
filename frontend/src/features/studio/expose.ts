import { formatDate } from '../../lib/time';
import { formats, place, type Proof } from './paper';

type Pen = CanvasRenderingContext2D;
const serif = 'Georgia, "Songti SC", "Noto Serif CJK SC", serif';
const script = '"Tide Italic", Georgia, serif';
const mono = '"SFMono-Regular", Consolas, "Liberation Mono", monospace';
const paper = '#faf3e6', black = '#161414', red = '#b43516', light = '#fff8ec', tangerine = '#ff986a';

function type(c: Pen, value: string, font: string, color: string, x: number, y: number,
  width: number, align: CanvasTextAlign = 'left') {
  c.font = font;
  c.fillStyle = color;
  c.textAlign = align;
  c.fillText(value, x, y, width);
}

function star(c: Pen, x: number, y: number, r: number, fill: string) {
  c.save();
  c.translate(x, y);
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(-r, 0);
  for (let i = 0; i < 4; i++) {
    c.quadraticCurveTo(0, 0, 0, -r);
    c.rotate(Math.PI / 2);
  }
  c.fill();
  c.restore();
}

function line(c: Pen, x: number, y: number, w: number, color: string, h = 2) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}

function shade(c: Pen, w: number, from: number, to: number, alpha: string) {
  const fade = c.createLinearGradient(0, from, 0, to);
  fade.addColorStop(0, '#090c1200');
  fade.addColorStop(1, '#090c12' + alpha);
  c.fillStyle = fade;
  c.fillRect(0, from, w, to - from);
}

function postmark(c: Pen, date: string) {
  c.save();
  c.translate(1152, 1473);
  c.rotate(-.22);
  c.strokeStyle = red;
  c.lineWidth = 4;
  c.globalAlpha = .92;
  for (const r of [134, 120]) {
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.stroke();
  }
  for (let y = -32; y <= 32; y += 32) {
    c.beginPath();
    c.moveTo(-352, y);
    for (let i = -352; i < -116; i += 84) c.bezierCurveTo(i + 42, y - 30, i + 42, y + 30, i + 84, y);
    c.stroke();
  }
  line(c, -111, -29, 222, red, 3);
  line(c, -111, 29, 222, red, 3);
  type(c, date, 'bold 31px ' + mono, red, 0, 11, 205, 'center');
  for (let i = 0; i < 9; i++) {
    c.save();
    c.rotate((i - 4) * .247);
    type(c, '✦AIRMAIL✦'[i], 'bold 25px ' + mono,
      red, 0, -79, 29, 'center');
    c.restore();
  }
  c.beginPath();
  c.arc(0, 86, 34, -Math.PI, 0);
  c.stroke();
  for (let y = 76; y < 94; y += 14) {
    c.beginPath();
    c.moveTo(-52, y);
    c.bezierCurveTo(-15, y - 12, 15, y + 12, 52, y);
    c.stroke();
  }
  c.restore();
}

function letter(c: Pen, p: Proof) {
  c.save();
  c.translate(80, 1398);
  c.rotate(-.08);
  c.shadowBlur = 10;
  c.shadowColor = '#f9f2e6bc';
  type(c, 'Yours,', 'italic 202px ' + script, red, 0, 0, 628);
  c.restore();
  postmark(c, formatDate(p.date));
  c.font = '48px ' + serif;
  if (c.measureText(p.caption).width <= 865) {
    type(c, p.caption, '48px ' + serif, black, 65, 1510, 697);
  } else {
    const chars = Array.from(p.caption);
    const half = Math.ceil(chars.length / 2);
    type(c, chars.slice(0, half).join(''), '41px ' + serif, black, 65, 1482, 697);
    type(c, chars.slice(half).join(''), '41px ' + serif, black, 65, 1535, 697);
  }
  line(c, 65, 1565, 875, '#54473f88');
  type(c, p.signature, '43px ' + serif, black, 65, 1640, 755);
  type(c, 'P O S T   C A R D', '24px ' + mono, '#755348', 1284, 1640, 390, 'right');
}

// A printed spine and sweep of light make the sleeve read as a tactile
// object, even when the exported square is viewed without its vinyl.
function sleeve(c: Pen, p: Proof) {
  shade(c, 1600, 415, 0, '98');
  shade(c, 1600, 720, 1600, 'd9');
  const spine = c.createLinearGradient(0, 0, 58, 0);
  spine.addColorStop(0, '#0709106b');
  spine.addColorStop(.63, '#fffeff31');
  spine.addColorStop(1, '#0003');
  c.fillStyle = spine;
  c.fillRect(0, 0, 58, 1600);
  type(c, 'SIDE A', 'bold 36px ' + mono, light, 112, 125, 248);
  star(c, 313, 111, 20, tangerine);
  type(c, formatDate(p.date), '36px ' + mono, light, 1496, 125, 380, 'right');
  line(c, 110, 169, 1385, '#fff9ef85');
  type(c, 'STILL', '900 351px Arial, sans-serif', light, 88, 1351, 1200);
  c.save();
  c.translate(917, 1333);
  c.rotate(-.17);
  c.shadowBlur = 15;
  c.shadowColor = '#04060552';
  type(c, 'Us', 'italic 355px ' + script, tangerine, 0, 0, 594);
  c.restore();
  line(c, 110, 1418, 1385, '#fff9efbb');
  type(c, p.caption, '52px ' + serif, light, 110, 1515, p.signature ? 860 : 1360);
  type(c, p.signature, 'italic 57px ' + script, light, 1496, 1515, 452, 'right');
}

function strip(c: Pen, p: Proof) {
  // The cutouts run on one uninterrupted pitch down both edges.
  for (const x of [24, 1114]) {
    c.fillStyle = '#ebdfc9';
    for (let i = 0; i < 36; i++) {
      const y = 12 + i * 71.8;
      c.beginPath();
      c.roundRect(x, y, 42, 50, 8);
      c.fill();
    }
  }
  if (p.writing === '无字') return;
  p.fields.forEach(({ frame }, i) => {
    const y = frame.y - 18;
    type(c, 'STILL    /    ' + String(i + 1).padStart(2, '0') + '  ▸', 'bold 26px ' + mono, tangerine, 98, y, 354);
    type(c, formatDate(p.date), '26px ' + mono, tangerine, 1082, y, 262, 'right');
    for (let x = 397; x <= 750; x += 17) {
      line(c, x, y - 17, 3 + x % 7, '#ff986aad', 17);
    }
  });
  type(c, p.caption, '52px ' + serif, light, 101, 2384, 977);
  line(c, 100, 2430, 975, '#fbd9bd7a');
  type(c, p.signature, '41px ' + serif, light, 100, 2514, 653);
  type(c, 'Three', 'italic 100px ' + script, tangerine, 1070, 2514, 289, 'right');
}

function screen(c: Pen, p: Proof) {
  shade(c, 1290, 1170, 0, '78');
  shade(c, 1290, 1500, 2796, 'b4');
  // The upper third is reserved for the phone clock. It never gets baked in.
  star(c, 645, 1960, 42, light);
  line(c, 428, 1960, 143, '#fff8ecba');
  line(c, 719, 1960, 143, '#fff8ecba');
  c.shadowColor = '#01071981';
  c.shadowBlur = 20;
  if (p.signature) type(c, p.signature, 'italic 135px ' + script, light, 645, 2133, 1050, 'center');
  type(c, p.caption, '54px ' + serif, light, 645, p.signature ? 2254 : 2138, 1070, 'center');
  type(c, formatDate(p.date).replaceAll('.', '  ·  '), '34px ' + mono, light, 645, p.signature ? 2364 : 2254, 650, 'center');
}

function twin(c: Pen, p: Proof) {
  const { w, h } = formats.twin;
  shade(c, w, 1070, 0, '6e');
  shade(c, w, 1390, h, 'd9');
  // The two faint arcs become a single thread on adjacent screens.
  c.save();
  c.translate(w / 2, 1890);
  c.lineCap = 'round';
  c.shadowColor = '#160e128a';
  c.shadowBlur = 12;
  c.strokeStyle = light;
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(-622, 20);
  c.bezierCurveTo(-437, -52, -218, -69, 0, 68);
  c.bezierCurveTo(100, 0, 171, -95, 89, -105);
  c.quadraticCurveTo(44, -111, -2, -40);
  c.bezierCurveTo(-94, -166, -197, -60, 0, 68);
  c.bezierCurveTo(232, -73, 394, -30, 622, 20);
  c.stroke();
  for (const side of [-1, 1]) {
    star(c, side * 651, 27, 39, light);
    star(c, side * 705, -13, 15, tangerine);
    star(c, side * 165, -101, 17, light);
  }
  c.restore();
  c.shadowColor = '#070812ac';
  c.shadowBlur = 18;
  p.names.forEach((name, index) => {
    const center = w * (.25 + index / 2);
    if (name) type(c, name, 'italic 151px ' + script, light, center, 2114, 1040, 'center');
    type(c, p.pair[index], (name ? '62px ' : '82px ') + serif, light, center, name ? 2244 : 2133, 1060, 'center');
    type(c, formatDate(p.date).replaceAll('.', '  ·  '), '36px ' + mono, light, center, name ? 2351 : 2250, 860, 'center');
  });
}

export function paint(canvas: HTMLCanvasElement, p: Proof, width?: number, half?: 0 | 1) {
  const { w, h } = formats[p.format];
  const size = width ?? w;
  const height = Math.round(h * size / w);
  const pageWidth = half === undefined ? size : size / 2;
  if (canvas.width !== pageWidth) canvas.width = pageWidth;
  if (canvas.height !== height) canvas.height = height;
  const c = canvas.getContext('2d', { alpha: false });
  if (!c) throw new Error();
  c.save();
  c.setTransform(size / w, 0, 0, height / h, half ? -pageWidth : 0, 0);
  c.imageSmoothingQuality = width ? 'medium' : 'high';
  c.fillStyle = p.format === 'letter' ? paper : black;
  c.fillRect(0, 0, w, h);
  for (const field of p.fields) place(c, field, p.tone);
  if (p.format === 'strip') strip(c, p);
  else if (p.writing !== '无字') {
    if (p.format === 'letter') letter(c, p);
    if (p.format === 'sleeve') sleeve(c, p);
    if (p.format === 'lock') screen(c, p);
    if (p.format === 'twin') twin(c, p);
  }
  c.restore();
}

export async function develop(proof: Proof) {
  const canvas = document.createElement('canvas');
  try {
    // Reuse a single phone-sized canvas. Translate the whole composition,
    // including the tint and lettering, instead of recropping each side.
    const prints: Blob[] = [];
    const sheets = proof.format === 'twin' ? [0, 1] as const : [undefined];
    for (const sheet of sheets) {
      paint(canvas, proof, undefined, sheet);
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', .96));
      if (!blob) throw new Error();
      prints.push(blob);
    }
    return prints;
  } finally {
    canvas.width = canvas.height = 0;
  }
}

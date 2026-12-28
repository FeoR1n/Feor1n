import type { MomentMonth } from '../../lib/types';

type Ink = CanvasRenderingContext2D;
const charcoal = '#282621', red = '#a5381b', brown = '#795e44';
const serif = 'Georgia,"Songti SC","Noto Serif CJK SC",serif';
const pen = '"Tide Italic",Georgia,serif';
const mono = '"SFMono-Regular",Consolas,"Liberation Mono",monospace';

function text(c: Ink, value: string, font: string, color: string, x: number, y: number, width: number,
  align: CanvasTextAlign = 'left') {
  c.font = font;
  c.textAlign = align;
  c.fillStyle = color;
  c.fillText(value, x, y, width);
}

function rule(c: Ink, y: number) {
  c.fillStyle = '#6e5c47b0';
  c.fillRect(88, y, 1324, 2);
}

// An ink postmark crosses the header rules without covering any photograph.
function seal(c: Ink, year: number) {
  c.save();
  c.translate(1244, 198);
  c.rotate(.18);
  c.strokeStyle = red;
  c.lineWidth = 4;
  c.globalAlpha = .93;
  for (const r of [140, 124]) {
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.stroke();
  }
  for (const y of [-36, -8, 20]) {
    c.beginPath();
    c.moveTo(-498, y);
    for (let i = -498; i < -160; i += 91) c.bezierCurveTo(i + 44, y - 28, i + 47, y + 28, i + 91, y);
    c.stroke();
  }
  text(c, '✦', '49px ' + serif, red, 0, -52, 122, 'center');
  text(c, String(year), 'bold 80px ' + serif, red, 0, 30, 215, 'center');
  text(c, 'P O S T', 'bold 28px ' + mono, red, 0, 85, 132, 'center');
  c.restore();
}

function stamp(c: Ink, image: HTMLImageElement, item: MomentMonth) {
  // Only punch the inner semicircles. Their shadows should extend beyond
  // each edge of the stamp and never erase the surrounding paper.
  c.save();
  c.translate(206, 192);
  c.rotate(((item.month * 13) % 9 - 4) * .008);
  c.translate(-206, -192);
  c.beginPath();
  c.rect(0, 0, 412, 384);
  for (const edge of [0, 1]) {
    for (let i = 0; i < 18; i++) {
      const x = (i + .5) * 412 / 18;
      const y = (i + .5) * 384 / 18;
      c.moveTo(x + 5, edge * 384);
      c.arc(x, edge * 384, 5, 0, Math.PI, edge === 1);
      c.closePath();
      c.moveTo(edge * 412, y - 5);
      c.arc(edge * 412, y, 5, -Math.PI / 2, Math.PI / 2, edge === 1);
      c.closePath();
    }
  }
  c.save();
  c.shadowColor = '#5f483252';
  c.shadowOffsetY = 6;
  c.shadowBlur = 14;
  c.fillStyle = '#fffef6';
  c.fill('evenodd');
  c.restore();
  c.save();
  c.beginPath();
  c.rect(21, 21, 370, 291);
  c.clip();
  const scale = Math.max(370 / image.naturalWidth, 291 / image.naturalHeight);
  const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
  c.drawImage(image, (412 - w) / 2, (333 - h) / 2, w, h);
  c.restore();
  text(c, item.month + ' 月', 'bold 32px ' + serif, red, 23, 357, 132);
  text(c, item.count + ' 篇', '26px ' + mono, brown, 389, 356, 195, 'right');
  c.restore();
}

function unfilled(c: Ink, label: string, month: number) {
  c.save();
  c.fillStyle = '#98512f08';
  c.fillRect(0, 0, 412, 384);
  c.strokeStyle = '#8b725470';
  c.lineWidth = 2;
  c.setLineDash([10, 9]);
  c.strokeRect(0, 0, 412, 384);
  text(c, String(month).padStart(2, '0'), 'italic 119px ' + pen, '#9b8267', 206, 206, 316, 'center');
  text(c, label.toUpperCase().split('').join(' '), '28px ' + mono, brown, 206, 277, 210, 'center');
  c.restore();
}

function compose(c: Ink, year: number, sheet: MomentMonth[], labels: string[], photos: Map<number, HTMLImageElement>) {
  const paper = c.createLinearGradient(0, 0, 1500, 2220);
  paper.addColorStop(0, '#fff9ee');
  paper.addColorStop(.55, '#f6ecdb');
  paper.addColorStop(1, '#ecdfcb');
  c.fillStyle = paper;
  c.fillRect(0, 0, 1500, 2220);
  c.imageSmoothingQuality = 'high';
  c.save();
  c.translate(73, 255);
  c.rotate(-.12);
  text(c, 'Days', 'italic 246px ' + pen, red, 0, 0, 533);
  c.strokeStyle = red;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(-10, 49);
  c.quadraticCurveTo(72, -16, 487, -37);
  c.stroke();
  c.restore();
  text(c, '月  份  邮  册', '42px ' + serif, charcoal, 603, 265, 395);
  rule(c, 328);
  rule(c, 339);
  seal(c, year);
  labels.forEach((label, index) => {
    c.save();
    c.translate(88 + index % 3 * 456, 393 + Math.floor(index / 3) * 429);
    const entry = sheet.find(s => s.month === index + 1);
    const photo = photos.get(index + 1);
    if (entry && photo) stamp(c, photo, entry);
    else unfilled(c, label, index + 1);
    c.restore();
  });
  rule(c, 2112);
  const total = sheet.reduce((n, stamp) => n + stamp.count, 0);
  text(c, year + '   /   ' + sheet.length + ' 枚   ·   ' + total + ' 篇', '31px ' + mono, brown, 90, 2177, 680);
  text(c, '翻过这一页，又是一年。', '34px ' + serif, charcoal, 1410, 2177, 610, 'right');
}

export async function printYear(year: number, sheet: MomentMonth[], labels: string[], holder: HTMLElement, signal: AbortSignal) {
  // Only use the thumbnails currently on the chosen sheet. No original
  // requests, text, names, search parameters or remote canvas service.
  const photos = new Map<number, HTMLImageElement>();
  await document.fonts?.load('italic 90px "Tide Italic"').catch(() => {});
  for (const stamp of sheet) {
    if (signal.aborted) throw new Error();
    const src = holder.querySelector<HTMLImageElement>('[data-month="' + stamp.month + '"] img');
    if (!src) throw new Error();
    let image = src;
    if (new URL(src.src).origin !== location.origin) {
      image = new Image();
      image.crossOrigin = 'anonymous';
      image.referrerPolicy = 'no-referrer';
      image.src = src.src;
    }
    await image.decode();
    if (!image.naturalWidth || (stamp.coverThumb && src.dataset.art)) throw new Error();
    photos.set(stamp.month, image);
  }
  if (signal.aborted) throw new Error();
  const canvas = document.createElement('canvas');
  canvas.width = 1500;
  canvas.height = 2220;
  try {
    const c = canvas.getContext('2d', { alpha: false });
    if (!c) throw new Error();
    compose(c, year, sheet, labels, photos);
    const jpg = await new Promise<Blob | null>(done => canvas.toBlob(done, 'image/jpeg', .95));
    if (!jpg) throw new Error();
    return jpg;
  } finally {
    canvas.width = canvas.height = 0;
  }
}

import { editions } from '../home/scenes';
import { formatDate } from '../../lib/time';
import boat from '../../assets/tides/skiff.svg';

export const papers = [
  { name: '日食', scene: '/spa/coast/eclipse.webp?v=2', subject: null, chapter: 'cover' },
  editions[1], editions[2], editions[0], editions[3],
] as const;

export type Draft = { paper: number; to: string; words: string; from: string };
type Pen = CanvasRenderingContext2D;
type Art = { scene: HTMLImageElement; subject: HTMLImageElement | null; chapter: string };
const display = 'Georgia, "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", STSong, serif';
const script = '"Tide Italic", Georgia, serif';
const paper = '#fbf5e9', ink = '#30221f', red = '#b33f20';
const width = 1440;
const artHeight = 704;

async function image(source: string) {
  const img = new Image();
  img.src = source;
  await img.decode();
  return img;
}

export async function loadArt(index: number): Promise<Art> {
  const { scene, subject, chapter } = papers[index];
  const [land, actor] = await Promise.all([image(scene), subject ? image(subject) : null]);
  return { scene: land, subject: actor, chapter };
}

// Draw the same panorama on the writing desk and on the signed print.
// All images are original site illustrations. They never contain draft text.
export async function paintHorizon(ctx: Pen, art: Art) {
  const { scene, subject, chapter } = art;
  const h = width * scene.naturalHeight / scene.naturalWidth;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, width, artHeight);
  ctx.clip();
  if (chapter === 'blue') {
    const { paintShoal, floatJelly } = await import('../home/water');
    paintShoal(ctx, scene, width, artHeight);
    floatJelly(ctx, scene, 784, 310, 570, .1, 0);
  } else {
    const pos = (artHeight - h) * (chapter === 'tide' ? 0 : chapter === 'cover' ? .6 : .47);
    ctx.drawImage(scene, 0, pos, width, h);
    if (chapter === 'duet' && subject) {
      const ground = pos + h * .77;
      ctx.save();
      ctx.translate(720, ground);
      ctx.globalAlpha = .42;
      ctx.scale(1, -.8);
      ctx.drawImage(subject, -247, -464, 490, 490);
      ctx.restore();
      ctx.drawImage(subject, 473, ground - 464, 490, 490);
    }
    if (chapter === 'tide' && subject) {
      ctx.drawImage(subject, 251, 41, 938, 938 * subject.naturalHeight / subject.naturalWidth);
    }
    if (chapter === 'watch') {
      const x = width * .634, y = pos + h * .414;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(0, y - 26);
      ctx.lineTo(0, y + 190);
      const beam = ctx.createLinearGradient(0, y, x, y);
      beam.addColorStop(0, '#ffc66900');
      beam.addColorStop(1, '#fff1beae');
      ctx.fillStyle = beam;
      ctx.fill();
    }
  }
  ctx.restore();
}

function linesFor(ctx: Pen, text: string) {
  const breaker = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('zh', { granularity: 'grapheme' }) : null;
  const output: string[] = [];
  for (const paragraph of text.trim().split(/\r?\n/)) {
    const units = breaker ? Array.from(breaker.segment(paragraph), part => part.segment) : Array.from(paragraph);
    let row = '';
    for (const unit of units) {
      const next = row + unit;
      const size = ctx.measureText(next).width;
      if (size <= 1180 || (size <= 1240 && /^[，。？！、：；」”’）》…,.!?]$/u.test(unit))) {
        row = next;
        continue;
      }
      // Keep short Latin words together, and avoid ending on an opening quote.
      const carry = row.match(/(?:^|\s)([A-Za-z0-9'-]{1,14})$/u)?.[1] ?? row.match(/[「“‘（《]$/u)?.[0] ?? '';
      const tail = /^[A-Za-z0-9'-]$/u.test(unit) || carry.length === 1 ? carry : '';
      output.push(row.slice(0, row.length - tail.length).trimEnd());
      row = tail + unit.trimStart();
    }
    output.push(row);
    if (output.length > 18) throw new RangeError('信有点长，请把正文收在 18 行以内。');
  }
  return output;
}

function postmark(ctx: Pen, stamp: HTMLImageElement) {
  ctx.save();
  ctx.translate(1183, 226);
  ctx.rotate(.11);
  ctx.fillStyle = '#fffefa';
  ctx.fillRect(-121, -139, 242, 278);
  ctx.strokeStyle = '#ad8565';
  ctx.lineWidth = 4;
  ctx.setLineDash([6, 8]);
  ctx.strokeRect(-120, -138, 240, 276);
  ctx.setLineDash([]);
  const sea = ctx.createLinearGradient(0, -120, 0, 120);
  sea.addColorStop(0, '#172638');
  sea.addColorStop(.65, '#ff9860');
  sea.addColorStop(.66, '#965344');
  sea.addColorStop(1, '#222533');
  ctx.fillStyle = sea;
  ctx.fillRect(-102, -119, 204, 238);
  ctx.fillStyle = '#ffe9ae';
  ctx.beginPath();
  ctx.arc(-12, 7, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.drawImage(stamp, -77, -10, 154, 78);
  ctx.strokeStyle = '#ffcc9d';
  ctx.lineWidth = 2;
  for (const y of [59, 70, 82]) {
    ctx.beginPath();
    ctx.ellipse(0, y, (y - 37) * 1.45, 2, -.03, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.translate(1031, 303);
  ctx.rotate(-.14);
  ctx.lineWidth = 4;
  ctx.strokeStyle = red;
  for (const size of [86, 70]) {
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const y of [-23, 0, 23]) {
    ctx.beginPath();
    ctx.moveTo(-289, y);
    for (let i = 0; i < 6; i++) {
      ctx.quadraticCurveTo(-273 + 32 * i, y + (i % 2 ? 23 : -23), -257 + 32 * i, y);
    }
    ctx.stroke();
  }
  ctx.fillStyle = red;
  ctx.beginPath();
  ctx.moveTo(0, -48);
  for (let i = 0; i < 4; i++) {
    ctx.quadraticCurveTo(0, 0, 48, 0);
    ctx.rotate(Math.PI / 2);
  }
  ctx.fill();
  ctx.restore();
}

function margin(ctx: Pen, height: number) {
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, width, height);
  // A subtle tooth in the paper, identical on every export.
  let seed = 741;
  const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  ctx.fillStyle = '#87571f18';
  for (let i = 0; i < 4600; i++) ctx.fillRect(random() * width, random() * height, 1 + random() * 3, 1.4);
  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = i % 2 ? '#314158' : '#ce5d39';
    const x = 16 + 60 * i;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 34, 0);
    ctx.lineTo(x + 18, 21);
    ctx.lineTo(x - 16, 21);
    ctx.fill();
  }
}

export async function renderReply(draft: Draft, date: string, art: Art): Promise<Blob> {
  const [stamp] = await Promise.all([
    image(boat), document.fonts?.load('italic 180px "Tide Italic"').catch(() => {}),
  ]);
  const sheet = document.createElement('canvas');
  const ctx = sheet.getContext('2d');
  if (!ctx) throw new Error();
  ctx.font = '56px ' + display;
  const lines = linesFor(ctx, draft.words);
  const rows = Math.max(6, lines.length);
  const height = 2024 + (rows - 6) * 94;
  sheet.width = width;
  sheet.height = height;
  try {
    ctx.imageSmoothingQuality = 'high';
    margin(ctx, height);
    postmark(ctx, stamp);
    ctx.fillStyle = '#806453';
    ctx.font = '34px monospace';
    ctx.fillText(formatDate(date), 102, 138);
    ctx.fillStyle = red;
    ctx.font = 'italic 188px ' + script;
    ctx.fillText(draft.to.trim() ? 'Dear' : 'For you,', 87, 346, 635);
    if (draft.to.trim()) {
      ctx.font = '56px ' + display;
      ctx.fillStyle = ink;
      ctx.fillText(draft.to.trim() + '，', 104, 465, 1190);
    }
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ddceb9';
    ctx.font = '56px ' + display;
    ctx.fillStyle = ink;
    for (let n = 0; n < rows; n++) {
      const y = 554 + n * 94;
      ctx.beginPath();
      ctx.moveTo(104, y + 24);
      ctx.lineTo(width - 104, y + 24);
      ctx.stroke();
      if (lines[n]) ctx.fillText(lines[n], 104, y, 1232);
    }

    ctx.textAlign = 'right';
    ctx.fillStyle = red;
    ctx.font = 'italic 101px ' + script;
    const name = draft.from.trim();
    const y = height - artHeight - 112;
    if (name) {
      ctx.fillText('Yours,', 1320, y - 61);
      ctx.fillStyle = ink;
      ctx.font = '53px ' + display;
      ctx.fillText(name, 1320, y + 28, 1130);
    } else {
      ctx.fillText('Yours,', 1320, y);
    }
    ctx.translate(0, height - artHeight);
    await paintHorizon(ctx, art);
    return await new Promise<Blob>((resolve, reject) => sheet.toBlob(b => {
      if (b) resolve(b);
      else reject(new Error());
    }, 'image/jpeg', .94));
  } finally {
    sheet.width = sheet.height = 1;
  }
}

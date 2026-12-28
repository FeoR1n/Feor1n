import { encode } from 'uqr';
import type { SiteInfo } from '../../lib/types';
import { formatDate } from '../../lib/time';
import shore from '../../assets/tides/strand.webp';
import dance from '../../assets/tides/dance.webp';
import sky from '../../assets/tides/lighthouse.webp';
import ocean from '../../assets/tides/ocean.webp';
import whale from '../../assets/tides/humpback.webp';
import medusa from '../../assets/tides/medusa.webp';

// These short codes live on saved tickets. Keep them stable across redesigns.
export const editions = [
  { code: 'd', chapter: 'duet', visit: '看双人舞', name: '双人舞', block: 'TWO', script: 'of us',
    line: '天亮以前，再跳一支。', scene: shore, subject: dance },
  { code: 't', chapter: 'tide', visit: '去看鲸', name: '潮汐', block: 'TIDAL', script: 'Notes',
    line: '海风一吹，纸就翻回那一天。', scene: ocean, subject: whale },
  { code: 'n', chapter: 'watch', visit: '去灯塔', name: '夜航', block: 'NIGHT', script: 'Signal',
    line: '隔着海，也认得那盏灯。', scene: sky, subject: null },
  { code: 'b', chapter: 'blue', visit: '去看水母', name: '浮光', block: 'BLUE', script: 'Hour',
    line: '原来海底，也有月亮。', scene: medusa, subject: null },
];

// Four empty modules on each side. Draw whole pixels at both sizes so JPEG
// compression and the phone's downscaler have a clean edge to work with.
function stamp(ctx: CanvasRenderingContext2D, link: string, x: number, y: number) {
  const { data, size } = encode(link, { ecc: 'M', boostEcc: true, border: 4 });
  const unit = Math.floor(300 / size);
  const side = unit * size;
  const code = document.createElement('canvas');
  code.width = code.height = side * 2;
  const pen = code.getContext('2d');
  if (!pen) throw new Error();
  pen.fillStyle = '#fff';
  pen.fillRect(0, 0, code.width, code.height);
  pen.fillStyle = '#141219';
  pen.scale(unit * 2, unit * 2);
  data.forEach((row, j) => row.forEach((dark, i) => {
    if (dark) pen.fillRect(i, j, 1, 1);
  }));
  // Let the ticket's paper show through the white modules. Keep the zoom
  // image on white for a phone scanning another screen.
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(code, Math.round(x - side / 2), Math.round(y - side / 2), side, side);
  ctx.restore();
  return { src: code.toDataURL('image/png'), size };
}

async function load(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

// This print deliberately has its own portrait layout. It uses only bundled
// artwork and the names/dates already on the page. No upload or remote font.
export async function renderKeepsake(edition: number, site: SiteInfo, date: string, day: number, link: string) {
  const { code, scene, subject, line, block, script } = editions[edition];
  const [land, actor, water] = await Promise.all([
    load(scene), subject && load(subject), code === 'b' ? import('./water') : null,
    document.fonts?.load('italic 120px "Tide Italic"').catch(() => {}),
  ]);
  const page = document.createElement('canvas');
  const width = page.width = 1080;
  const height = page.height = 1650;
  const ctx = page.getContext('2d');
  if (!ctx) throw new Error();
  ctx.imageSmoothingQuality = 'high';

  const cream = '#fff9ee', ink = '#231f1b', ember = '#be421e';
  const display = 'Georgia, "Songti SC", "Noto Serif CJK SC", serif';
  function label(text: string, font: string, x: number, y: number, max: number,
    color = ink, align: CanvasTextAlign = 'left') {
    ctx!.font = font;
    ctx!.fillStyle = color;
    ctx!.textAlign = align;
    ctx!.fillText(text, x, y, max);
  }
  function lineAt(y: number, dashed = false) {
    ctx!.save();
    if (dashed) ctx!.setLineDash([14, 10]);
    ctx!.strokeStyle = dashed ? '#9d8e7d' : '#39312c';
    ctx!.lineWidth = 2;
    ctx!.beginPath();
    ctx!.moveTo(53, y);
    ctx!.lineTo(1027, y);
    ctx!.stroke();
    ctx!.restore();
  }
  function star(x: number, y: number, r: number) {
    ctx!.save();
    ctx!.translate(x, y);
    ctx!.fillStyle = ember;
    ctx!.beginPath();
    ctx!.moveTo(-r, 0);
    for (let i = 0; i < 4; i++) {
      ctx!.quadraticCurveTo(0, 0, 0, -r);
      ctx!.rotate(Math.PI / 2);
    }
    ctx!.fill();
    ctx!.restore();
  }

  // Flush artwork with a warm uncoated margin and a perforated tear-off stub.
  ctx.fillStyle = '#f8f1e5';
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.beginPath();
  ctx.rect(37, 37, 1006, 1025);
  ctx.clip();
  const scale = Math.max(1006 / land.naturalWidth, 1025 / land.naturalHeight);
  const w = land.naturalWidth * scale, h = land.naturalHeight * scale;
  if (water) water.paintShoal(ctx, land, 1080, 1110);
  else ctx.drawImage(land, 37 + (1006 - w) / 2, 37, w, h);
  const dancePrint = edition === 0;
  const base = dancePrint ? ink : cream;
  const glow = ctx.createLinearGradient(0, 774, 0, 1062);
  glow.addColorStop(0, 'rgba(9,6,11,0)');
  glow.addColorStop(1, 'rgba(6,7,15,.78)');

  if (edition === 1) {
    const inkWash = ctx.createLinearGradient(0, 30, 0, 219);
    inkWash.addColorStop(0, '#020a15a8');
    inkWash.addColorStop(1, '#020a1500');
    ctx.fillStyle = inkWash;
    ctx.fillRect(37, 37, 1006, 190);
  }
  label(['05', '01', '04', '06'][edition] + '    /    ' + editions[edition].name, '31px monospace', 85, 123, 460, base);
  label(formatDate(date), '31px monospace', 995, 123, 360, base, 'right');
  ctx.save();
  ctx.font = '900 270px Arial, sans-serif';
  const typeSize = ctx.measureText(block);
  ctx.translate(540, dancePrint ? 400 : 367);
  ctx.scale(932 / typeSize.width, (dancePrint ? 212 : 184) / (typeSize.actualBoundingBoxAscent || 198));
  label(block, ctx.font, 0, 0, typeSize.width + 1, base, 'center');
  ctx.restore();

  if (actor && dancePrint) {
    ctx.save();
    ctx.translate(540, 817);
    ctx.scale(1, -.84);
    ctx.globalAlpha = .5;
    ctx.drawImage(actor, -305, -603, 610, 610);
    ctx.restore();
    ctx.drawImage(actor, 235, 232, 610, 610);
  } else if (actor) {
    ctx.drawImage(actor, 62, 284, 956, 956 * actor.naturalHeight / actor.naturalWidth);
  } else if (water) {
    water.floatJelly(ctx, land, 590, 487, 638, .35, 0);
  } else {
    const x = 37 + (1006 - w) / 2 + w * .634, y = 37 + h * .414;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(37, y - 132);
    ctx.lineTo(37, y + 35);
    const beam = ctx.createLinearGradient(37, 0, x, 0);
    beam.addColorStop(0, '#ffd49300');
    beam.addColorStop(1, '#ffe8ad99');
    ctx.fillStyle = beam;
    ctx.fill();
  }
  ctx.fillStyle = glow;
  ctx.fillRect(37, 774, 1006, 290);
  ctx.save();
  ctx.translate(edition === 2 ? 101 : 529, [872, 818, 646, 812][edition]);
  ctx.rotate(-.14);
  ctx.shadowColor = '#210d0844';
  ctx.shadowBlur = 8;
  label(script, 'italic 225px "Tide Italic", serif', 0, 0, edition === 2 ? 560 : 460, dancePrint ? cream : '#ffb482');
  ctx.restore();
  label(line, '37px ' + display, 90, 990, 900, cream);
  ctx.restore();

  label('ADMIT TWO', 'bold 30px monospace', 56, 1140, 395);
  label(site.title, 'bold 34px Arial, sans-serif', 1026, 1140, 490, ink, 'right');
  lineAt(1177);
  label(site.boyName, '68px ' + display, 490, 1280, 435, ink, 'right');
  star(540, 1257, 28);
  label(site.girlName, '68px ' + display, 589, 1280, 435);
  const tear = 1330;
  lineAt(tear, true);
  ctx.fillStyle = '#27201b';
  for (const edge of [0, width]) {
    ctx.beginPath();
    ctx.arc(edge, tear, 22, 0, 2 * Math.PI);
    ctx.fill();
  }
  label('SINCE    /    ' + formatDate(site.loveStartedAt), '30px monospace', 56, 1415, 635);
  label(day > 0 ? 'DAY  ' + String(day).padStart(3, '0') : 'PRELUDE', 'bold 75px monospace', 53, 1520, 635, ember);
  label('扫码回到这一天   →', '32px ' + display, 56, 1597, 635);
  const qr = stamp(ctx, link, 887, (height + tear) / 2);

  const blob = await new Promise<Blob | null>(resolve => page.toBlob(resolve, 'image/jpeg', .95));
  page.width = 0;
  if (!blob) throw new Error();
  return { blob, qr };
}

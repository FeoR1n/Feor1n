import type { SiteInfo } from '../../lib/types';
import { formatDate } from '../../lib/time';
import shore from '../../assets/tides/strand.webp';
import dance from '../../assets/tides/dance.webp';
import sky from '../../assets/tides/lighthouse.webp';
import ocean from '../../assets/tides/ocean.webp';
import whale from '../../assets/tides/humpback.webp';

export const editions = [
  { name: '双人舞', block: 'TWO', script: 'of us', line: '天亮以前，再跳一支。', scene: shore, subject: dance },
  { name: '潮汐', block: 'TIDAL', script: 'Notes', line: '海风一吹，纸就翻回那一天。', scene: ocean, subject: whale },
  { name: '夜航', block: 'NIGHT', script: 'Signal', line: '隔着海，也认得那盏灯。', scene: sky, subject: null },
];

async function load(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

// This print deliberately has its own portrait layout. It uses only bundled
// artwork and the names/dates already on the page. No upload or remote font.
export async function renderKeepsake(edition: number, site: SiteInfo, today: string, day: number) {
  const { scene, subject, line, block, script } = editions[edition];
  const [land, actor] = await Promise.all([
    load(scene), subject && load(subject),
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
  ctx.drawImage(land, 37 + (1006 - w) / 2, 37, w, h);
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
  label(['05', '01', '04'][edition] + '    /    ' + editions[edition].name, '31px monospace', 85, 123, 460, base);
  label(formatDate(today), '31px monospace', 995, 123, 360, base, 'right');
  ctx.save();
  ctx.font = '900 270px Arial, sans-serif';
  const typeSize = ctx.measureText(block);
  ctx.translate(540, dancePrint ? 400 : 367);
  ctx.scale(932 / typeSize.width, (dancePrint ? 212 : 184) / (typeSize.actualBoundingBoxAscent || 198));
  label(block, ctx.font, 0, 0, typeSize.width + 1, base, 'center');
  ctx.restore();

  if (actor && dancePrint) {
    ctx.save();
    ctx.translate(540, 835);
    ctx.scale(1, -.84);
    ctx.globalAlpha = .5;
    ctx.drawImage(actor, -305, -603, 610, 610);
    ctx.restore();
    ctx.drawImage(actor, 235, 232, 610, 610);
  } else if (actor) {
    ctx.drawImage(actor, 62, 284, 956, 956 * actor.naturalHeight / actor.naturalWidth);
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
  ctx.translate(edition === 2 ? 101 : 529, [872, 818, 646][edition]);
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
  label(site.boyName, '68px ' + display, 490, 1290, 435, ink, 'right');
  star(540, 1267, 28);
  label(site.girlName, '68px ' + display, 589, 1290, 435);
  lineAt(1370, true);
  ctx.fillStyle = '#27201b';
  for (const edge of [0, width]) {
    ctx.beginPath();
    ctx.arc(edge, 1370, 22, 0, 2 * Math.PI);
    ctx.fill();
  }
  label('SINCE    /    ' + formatDate(site.loveStartedAt), '30px monospace', 56, 1465, 575);
  label(day > 0 ? 'DAY  ' + String(day).padStart(3, '0') : 'PRELUDE', 'bold 73px monospace', 53, 1572, 562, ember);
  // A decorative run of bars, independent of personal information.
  let x = 679;
  ctx.fillStyle = ink;
  for (let i = 0; x < 1015; i++) {
    const bar = [3, 9, 2, 4, 8, 5, 2, 12, 2, 6, 3][i % 11];
    ctx.fillRect(x, 1447, bar, 122);
    x += bar + (i % 4 === 0 ? 8 : 4);
  }

  const blob = await new Promise<Blob | null>(resolve => page.toBlob(resolve, 'image/jpeg', .95));
  page.width = 0;
  if (!blob) throw new Error();
  return blob;
}

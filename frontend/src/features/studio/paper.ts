import type { Photo } from '../../components/viewer/PhotoPrint';

export interface Frame { x: number; y: number; w: number; h: number }
export const formats = {
  letter: { name: '明信片', w: 1350, h: 1710, windows: [{ x: 60, y: 60, w: 1230, h: 1230 }] },
  sleeve: { name: '唱片', w: 1600, h: 1600, windows: [{ x: 0, y: 0, w: 1600, h: 1600 }] },
  strip: { name: '三连拍', w: 1180, h: 2580, windows: [75, 825, 1575].map(y => ({ x: 96, y, w: 988, h: 695 })) },
  lock: { name: '锁屏', w: 1290, h: 2796, windows: [{ x: 0, y: 0, w: 1290, h: 2796 }] },
  twin: { name: '双人屏', w: 2580, h: 2796, windows: [{ x: 0, y: 0, w: 2580, h: 2796 }] },
};
export type Format = keyof typeof formats;
export type Tone = '原色' | '暖调' | '黑白';
export type Inscription = '署名' | '匿名' | '无字';
export type Negative = Photo & { uploadedOn?: string };
export type Crop = { x: number; y: number; zoom: number; turns: number };
export type Field = { image: HTMLCanvasElement; crop: Crop; frame: Frame };
export type Proof = {
  format: Format;
  caption: string;
  date: string;
  signature: string;
  names: [string, string];
  pair: [string, string];
  writing: Inscription;
  tone: Tone;
  fields: Field[];
};
export const original: Crop = { x: .5, y: .5, zoom: 1, turns: 0 };
export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
export const modes = Object.keys(formats) as Format[];

// Store the centre of the aperture as a fraction of the rotated negative.
// A preview and its print use identical crop coordinates, regardless of DPR.
export function geometry({ crop, image, frame }: Field) {
  const w = crop.turns % 2 ? image.height : image.width;
  const h = crop.turns % 2 ? image.width : image.height;
  const scale = Math.max(frame.w / w, frame.h / h) * crop.zoom;
  const edgeX = frame.w / (2 * w * scale);
  const edgeY = frame.h / (2 * h * scale);
  const x = clamp(crop.x, edgeX, 1 - edgeX);
  const y = clamp(crop.y, edgeY, 1 - edgeY);
  return { x, y, w: w * scale, h: h * scale, scale };
}

export function constrain(field: Field, change: Partial<Crop>): Crop {
  const crop = { ...field.crop, ...change };
  crop.zoom = clamp(crop.zoom, 1, 3.5);
  const { x, y } = geometry({ ...field, crop });
  return { ...crop, x, y };
}

export function place(ctx: CanvasRenderingContext2D, field: Field, tone: Tone) {
  const { image, crop, frame: { x, y, w, h } } = field;
  const pos = geometry(field);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.save();
  ctx.translate(x + w / 2 + (.5 - pos.x) * pos.w, y + h / 2 + (.5 - pos.y) * pos.h);
  ctx.rotate(crop.turns * Math.PI / 2);
  ctx.scale(pos.scale, pos.scale);
  ctx.drawImage(image, -image.width / 2, -image.height / 2);
  ctx.restore();
  if (tone === '黑白') {
    ctx.globalCompositeOperation = 'saturation';
    ctx.fillStyle = '#888';
    ctx.fillRect(x, y, w, h);
  } else if (tone === '暖调') {
    const amber = ctx.createLinearGradient(x, y, x + w, y + h);
    amber.addColorStop(0, '#ffa042a6');
    amber.addColorStop(1, '#f8694980');
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = amber;
    ctx.fillRect(x, y, w, h);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#522b2d1a';
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();
}

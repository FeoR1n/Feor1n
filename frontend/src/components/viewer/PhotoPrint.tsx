import { useState, type CSSProperties, type RefObject } from 'react';
import { Aperture, LoaderCircle, PenLine, RefreshCw } from 'lucide-react';

export interface Photo {
  url: string;
  caption?: string | null;
  uploadedAt?: string;
  takenOn?: string;
  thumb?: string;
}

export const frameNumber = (n: number) => String(n).padStart(2, '0');

function dimensions(image?: HTMLImageElement | null) {
  return image?.naturalWidth ? { w: image.naturalWidth, h: image.naturalHeight } : undefined;
}

// Only an unedited exhibition print gets a line from the sample series.
// A caption saved by the couple always stands on its own.
const samples = [
  ['山间日落', '太阳沉下去以后，\n山又亮了三分钟。'],
  ['海风很轻', '船开走了，\n海面上还留着一条小路。'],
  ['回家的路口', '差一盏绿灯，\n我们就把黄昏走完了。'],
  ['十月银杏', '书合上的时候，\n十月也夹在里面。'],
  ['六月林间', '风过树梢，\n光在地上走。'],
  ['下午的咖啡', '坐了整整一下午，\n看树影爬过两只杯子。'],
  ['沙丘与风', '走到沙丘背面，\n风已经擦掉了来路。'],
  ['极光之夜', '北方的夜很长。\n灯火在水里，又亮了一遍。'],
  ['四月樱花', '船桨划开四月，\n花瓣又聚在一起。'],
  ['十二月落雪', '雪停了。\n山里还有一棵树在下雪。'],
  ['雨天车窗', '雨滴在玻璃上赛跑。\n我们押了同一颗。'],
  ['薰衣草田', '太阳落到花梢，\n风有了颜色。'],
];

const journal = new Map([
  ['first', ['快门响之前', '一共拍了七张。\n我们留下了笑场的那一张。']],
  ['rail', ['靠窗的座位', '橘子分给你一半，\n窗外的海也是。']],
  ['supper', ['晚饭', '汤还冒着热气。\n你把碗里的荷包蛋拨给我。']],
  ['cake', ['两支蜡烛', '你说，\n留一支给明年。']],
  ['walk', ['潮水来过', '回头一看，\n脚印只剩下近处的几双。']],
  ['ordinary', ['寻常日子', '衬衫晾在窗外。\n猫把下午睡得很长。']],
]);

function journalText(photo: Photo) {
  if (photo.caption) return;
  const name = /^\/assets\/journal\/([a-z]+)\.webp$/.exec(photo.url)?.[1];
  return name ? journal.get(name) : undefined;
}

export function printTitle(photo: Photo, number: number) {
  return photo.caption || journalText(photo)?.[0] || 'Frame ' + frameNumber(number);
}

function inscription(photo: Photo) {
  const id = /^\/gallery-samples\/sample-(\d\d)\.webp(?:\?v=\d+)?$/.exec(photo.url)?.[1];
  const entry = id && samples[Number(id) - 1];
  return entry && entry[0] === photo.caption ? entry[1] : journalText(photo)?.[1] ?? photo.caption;
}

export function PhotoPrint({ photo, source, preview, number, title, mount, flipped, onEdit, onLight, onReady }: {
  photo: Photo; source?: HTMLImageElement | null; preview?: string; number: number; title?: string;
  mount: RefObject<HTMLDivElement>; flipped: boolean; onEdit?: () => void;
  onLight: (element: HTMLImageElement) => void; onReady: (ok: boolean) => void;
}) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [size, setSize] = useState(() => dimensions(source));
  const [brokenPreview, setBrokenPreview] = useState(false);
  const text = inscription(photo);
  const placeholder = preview && !brokenPreview && status !== 'ready';
  return (
    <div data-print="" className="photo-mount" ref={mount}
      style={{ '--ratio': size ? size.w / size.h : 1 } as CSSProperties}>
      <div className="photo-tilt">
        <div className="photo-paper">
          <div className="photo-face" aria-hidden={flipped}>
            {placeholder && <img className="photo-low" src={preview} draggable={false} alt=""
              onError={() => setBrokenPreview(true)}
              onLoad={e => {
                setSize(dimensions(e.currentTarget));
                onLight(e.currentTarget);
              }} />}
            {status !== 'failed' &&
              <img className="photo-high" src={photo.url} decoding="async" alt={photo.caption || journalText(photo)?.[0] || '第 ' + number + ' 张照片'}
                draggable={false} style={{ opacity: status === 'ready' ? 1 : 0 }}
                onLoad={e => {
                  setSize(dimensions(e.currentTarget));
                  onLight(e.currentTarget);
                  setStatus('ready');
                  onReady(true);
                }}
                onError={() => { setStatus('failed'); onReady(false); }} />}
            {status === 'ready' && <div className="photo-glint" aria-hidden="true" />}
            {status === 'loading' && !placeholder && <LoaderCircle className="photo-loading" aria-label="正在加载照片" />}
            {status === 'failed' && !flipped && <div role="alert">
              <span>{placeholder ? '当前显示预览图' : '照片暂时无法显示'}</span>
              <button type="button" onPointerDown={e => e.stopPropagation()} onClick={() => setStatus('loading')}>
                <RefreshCw /> 重试
              </button>
            </div>}
          </div>
          <div className="photo-reverse" aria-hidden={!flipped}>
            <div className="postmark">
              <span>{title || '手记'}</span>
              {preview ? <div className="print-stamp" aria-hidden="true">
                <img src={preview} alt="" draggable={false} />
                <svg viewBox="0 0 105 48">
                  <circle cx="79" cy="23" r="20" /><circle cx="79" cy="23" r="16" />
                  {[12, 19, 26].map(y => <path key={y} d={'M0 ' + y + 'q8-5 16 0t16 0t16 0t16 0'} />)}
                </svg>
              </div> : <Aperture />}
            </div>
            <p data-length={text && text.length > 40 ? 'long' : 'short'} tabIndex={flipped && text && text.length > 40 ? 0 : undefined}
              onPointerDown={e => {
                if (e.currentTarget.scrollHeight > e.currentTarget.clientHeight + 1) e.stopPropagation();
              }}>
              {text || 'No. ' + frameNumber(number)}
            </p>
            {flipped && onEdit && <button type="button" className="edit-inscription" onPointerDown={e => e.stopPropagation()} onClick={onEdit}>
              <PenLine />{photo.caption ? '改题注' : '写题注'}
            </button>}
            <div className="print-meta">
              <span>{photo.takenOn || (photo.uploadedAt ? '入册  ' + photo.uploadedAt : 'No. ' + frameNumber(number))}</span>
              {status === 'ready' && size && <span>{size.w} × {size.h} px</span>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Match a cropped wall thumbnail without stretching the original. The clip
// opens while the print travels. An offscreen origin uses a short lift.
export function printFlight(paper: HTMLElement, thumbnail: HTMLImageElement | null | undefined) {
  const from = thumbnail?.naturalWidth && thumbnail.isConnected ? thumbnail.getBoundingClientRect() : null;
  const to = paper.getBoundingClientRect();
  if (!from || !from.width || !to.width || from.bottom < 0 || from.top > innerHeight ||
    from.left > innerWidth || from.right < 0) {
    return { transform: 'perspective(1100px) translateY(40px) rotateX(9deg) scale(.84)', opacity: 0 };
  }
  const scale = Math.max(from.width / to.width, from.height / to.height);
  const x = from.x - to.x + (from.width - to.width) / 2;
  const y = from.y - to.y + (from.height - to.height) / 2;
  const clipX = Math.max(0, (to.width - from.width / scale) / 2);
  const clipY = Math.max(0, (to.height - from.height / scale) / 2);
  return {
    transform: 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + scale + ')',
    clipPath: 'inset(' + clipY + 'px ' + clipX + 'px round 3px)',
  };
}

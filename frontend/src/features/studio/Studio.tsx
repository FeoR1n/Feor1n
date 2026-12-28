import { useEffect, useLayoutEffect, useRef, useState, type MutableRefObject } from 'react';
import { inscription } from '../../components/viewer/notes';
import { makePrint, usePrintShare, type PrintImage } from '../../components/usePrintShare';
import { ArrowLeft, ArrowUpRight, Check, Crop, Download, Image, LayoutTemplate, PenLine, X } from 'lucide-react';
import { useBootstrap } from '../../context/BootstrapContext';
import { api } from '../../lib/api';
import type { StudioSource } from './StudioEntry';
import { constrain, formats, modes, type Crop as Position, type Format, type Inscription,
  type Negative, type Proof, type Tone } from './paper';
import { art, framing, samples, useFileURLs, useNegatives } from './negatives';
import { develop } from './expose';
import { Workbench } from './Workbench';
import { Composition, Layouts, Photos, Words } from './Tools';
import './studio.css';

type Exit = { close: () => void; back: MutableRefObject<(() => void) | undefined> };
type StudioProps = StudioSource & Exit;
type Action = '版式' | '选片' | '构图' | '题字';
type Slot = { photo: Negative; positions: Partial<Record<Format, Position>> };
const tools = [['版式', LayoutTemplate], ['选片', Image], ['构图', Crop], ['题字', PenLine]] as const;

export default function Studio({ photos, index = 0, albumId, close, back }: StudioProps) {
  const [items, setItems] = useState<Negative[] | undefined>(photos ?? (albumId ? undefined : []));
  const [failure, setFailure] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!albumId || photos) return;
    const controller = new AbortController();
    setFailure(false);
    api.album(albumId, controller.signal).then(data => {
      if (!controller.signal.aborted) setItems(data.photos);
    }).catch(() => { if (!controller.signal.aborted) setFailure(true); });
    return () => controller.abort();
  }, [albumId, photos, retry]);
  if (!items) return <div className="studio-status">
    {failure ? <><p>暂时没有读到相册。</p>
      <button type="button" onClick={() => setRetry(n => n + 1)}>重试</button>
      <button type="button" onClick={() => setItems([])}>用样片和手机照片</button>
    </> : <span role="status">正在打开相册…</span>}
    <button type="button" onClick={close}>返回</button>
  </div>;
  return <Editor items={items.length ? items : samples} start={index} close={close} back={back} />;
}

function Editor({ items, start, close, back }: Exit & { items: Negative[]; start: number }) {
  const { data } = useBootstrap();
  const [tool, show] = useState<Action>('版式');
  const [mode, setMode] = useState<Format>('letter');
  const [slots, setSlots] = useState<Slot[]>(() => Array.from({ length: 3 }, (_, i) => ({
    photo: items[(start + i) % items.length], positions: {},
  })));
  const [active, select] = useState(0);
  const [tone, setTone] = useState<Tone>('原色');
  const [writing, setWriting] = useState<Inscription>('署名');
  const [lines, setPair] = useState<[string, string]>();
  const [swap, flip] = useState(false);
  const [note, setNote] = useState<string>();
  const [chosen, setChosen] = useState<string>();
  const [printing, setPrinting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<PrintImage[]>();
  const alive = useRef(true);
  const title = useRef<HTMLHeadingElement>(null);
  const all = slots.map(slot => slot.photo);
  const local = useFileURLs(all);
  const { windows, name, w, h } = formats[mode];
  const { images, error: failed, retry } = useNegatives(all.slice(0, windows.length));
  const site = data!.site;
  const twin = mode === 'twin';
  const sides = twin ? ['左图', '右图'] : ['图片'];
  const share = usePrintShare(twin ? '左右两张壁纸' : name, result?.[0], result?.[1]);
  const sheet = twin ? w / 2 : w;
  const names: [string, string] = writing !== '署名' ? ['', '']
    : swap ? [site.boyName, site.girlName] : [site.girlName, site.boyName];
  const first = all[0];
  const pair: [string, string] = lines ?? art.find(item => item.url === first.url)?.pair ?? ['你看海。', '我看你。'];
  const date = chosen ?? (first.takenOn || first.uploadedOn || first.uploadedAt || data!.today).slice(0, 10);
  const caption = note ?? Array.from(inscription(first)?.trim().replaceAll('\n', '') ||
    '再走一小段，天还亮。').slice(0, 32).join('');
  const proof: Proof | undefined = images ? {
    fields: windows.map((frame, i) => ({ frame, image: images[i], crop: slots[i].positions[mode] ?? framing(all[i], mode) })),
    format: mode, caption, tone, writing, date, pair, names,
    signature: writing === '署名' ? site.boyName + '  &  ' + site.girlName : '',
  } : undefined;

  useLayoutEffect(() => {
    back.current = result ? () => setResult(undefined) : undefined;
    title.current!.focus({ preventScroll: true });
    return () => {
      back.current = undefined;
      result?.forEach(({ url }) => URL.revokeObjectURL(url));
    };
  }, [result, back]);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  function layout(next: Format) {
    select(0);
    setError('');
    setMode(next);
  }

  function update(n: number, position: Position) {
    setSlots(old => old.map((slot, i) => i === n
      ? { ...slot, positions: { ...slot.positions, [mode]: position } } : slot));
  }

  function replace(photos: Negative[]) {
    setError('');
    // Choosing several files fills the strip in selection order. A single
    // choice only replaces the highlighted frame, leaving other crops intact.
    const startAt = photos.length === 3 ? 0 : active;
    setSlots(old => old.map((slot, i) => {
      const photo = photos[(i - startAt + 3) % 3];
      return photo && photo.url !== slot.photo.url ? { photo, positions: {} } : slot;
    }));
  }

  async function print() {
    if (!proof || printing) return;
    setPrinting(true);
    setError('');
    try {
      await document.fonts?.load('italic 64px "Tide Italic"').catch(() => {});
      if (!alive.current) return;
      const prints = await develop(proof);
      if (alive.current) setResult(prints.map((blob, i) => makePrint(blob,
        name + (twin ? '-' + sides[i] : '') + (writing === '无字' ? '' : '-' + date) + '.jpg')));
    } catch {
      if (alive.current) setError('暂时无法出片，请换一张照片再试');
    } finally {
      if (alive.current) setPrinting(false);
    }
  }
  const valid = writing === '无字' || /^\d{4}-\d{2}-\d{2}$/.test(date);
  const prompt = twin ? '一张照片，两块屏幕 · 在中线分开'
    : mode === 'strip' ? '点选一格，拖动画面或双指缩放'
    : mode === 'lock' ? '上方留给时钟 · 拖动或双指缩放' : '拖动画面 · 双指缩放';
  const props = { items, shots: all, active, select, replace, local, sample: items === samples };
  const field = proof?.fields[active];
  const freeze = printing ? { inert: '' } : {};
  const size = (twin ? '2 × ' : '') + sheet + ' × ' + h;
  return (
    <div className="studio-room" data-ready={!!result} data-mode={mode}>
      <header className="studio-head">
        {result ? <button type="button" aria-label="返回编辑" onClick={() => setResult(undefined)}><ArrowLeft />调整</button>
          : <button type="button" aria-label="关闭冲印室" onClick={close}><X /></button>}
        <h2 ref={title} tabIndex={-1}>{result ? '已出片' : '冲印室'} <small lang="en">DARKROOM</small></h2>
        {result ? <button type="button" className="studio-done" onClick={close}><Check />完成</button>
          : <button type="button" className="studio-done" disabled={!proof || printing || !valid}
              onClick={print}>{printing ? '显影中' : '出片'} <ArrowUpRight /></button>}
      </header>
      {result ? <>
        <div className="studio-output">
          {result.map(({ url }, i) => <img key={url} src={url} width={sheet} height={h}
            alt={name + (twin ? sides[i] : '成片') + '，长按可以保存'} />)}
        </div>
        <div className="studio-delivery">
          <span>{name} &nbsp; / &nbsp; {size} &nbsp; JPG</span>
          <div>
            {result.map(({ url, name: file }, i) =>
              <a key={url} href={url} download={file}><Download /> 保存{sides[i]}</a>)}
            {share.button}
          </div>
          <p role="status">{share.hint ?? (twin ? '可分别长按保存 · 设置锁屏时保持相同缩放' : '也可以长按图片保存')}</p>
        </div>
      </> : <>
        <div className="studio-table" {...freeze}>
          <div className="studio-easel">
            {failed !== undefined ? <div className="studio-trouble" role="alert">
              <p>{mode === 'strip' ? '第 ' + (failed + 1) + ' 格' : '这张照片'}暂时无法显影</p>
              <p>试试从手机选择 JPG、PNG 或 WebP 图片</p>
              <button type="button" onClick={retry}>重试</button>
              <button type="button" onClick={() => { select(failed); show('选片'); }}>换一张</button>
            </div> : !proof ? <span role="status">正在显影…</span>
              : <Workbench key={mode} proof={proof} mode={mode} active={active} select={select} update={update}
                  failed={() => setError('画面暂时无法显示，请换一张照片')} />}
          </div>
          <p className="studio-hint" role="status">
            {error || (!valid ? '请补上成片日期' : !twin && items === samples && samples.includes(first) && tool === '版式'
              ? '样片预览 · 在选片里换上自己的照片' : prompt)}
          </p>
        </div>
        <div className="studio-tools" {...freeze}>
          <div className="studio-spec">
            <div><span lang="en">PRINT &nbsp; 0{modes.indexOf(mode) + 1} / 0{modes.length}</span><i />{size} px</div>
            <h3>{name} <em lang="en">{['Yours,', 'Side A', 'Three', 'Always', 'Together'][modes.indexOf(mode)]}</em></h3>
            <p>{twin ? '并排时，恰好牵上手。在题字里写两句话，或对调左右署名。'
              : mode === 'strip' ? '点选一格就能单独换片。一次选三张，按顺序排好。'
              : mode === 'lock' ? '上方留给时钟。想要整幅照片，在题字里切到无字。'
              : mode === 'sleeve' ? '印一张正方形封面。黑胶唱片只在预览时露面。'
              : '选一张照片，写一句想寄出的话。邮戳上的日期也可以改。'}</p>
          </div>
          <div role="group" className="studio-tabs" aria-label="冲印工具">
            {tools.map(([label, Icon]) => <button key={label} type="button" aria-pressed={tool === label}
              onClick={() => show(label)}><Icon />{label}</button>)}
          </div>
          <div className="studio-options" key={tool}>
            {tool === '版式' ? <Layouts mode={mode} onChange={layout} />
              : tool === '选片' ? <Photos {...props} strip={mode === 'strip'} />
              : tool === '题字' ? <Words text={caption} date={date} writing={writing} setText={setNote}
                  setDate={setChosen} setWriting={setWriting}
                  twin={twin ? { pair, setPair, swap: () => flip(s => !s) } : undefined} />
              : field ? <Composition crop={field.crop} tone={tone} onTone={setTone}
                  onReset={() => update(active, framing(all[active], mode))}
                  onCrop={crop => update(active, constrain(field, crop))} />
                : <button type="button" onClick={() => show('选片')}>先选照片</button>}
          </div>
          <p className="studio-local">在本机出片，不上传照片，也不修改原件。</p>
        </div>
      </>}
    </div>
  );
}

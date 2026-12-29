import { useEffect, useLayoutEffect, useRef, useState, type ReactElement } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowUpRight, Check, Download, Feather, RefreshCw, X } from 'lucide-react';
import { makePrint, usePrintShare, type PrintImage } from '../../components/usePrintShare';
import { formatDate } from '../../lib/time';
import { loadArt, paintHorizon, papers, photoHeight, renderReply, type Draft } from './stationery';
import './reply.css';

const openings = [
  '太阳短暂地眨了一下眼。\n再睁开，海边还是我们两个。',
  '有些话游得很慢。\n写到你读到这里，正好靠岸。',
  '海上的灯一明一暗。\n亮起来的时候，像你在门口等我。',
  '清早的沙滩还没有脚印。\n借我一只手，我们去画个圈。',
  '如果月光也会游泳，\n今夜，它大概就住在这片海里。',
  '我翻出这张照片，又想起一件小事。\n拍完以后，你还牵着我的手。',
  '今天散步，比往常多走了一站。\n想把沿途的花店都念给你听。',
  '有件小事，\n想留到下次见面，贴着你的耳朵说。',
  '下次去海边，带上两只空瓶子。\n一只装风，另一只也装风。',
  '今天看见一场很短的雨。\n短得只够我们在屋檐下，站得近一点。',
  '把这页折两折，放进你的口袋。\n路上闷了，就拆开看一眼。',
];

type Props = { date: string; photo?: HTMLImageElement; draft: Draft; setDraft: (draft: Draft) => void; close: () => void };
type Scene = Awaited<ReturnType<typeof loadArt>>;

function paperName(index: Draft['paper']) {
  return index === 'photo' ? '相片' : papers[index].name;
}

function PhotoSwatch({ photo }: { photo: HTMLImageElement }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const factor = Math.max(174 / photo.naturalWidth, 112 / photo.naturalHeight);
    const w = photo.naturalWidth * factor, h = photo.naturalHeight * factor;
    ref.current?.getContext('2d')?.drawImage(photo, (174 - w) / 2, (112 - h) / 2, w, h);
  }, [photo]);
  return <canvas width="174" height="112" ref={ref} />;
}

function Horizon({ index, photo, ready }: {
  index: Draft['paper']; photo?: HTMLImageElement; ready: (scene: Scene | null) => void;
}) {
  const height = index === 'photo' && photo ? photoHeight(photo) : 704;
  const surface = useRef<HTMLCanvasElement>(null);
  const [retry, setRetry] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    const ctx = surface.current?.getContext('2d');
    void loadArt(index, photo).then(async scene => {
      if (!active) return;
      if (!ctx) throw new Error();
      ctx.setTransform(.5, 0, 0, .5, 0, 0);
      await paintHorizon(ctx, scene);
      if (active) ready(scene);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [index, photo, ready, retry]);
  return <div className="letter-horizon" style={{ aspectRatio: '1440 / ' + height }}>
    <canvas ref={surface} width="720" height={height / 2} role="img" aria-label={paperName(index) + '信纸'} />
    {failed && <button type="button" onClick={() => { setFailed(false); setRetry(n => n + 1); }}>
      <RefreshCw />重新加载插画
    </button>}
  </div>;
}

export default function Reply({ date, photo, draft, setDraft, close }: Props): ReactElement {
  const ref = useRef<HTMLDialogElement>(null);
  const [print, setPrint] = useState<PrintImage>();
  const [art, setArt] = useState<Scene | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const mounted = useRef(false);
  const share = usePrintShare('信纸', print);
  const sample = openings.indexOf(draft.words);
  const blank = !draft.words.trim();
  const name = paperName(draft.paper);
  const start = draft.paper === 'photo' ? papers.length : draft.paper;
  const exit = () => print ? setPrint(undefined) : close();
  const edit = (part: Partial<Draft>) => {
    setError('');
    if ('paper' in part && draft.paper !== part.paper) setArt(null);
    setDraft({ ...draft, ...part });
  };

  useLayoutEffect(() => {
    const node = ref.current!;
    mounted.current = true;
    node.showModal();
    return () => { mounted.current = false; node.close(); };
  }, []);
  useLayoutEffect(() => {
    ref.current?.querySelector('h2')?.focus({ preventScroll: true });
    ref.current?.scrollTo(0, 0);
  }, [print]);
  useEffect(() => () => { if (print) URL.revokeObjectURL(print.url); }, [print]);

  async function develop() {
    if (busy || !art || blank) return;
    setBusy(true);
    setError('');
    try {
      const blob = await renderReply(draft, date, art);
      if (mounted.current) setPrint(makePrint(blob, '海边的信-' + date + '-' + name + '.jpg'));
    } catch (reason) {
      if (mounted.current) setError(reason instanceof RangeError ? reason.message : '这张信纸没能印好，请再试一次。');
    } finally {
      if (mounted.current) setBusy(false);
    }
  }

  return createPortal(
    <dialog ref={ref} className="reply-desk" aria-label="写一封信" data-print={!!print}
      onClick={event => { event.stopPropagation(); if (event.target === event.currentTarget) exit(); }}
      onPointerDown={e => e.stopPropagation()}
      onKeyDown={e => {
        e.stopPropagation();
        // Repeated native dialog cancels may stop being cancellable. Treat
        // Escape as one step back while the reader is checking the print.
        if (e.key === 'Escape' && !e.nativeEvent.isComposing) {
          e.preventDefault();
          if (!e.repeat) exit();
        }
      }}
      onCancel={e => {
        e.stopPropagation();
        if (!e.cancelable) return close();
        e.preventDefault();
        exit();
      }}
      onClose={e => { if (!e.currentTarget.open) close(); }}>
      <div className="reply-body">
        <div className="reply-top">
          <h2 tabIndex={-1}><Feather />{print ? '信纸预览' : '写一封信'}</h2>
          <button type="button" aria-label="收起信纸" onClick={close}><X /></button>
        </div>
        {print ? <div className="reply-finished">
          <img src={print.url} alt={name + ' · ' + formatDate(date) + ' 的信'} />
          <div className="reply-tools">
            <button type="button" onClick={exit}><ArrowLeft />接着写</button>
            {share.button}
            <a download={print.name} href={print.url}><Download />保存</a>
          </div>
          <p role="status">{share.hint ?? '长按图片也可以保存'}</p>
        </div> : <>
          <div className="paper-select" data-attached={!!photo} role="group" aria-label="选择信纸">
            {photo && <button type="button" aria-pressed={draft.paper === 'photo'} disabled={busy}
              onClick={() => edit({ paper: 'photo' })}>
              <span aria-hidden="true"><PhotoSwatch photo={photo} />{draft.paper === 'photo' && <Check />}</span>
              相片
            </button>}
            {papers.map((p, i) => <button key={p.chapter} type="button" aria-pressed={i === draft.paper}
              onClick={() => edit({ paper: i })} disabled={busy}>
              <span aria-hidden="true" style={{ backgroundPositionY: [0, 1, 5, 6, 7][i] * 100 / 7 + '%' }}>
                {i === draft.paper && <Check />}
              </span>{p.name}
            </button>)}
          </div>
          <div className="reply-page">
            <div className="reply-greeting">
              <em lang="en">Dear</em>
              <time dateTime={date}>{formatDate(date)}</time>
            </div>
            <input aria-label="称呼" type="text" autoComplete="off" maxLength={22} placeholder="写给谁（选填）"
              value={draft.to} disabled={busy} onChange={e => edit({ to: e.target.value })} />
            <textarea aria-label="信的正文" maxLength={220} autoComplete="off" spellCheck={false} rows={4}
              placeholder="有句话，一直想写给你……" value={draft.words} disabled={busy}
              onChange={e => edit({ words: e.target.value })} />
            <div className="reply-signature">
              <em lang="en">Yours,</em>
              <input aria-label="落款" type="text" autoComplete="off" maxLength={22} placeholder="落款（选填）"
                value={draft.from} disabled={busy} onChange={e => edit({ from: e.target.value })} />
            </div>
            <Horizon key={draft.paper} index={draft.paper} photo={photo} ready={setArt} />
          </div>
          {error && <p className="reply-error" role="alert">{error}</p>}
          <div className="reply-tools">
            {blank || sample >= 0 ?
              <button type="button" disabled={busy} onClick={() => edit({
                words: openings[blank ? start : (sample + 1) % openings.length],
              })}><RefreshCw />{blank ? '借一句' : '换一句'}</button> :
              <span className="reply-count">{draft.words.length} / 220</span>}
            <button type="button" className="reply-confirm" disabled={busy || !art || blank} onClick={develop}>
              {busy ? '正在排版…' : '预览信纸'}<ArrowUpRight />
            </button>
          </div>
          <p className="reply-private">{draft.paper === 'photo' ? '照片会印在信里。只在本机排版，记得保存。' : '只在本机排版，离开页面前记得保存。'}</p>
        </>}
      </div>
    </dialog>, document.body,
  );
}

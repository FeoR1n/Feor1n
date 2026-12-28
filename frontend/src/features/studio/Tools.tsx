import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeftRight, ChevronRight, Images, ImagePlus, Paintbrush, RefreshCw, RotateCcw, RotateCw } from 'lucide-react';
import { journalText } from '../../components/viewer/notes';
import { formats, modes, type Format, type Negative, type Tone, type Inscription, type Crop, original } from './paper';
import { art } from './negatives';

const phrases = [
  '再走一小段，天还亮。',
  '这一格里，风还没停。',
  '那天的云，后来去了哪里？',
  '快门响时，你刚好回头。',
  '想给那天的我们，寄一张照片。',
  '下次再来，坐同一排。',
  '没拍到的是，身旁的你。',
  '两个人，分一半黄昏。',
];

export function Layouts({ mode, onChange }: { mode: Format; onChange: (v: Format) => void }) {
  return <div className="studio-formats" role="group" aria-label="选择版式">
    {modes.map(key => (
      <button key={key} type="button" aria-pressed={mode === key} onClick={() => onChange(key)}>
        <i aria-hidden="true" data-die={key}><b /></i>{formats[key].name}
      </button>
    ))}
  </div>;
}

export function Photos({ items, strip, active, shots, replace, select, local, sample }: {
  items: Negative[]; strip: boolean; active: number; shots: Negative[]; sample: boolean;
  replace: (p: Negative[]) => void; select: (i: number) => void; local: (p: File) => Negative;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const url = shots[active].url;
  const [illustrations, setIllustrations] = useState(() => art.some(photo => photo === shots[active]));
  const list = illustrations ? art : items;
  useLayoutEffect(() => {
    const current = rail.current!.querySelector<HTMLElement>('[aria-pressed=true]');
    if (current) rail.current!.scrollLeft = current.offsetLeft - (rail.current!.clientWidth - current.offsetWidth) / 2;
    else rail.current!.scrollLeft = 0;
  }, [url, illustrations]);
  return (
    <div className="studio-select">
      <div>
        <button type="button" className="studio-phone" onClick={() => input.current?.click()}>
          <ImagePlus />从手机选
        </button>
        <input ref={input} type="file" hidden multiple={strip} accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif" onChange={e => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = '';
          if (files.length) replace(files.slice(0, strip ? 3 : 1).map(local));
        }} />
        <button type="button" className="studio-library" onClick={() => setIllustrations(value => !value)}>
          {illustrations ? <><Images />{sample ? '样片' : '相册'}</> : <><Paintbrush />手绘</>}
        </button>
        <div className="studio-rail" ref={rail}>
          {list.map((photo, i) =>
            <button type="button" key={i} aria-pressed={photo.url === url}
              aria-label={illustrations ? journalText(photo)?.[0] : '选用第 ' + (i + 1) + ' 张'}
              onClick={() => replace([photo])}>
              <img loading="lazy" decoding="async" src={photo.thumb || photo.url} alt="" />
            </button>)}
        </div>
      </div>
      {strip ? <div role="group" aria-label="选择要换的格子" className="studio-slots">
        <span>替换</span>
        {['上', '中', '下'].map((place, i) => <button type="button" key={place} aria-pressed={i === active} onClick={() => select(i)}>{place}格</button>)}
      </div> : <p>{illustrations ? '手绘插画 · ' : sample ? '样片可试印 · ' : ''}从手机选择的照片只在本机处理</p>}
    </div>
  );
}

export function Composition({ crop, tone, onCrop, onTone, onReset }: {
  onReset: () => void;
  crop: Crop; tone: Tone; onTone: (tone: Tone) => void; onCrop: (crop: Partial<Crop>) => void;
}) {
  return (
    <div className="studio-adjust">
      <div>
        <button type="button" aria-label="向右旋转" onClick={() => onCrop({ ...original, turns: (crop.turns + 1) % 4 })}><RotateCw /></button>
        <input type="range" min="1" max="3.5" step=".01" aria-label="缩放照片" aria-valuetext={Math.round(crop.zoom * 100) + '%'}
          value={crop.zoom} onChange={e => onCrop({ zoom: e.target.valueAsNumber })} />
        <span>{Math.round(crop.zoom * 100)}%</span>
        <button type="button" aria-label="还原构图" onClick={onReset}><RotateCcw /></button>
      </div>
      <div role="group" aria-label="照片色调">
        {(['原色','暖调','黑白'] as const).map(label =>
          <button type="button" key={label} onClick={() => onTone(label)} aria-pressed={tone === label}>{label}</button>)}
      </div>
    </div>
  );
}

type Pair = [string, string];
export function Words({ text, date, writing, setText, setDate, setWriting, twin }: {
  twin?: { pair: Pair; setPair: (p: Pair) => void; swap: () => void };
  text: string; date: string; writing: Inscription;
  setText: (value: string) => void; setDate: (iso: string) => void; setWriting: (value: Inscription) => void;
}) {
  const blank = writing === '无字';
  return (
    <div className="studio-words">
      {twin ? <div className="studio-pair">
        {twin.pair.map((value, i) =>
          <input key={i} type="text" aria-label={i ? '右图题字' : '左图题字'} placeholder={i ? '写在右图' : '写在左图'}
            value={value} maxLength={18} disabled={blank}
            onChange={e => {
              const pair: Pair = [...twin.pair];
              pair[i] = e.currentTarget.value;
              twin.setPair(pair);
            }} />)}
      </div> : <div>
        <input type="text" aria-label="写在成片上" placeholder="在这里留一句话" maxLength={32} value={text} disabled={blank}
          onChange={event => setText(event.target.value)} />
        <button type="button" disabled={blank} onClick={() => setText(phrases[(phrases.indexOf(text) + 1) % phrases.length])}>
          <RefreshCw />换一句
        </button>
      </div>}
      <div>
        <input type="date" aria-label="成片日期" min="0001-01-01" max="9999-12-31" value={date} disabled={blank}
          onChange={e => setDate(e.currentTarget.value)} />
        {twin && writing === '署名' && <button type="button" className="studio-swap" onClick={twin.swap}
          aria-label="对调左右署名"><ArrowLeftRight />对调</button>}
        <button type="button" className="studio-inscription" aria-label={'切换落款，当前' + writing}
          onClick={() => setWriting(writing === '署名' ? '匿名' : blank ? '署名' : '无字')}>{writing}<ChevronRight /></button>
      </div>
    </div>
  );
}

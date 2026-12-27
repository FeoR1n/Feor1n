import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Heart, Mail, RefreshCw, X } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/time';
import './letter.css';

const letters = [
  '火车穿过隧道。\n窗外的群山，\n忽然换成了你。',
  '寄这封信的时候，\n海还在往回走。',
  '你把伞往我这边移了移。\n雨停以后，\n我才看见你湿了的左肩。',
  '我把车票夹进书里。\n从此，翻到那一页，\n就到了海边。',
  '窗帘鼓起来，\n又落下去。\n我们在风里读完了半本书。',
  '你喊我的名字。\n隔岸的山，\n也学会了。',
  '相机里多了一张空椅子。\n想起来了，\n那时你正往我这边跑。',
  '退潮后，\n沙滩上有两行脚印，\n一行总在等另一行。',
  '你看海的时候，\n我借你的眼镜，\n看了一场小小的日落。',
  '巷口的灯坏了三天。\n这三天，\n我们都看得见银河。',
  '你睡着以后，\n书还摊在膝上。\n月光替你读了几行。',
  '雪下了一夜。\n清早，窗台上只剩下\n你写的半个字。',
  '那天走得太慢，\n影子先替我们\n拐过了街角。',
  '关了灯，才发现\n天花板上有一小片海。\n是楼下的水映上来的。',
  '两只杯子轻轻一碰。\n窗外的雪，\n落得更轻了。',
  '录下了三分钟海浪。\n第二分十七秒，\n你笑了一声。',
];

type Delivery = 'idle' | 'sending' | 'sent' | 'limited' | 'uncertain';

export function SeaLetter({ today, day, message, partner }: {
  today: string; day: number; message?: string; partner?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [offset, setOffset] = useState(0);
  const [custom, setCustom] = useState('');
  const [status, setStatus] = useState<Delivery>('idle');
  const index = Math.floor(Date.parse(today) / 86400000) + offset;
  const text = offset === 0 && custom ? custom : letters[index % letters.length];
  const send = async () => {
    if (status !== 'idle') return;
    setStatus('sending');
    try {
      const result = await api.sendHeartbeat();
      setStatus(result.accepted > 0 ? 'sent' : result.limited ? 'limited' : 'uncertain');
    } catch {
      // The server may already have recorded this tap. Never replay a POST.
      setStatus('uncertain');
    }
  };

  return (
    <>
      <button className="post-open" type="button" aria-haspopup="dialog" onClick={() => {
        setCustom(message || '');
        setOffset(0);
        if (status !== 'sending') setStatus('idle');
        dialog.current?.showModal();
        dialog.current?.querySelector('.letter-lines')?.scrollTo(0, 0);
      }}><Mail aria-hidden="true" />来信</button>
      <dialog ref={dialog} className="post-dialog" aria-labelledby="post-heading" onClick={event => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}>
        <div className="envelope">
          <div className="postcard">
            <header>
              <div>
                <time dateTime={today}>{formatDate(today)}</time>
                <h2 id="post-heading">寄自海边</h2>
              </div>
              <div className="postage" aria-hidden="true">
                <svg viewBox="0 0 104 58">
                  <circle cx="76" cy="28" r="25" />
                  <circle cx="76" cy="28" r="21" />
                  <path d="M65 29a11 11 0 0 1 22 0M61 29q5-4 10 0t10 0 10 0M65 35q5-4 10 0t10 0M76 13v-3M65 18l-3-3M87 18l3-3" />
                  {[20,27,34].map(y => <path key={y} d={`M0 ${y}q10-6 18 0t18 0 18 0`} />)}
                </svg>
              </div>
            </header>
            <div className="letter-lines" aria-live="polite" tabIndex={text.length > 60 ? 0 : undefined}>
              <p key={offset}>{text}</p>
            </div>
            <div className="post-signature">
              <button className="post-shuffle" type="button" onClick={() => {
                dialog.current?.querySelector('.letter-lines')?.scrollTo(0, 0);
                setOffset(n => n + 1);
              }}><RefreshCw />再拆一封</button>
              <span>{day > 0 && `第 ${day} 日`} <Heart /></span>
            </div>
          </div>
          <div className="post-pocket" aria-hidden="true"><span /></div>
          <div className="post-action" aria-live="polite">
            {!partner ? <Link to="/moments">翻开点滴 <ArrowUpRight /></Link> :
              status === 'limited' ? <span>今天已达上限</span> :
              status === 'uncertain' ? <span>暂时无法确认是否送达</span> :
              <button type="button" onClick={send} disabled={status !== 'idle'} data-state={status}>
                <Heart aria-hidden="true" />
                {status === 'sending' ? '正在送出…' : status === 'sent' ? '已寄出' :
                  <span>寄一颗心给 <strong>{partner}</strong></span>}
              </button>}
          </div>
        </div>
        <button type="button" className="post-close" aria-label="收起信件" onClick={() => dialog.current?.close()}><X /></button>
      </dialog>
    </>
  );
}

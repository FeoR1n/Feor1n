import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Heart, Mail, RefreshCw, X } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/time';
import './letter.css';

const letters = [
  '今天也想和你散散步。\n走到哪儿都好。',
  '下次看海，带一张大一点的毯子。\n我们可以一直坐到天黑。',
  '想和你去逛一趟超市，\n慢慢选明天早上吃的面包。',
  '如果今天有点累，\n晚饭就吃楼下那家，回家早点睡。',
  '我喜欢你叫我名字的时候，\n尤其是隔着一条马路，朝我挥手的时候。',
  '今天的云很好看。\n要是你在旁边，我就指给你看。',
  '想把今晚的最后一点时间，\n留给你讲那些没什么要紧的小事。',
  '买两支不一样的冰淇淋吧。\n这样每个人都有两种味道。',
  '回家的路上要是有风，\n就把手放进我口袋里。',
  '看完日落，先别急着走。\n再等一会儿，就能看到第一颗星星。',
  '有时候，一天里最好的几分钟，\n是等你下班，远远看见你走过来。',
  '想和你拍张合照。\n这次用倒计时，按完快门就跑向你。',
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
                <h2 id="post-heading">给今天的我们</h2>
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
              }}><RefreshCw />换一句</button>
              <span>{day > 0 && `在一起的第 ${day} 天`} <Heart /></span>
            </div>
          </div>
          <div className="post-pocket" aria-hidden="true"><span /></div>
          <div className="post-action" aria-live="polite">
            {!partner ? <Link to="/moments">翻开点滴 <ArrowUpRight /></Link> :
              status === 'limited' ? <span>今天的心动已送完</span> :
              status === 'uncertain' ? <span>暂时无法确认是否送达</span> :
              <button type="button" onClick={send} disabled={status !== 'idle'} data-state={status}>
                <Heart aria-hidden="true" />
                {status === 'sending' ? '正在送出…' : status === 'sent' ? '心动已送出' :
                  <span>给 <strong>{partner}</strong> 送个心动</span>}
              </button>}
          </div>
        </div>
        <button type="button" className="post-close" aria-label="收起信件" onClick={() => dialog.current?.close()}><X /></button>
      </dialog>
    </>
  );
}

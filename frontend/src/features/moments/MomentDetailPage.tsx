// 点滴详情：完整的数字杂志文章页。
// 保留解锁、正文 ArticleBody、评论树与上一篇/下一篇。

import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, PenLine } from 'lucide-react';
import { api } from '../../lib/api';
import { useBootstrap } from '../../context/BootstrapContext';
import { dayNumber, formatDate, formatDateTime } from '../../lib/time';
import type { CommentNode, MomentDetailData } from '../../lib/types';
import ArticleBody from '../../components/ArticleBody';
import { EmptyState, ErrorState, LoadingLine, MetaLine } from '../../components/editorial';
import { DayButton } from '../day/DayButton';
import { TicketButton } from '../../components/TicketButton';
import './detail.css';

export default function MomentDetailPage() {
  const { slug = '' } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const { data } = useBootstrap();
  const [detail, setDetail] = useState<MomentDetailData | null>(null);
  const [missing, setMissing] = useState(false);
  const [failed, setFailed] = useState(false);
  const [unlockPassword, setUnlockPassword] = useState('');
  const [unlockError, setUnlockError] = useState('');
  const [unlocking, setUnlocking] = useState(false);

  const load = useCallback(async () => {
    try {
      const payload = await api.moment(slug);
      setDetail(payload);
      setMissing(false);
      setFailed(false);
    } catch (err) {
      if (err instanceof Error && 'status' in err && (err as { status: number }).status === 404) {
        setMissing(true);
      } else {
        setFailed(true);
      }
    }
  }, [slug]);

  useEffect(() => {
    setDetail(null);
    setMissing(false);
    setFailed(false);
    setUnlockError('');
    void load();
  }, [load]);

  const unlock = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!unlockPassword) return;
    setUnlocking(true);
    setUnlockError('');
    try {
      const result = await api.unlockMoment(slug, unlockPassword);
      if (result.ok) {
        await load();
      } else {
        setUnlockError(result.error ?? '密码不正确，请重试。');
      }
    } catch (err) {
      setUnlockError(err instanceof Error ? err.message : '请求失败，请稍后重试。');
    } finally {
      setUnlocking(false);
    }
  };

  if (missing) {
    return (
      <div className="shell detail-shell">
        <EmptyState
          title="找不到这篇点滴"
          action={{ to: '/moments', label: '返回点滴' }}
        />
      </div>
    );
  }

  if (!data) return null;

  if (failed) {
    return (
      <div className="shell detail-shell">
        <ErrorState description="暂时无法读取这篇点滴。" onRetry={() => void load()} />
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="shell detail-shell">
        <LoadingLine label="正在加载点滴…" />
      </div>
    );
  }

  const item = detail.detail;
  const day = dayNumber(data.site.loveStartedAt, item.momentDate);

  if (item.isLocked) {
    return (
      <div className="shell detail-shell">
        <div className="unlock-panel">
          <p className="eyebrow">Private</p>
          <h1 className="display-lg">这篇点滴已上锁</h1>
          <p className="unlock-panel__hint">{item.title}</p>
          {unlockError ? (
            <p className="form-error" role="alert">
              {unlockError}
            </p>
          ) : null}
          <form className="unlock-form" onSubmit={unlock}>
            <label className="field">
              <span>访问密码</span>
              <input
                type="password"
                value={unlockPassword}
                onChange={(event) => setUnlockPassword(event.target.value)}
                autoComplete="off"
                autoFocus
                required
              />
            </label>
            <button type="submit" className="btn btn--solid" disabled={unlocking}>
              {unlocking ? '正在解锁…' : '解锁'}
            </button>
          </form>
          <Link to="/moments" className="text-link">
            <ArrowLeft aria-hidden="true" /> 返回点滴
          </Link>
        </div>
      </div>
    );
  }

  return (
    <article className="article journal-story">
      <div className="shell detail-shell">
        <div className="article__tools">
          {state?.fromReplay || state?.fromArchive ? (
            <button type="button" className="article__back text-link" onClick={() => navigate(-1)}>
              <ArrowLeft /> {state.fromArchive ? '返回点滴' : '回到照片漫游'}
            </button>
          ) : (
            <Link to="/moments" className="article__back text-link"><ArrowLeft /> 全部点滴</Link>
          )}
          <TicketButton date={item.momentDate} edition={1} />
          {data.me.isOwner && <a className="text-link" href={'/admin/moments/edit/' + item.id}><PenLine /> 编辑</a>}
        </div>

        <header className="article__head">
          <div className="story-post">
            <p className="eyebrow">Field notes</p>
            <span className="story-stamp" aria-hidden="true">
              <svg viewBox="0 0 106 54" fill="none" stroke="currentColor">
                <circle cx="76" cy="26" r="22" /><circle cx="76" cy="26" r="17" />
                {[16, 23, 30].map(y => <path key={y} d={'M0 ' + y + 'q8-5 16 0t16 0t16 0t16 0'} />)}
              </svg>
            </span>
          </div>
          <h1 className="display-xl" data-reveal>
            {item.title}
          </h1>
          <MetaLine
            items={[
              <DayButton date={item.momentDate}>{formatDate(item.momentDate)} <ArrowUpRight /></DayButton>,
              day > 0 ? `在一起第 ${day} 天` : null,
              item.location || null,
              item.mood || null,
              `${item.authorName}`,
            ]}
          />
        </header>
      </div>

      <div className="shell detail-shell article__body-wrap">
        {item.storyHtml ? (
          <ArticleBody title={item.title} html={item.storyHtml} group={`moment-${item.slug}`} />
        ) : (
          <p className="article__empty">暂无正文</p>
        )}
      </div>

      {(item.previous || item.next) && <nav className="shell detail-shell article-nav" aria-label="章节导航">
        <div className="article-nav__item">
          {item.previous ? (
            <Link to={`/moments/${item.previous.slug}`}>
              <span className="meta">← 上一篇</span>
              <span className="article-nav__title">{item.previous.title}</span>
            </Link>
          ) : (
            <span className="meta">这是最早的一篇</span>
          )}
        </div>
        <div className="article-nav__item article-nav__item--next">
          {item.next ? (
            <Link to={`/moments/${item.next.slug}`}>
              <span className="meta">下一篇 →</span>
              <span className="article-nav__title">{item.next.title}</span>
            </Link>
          ) : (
            <span className="meta">这是最新的一篇</span>
          )}
        </div>
      </nav>}

      <Comments detail={detail} slug={item.slug} onChanged={() => void load()} />
    </article>
  );
}

function Comments({
  detail,
  slug,
  onChanged,
}: {
  detail: MomentDetailData;
  slug: string;
  onChanged: () => void;
}) {
  const meta = detail.comments;
  const replyField = useRef<HTMLTextAreaElement>(null);
  const canPost = detail.detail.allowComment && (meta.isLoggedIn || meta.allowGuestComments);
  const [text, setText] = useState('');
  const [author, setAuthor] = useState('');
  const [mail, setMail] = useState('');
  const [replyTo, setReplyTo] = useState<number | null>(null);
  const [replyName, setReplyName] = useState('');
  const [error, setError] = useState('');
  const [posted, setPosted] = useState(false);
  const [sending, setSending] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!text.trim()) {
      setPosted(false);
      setError('请输入留言。');
      return;
    }
    setPosted(false);
    setSending(true);
    setError('');
    try {
      const result = await api.postComment(slug, {
        author: meta.isLoggedIn ? undefined : author.trim(),
        mail: meta.isLoggedIn ? undefined : mail.trim(),
        text: text.trim(),
        replyTo: replyTo ?? undefined,
      });
      if (result.ok) {
        setPosted(true);
        setText('');
        setReplyTo(null);
        setReplyName('');
        onChanged();
      } else {
        setError(result.error ?? '留言发送失败。');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '请求失败，请稍后重试。');
    } finally {
      setSending(false);
    }
  };

  if (!canPost && !meta.nodes.length) {
    return null;
  }

  return (
    <section className="shell detail-shell comments" aria-labelledby="comments-title">
      <div className="comments__head">
        <h2 id="comments-title" className="display-sm">
          留言
        </h2>
        <span className="meta">{meta.totalCount} 条</span>
      </div>

      {meta.nodes.length === 0 ? (
        <p className="comments__empty">还没有留言</p>
      ) : (
        <div className="comments__list">
          {meta.nodes.map((node) => (
            <CommentTree
              key={node.id}
              node={node}
              onReply={canPost ? (id, name) => {
                setReplyTo(id);
                setReplyName(name);
                replyField.current?.focus();
              } : undefined}
              replyTarget={replyTo}
            />
          ))}
        </div>
      )}

      {error ? (
        <p className="form-error" role="alert" style={{ marginTop: 16 }}>
          {error}
        </p>
      ) : null}

      {canPost && <form className="comment-form" onSubmit={submit}>
        {replyTo !== null ? (
          <p className="comment-form__reply meta">
            回复 {replyName}
            <button type="button" onClick={() => setReplyTo(null)}>
              取消回复
            </button>
          </p>
        ) : null}

        {!meta.isLoggedIn ? (
          <div className="comment-form__row">
            <label className="field">
              <span>称呼</span>
              <input value={author} onChange={(event) => setAuthor(event.target.value)} required placeholder="你的名字" maxLength={60} />
            </label>
            {meta.requireMail ? (
              <label className="field">
                <span>邮箱</span>
                <input
                  type="email"
                  value={mail}
                  onChange={(event) => setMail(event.target.value)}
                  required placeholder="不会公开显示"
                  maxLength={320}
                />
              </label>
            ) : null}
          </div>
        ) : (
          <p className="meta comment-form__identity">以 {meta.displayName} 的身份留言</p>
        )}

        <label className="field">
          <span>留言内容</span>
          <textarea required ref={replyField} value={text} onChange={(event) => { setText(event.target.value); setPosted(false); }} rows={3} maxLength={2000} />
        </label>

        <button type="submit" className="btn btn--solid" disabled={sending}>
          {sending ? '发送中…' : '发送留言'}
        </button>
        {posted && <p role="status" className="article__status">留言已送出。</p>}
      </form>}
    </section>
  );
}

function CommentTree({
  node,
  onReply,
  replyTarget,
}: {
  node: CommentNode;
  onReply?: (id: number, name: string) => void;
  replyTarget: number | null;
}) {
  return (
    <div className={`comment${replyTarget === node.id ? ' is-target' : ''}`}>
      <div className="comment__meta">
        {node.avatarUrl ? <img className="comment__avatar" src={node.avatarUrl} alt="" loading="lazy" /> : null}
        <span className="comment__author">{node.authorName}</span>
        {node.isOwner && !node.isAuthor ? <span className="comment__role">成员</span> : null}
        {node.isAuthor ? <span className="comment__role">作者</span> : null}
        <span className="comment__time">{formatDateTime(node.createdAt)}</span>
      </div>
      {node.replyToName ? <p className="comment__reply-to">回复 @{node.replyToName}</p> : null}
      <div className="comment__body" dangerouslySetInnerHTML={{ __html: node.contentHtml }} />
      {onReply && <button type="button" className="comment__reply-btn" onClick={() => onReply(node.id, node.authorName)}>
        回复 <ArrowUpRight aria-hidden="true" />
      </button>}
      {node.replies.length > 0 ? (
        <div className="comment__replies">
          {node.replies.map((reply) => (
            <CommentTree key={reply.id} node={reply} onReply={onReply} replyTarget={replyTarget} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

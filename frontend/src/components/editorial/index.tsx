import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CircleAlert, NotebookPen, RefreshCw, type LucideIcon } from 'lucide-react';

type MetaItems = Array<ReactNode | null | undefined | false>;

export function MetaLine({ items }: { items: MetaItems }) {
  const visible = items.filter(Boolean);
  return visible.length ? (
    <p className="meta-line">
      {visible.map((item, index) => <span key={index}>{item}</span>)}
    </p>
  ) : null;
}

export function PageIntro({ art, title, meta, actions }: {
  art: ReactNode;
  title: ReactNode;
  meta?: MetaItems;
  actions?: ReactNode;
}) {
  return (
    <header className="page-intro">
      {art}
      <div className="edition-line">
        <div>
          <h1 className="display-xl">{title}</h1>
          {meta && <MetaLine items={meta} />}
        </div>
        {actions && <div className="page-intro__actions">{actions}</div>}
      </div>
    </header>
  );
}

export function EmptyState({ title, description, action, icon: Icon = NotebookPen }: {
  icon?: LucideIcon;
  title: ReactNode;
  description?: ReactNode;
  action?: { to: string; label: string };
}) {
  return (
    <div className="state">
      <Icon aria-hidden="true" />
      <p className="display-sm">{title}</p>
      {description && <p className="state__desc">{description}</p>}
      {action && <Link to={action.to} className="text-link"><ArrowLeft />{action.label}</Link>}
    </div>
  );
}

export function ErrorState({ description, onRetry }: {
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="state state--error" role="alert">
      <CircleAlert aria-hidden="true" />
      <p>{description ?? '加载失败，请稍后重试。'}</p>
      {onRetry && <button type="button" className="text-link" onClick={onRetry}><RefreshCw />重试</button>}
    </div>
  );
}

export function LoadingLine({ label = '正在加载…' }: { label?: string }) {
  return (
    <div className="loading-line" role="status">
      <span className="meta">{label}</span>
    </div>
  );
}

import { ArrowUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useBootstrap } from '../../context/BootstrapContext';

export function SiteFooter() {
  const { data } = useBootstrap();
  if (!data) return null;
  const { site } = data;
  return (
    <footer className="site-footer">
      <div className="shell">
        <Link className="shore-brand" to="/"><span>{site.title}</span></Link>
        <span>© {new Date().getFullYear()} {site.boyName} &amp; {site.girlName}</span>
        <nav aria-label="更多页面">
          <a href="/affinity">每日一问</a>
          <a href="/shop">心愿清单</a>
          <a href="/cycles">周期记录</a>
          <a href="/admin">管理后台</a>
        </nav>
        <button type="button" className="chrome-btn" aria-label="回到顶部" onClick={() => window.scrollTo({ top: 0 })}>
          <ArrowUp />
        </button>
      </div>
    </footer>
  );
}

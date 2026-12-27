import { Suspense, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useBootstrap } from '../../context/BootstrapContext';
import { LoadingLine } from '../editorial';
import { SiteHeader } from './SiteHeader';
import { MobileNavigation } from './MobileNavigation';
import { SiteFooter } from './SiteFooter';

export default function SiteLayout() {
  const { data, loading, refresh } = useBootstrap();
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const fullScreen = pathname === '/login' || pathname === '/replay';
  const publication = pathname === '/moments' || pathname === '/anniversaries';
  const cover = fullScreen || pathname === '/' || publication;


  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    let previous: boolean | undefined;
    const onScroll = () => {
      const aboveCover = window.scrollY > 32;
      if (aboveCover !== previous) setScrolled(aboveCover);
      previous = aboveCover;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname]);

  if (!data && loading) {
    return <main className="boot-loading"><LoadingLine label="正在打开日记…" /></main>;
  }

  if (!data) {
    return (
      <main className="boot-state shore-scene">
        <div className="shore-pane" role="status">
          <p className="shore-label">PRIVATE JOURNAL</p>
          <h1>暂时无法连接</h1>
          <p>请检查网络或确认站点服务已启动。</p>
          <button type="button" className="shore-submit" onClick={refresh}>重新连接</button>
        </div>
      </main>
    );
  }

  return (
    <div className={`app-shell${pathname === '/' ? ' orbit-home' : ''}${pathname.startsWith('/gallery') ? ' cinema' : ''}${publication ? ' publication' : ''}${scrolled ? ' has-scrolled' : ''}`}>
      <a className="skip-link" href="#main">跳到正文</a>
      <SiteHeader cover={cover} scrolled={scrolled && pathname !== '/replay'} />
      <main className="app-main" id="main" key={pathname}>
        <Suspense fallback={<div className="boot-loading"><LoadingLine /></div>}>
          <Outlet />
        </Suspense>
      </main>
      {!fullScreen && <><SiteFooter /><MobileNavigation /></>}
    </div>
  );
}

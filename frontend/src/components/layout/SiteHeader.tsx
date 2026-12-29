import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { CalendarRange, ChevronDown, Compass, Gift, Menu, MessageCircle, Moon, Sun, UserRound, X } from 'lucide-react';
import { useBootstrap } from '../../context/BootstrapContext';
import { sectionFor } from '../../features/home/chapterNav';
import { NAV_ITEMS } from './navigation';

const Atlas = lazy(() => import('../../features/home/Atlas').catch(() => ({
  default: ({ close }: { close: () => void }) =>
    <button className="atlas-status" type="button" onClick={close}>目录加载失败，请刷新网页</button>,
})));

const extras = [
  { label: '每日一问', url: '/affinity', icon: MessageCircle },
  { label: '心愿清单', url: '/shop', icon: Gift },
  { label: '周期记录', url: '/cycles', icon: CalendarRange },
];

export function SiteHeader({ scrolled, cover }: { scrolled: boolean; cover: boolean }) {
  const { data, themeMode, setThemeMode } = useBootstrap();
  const { pathname } = useLocation();
  const inBook = pathname === '/' || !!sectionFor(pathname);
  const [open, setOpen] = useState(false);
  const [atlas, setAtlas] = useState(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => { setOpen(false); setAtlas(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: Event) => {
      if (!header.current?.contains(event.target as Node)) setOpen(false);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    document.addEventListener('keydown', key);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('keydown', key);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open]);

  if (!data) return null;

  function switchTheme(event: React.MouseEvent<HTMLButtonElement>) {
    const apply = () => setThemeMode(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    if (window.shoreTheme) window.shoreTheme(event.currentTarget, apply);
    else apply();
  }

  return (
    <header ref={header} className={`site-header${cover && !scrolled ? ' is-cover' : ''}`}>
      <div className="site-header__inner">
        <Link to="/" className="shore-brand" aria-label={`${data.site.title} 首页`} onClick={() => setOpen(false)}>
          <span>{data.site.title}</span>
        </Link>
        <nav className="site-nav" aria-label="站内导航">
          {NAV_ITEMS.map(item => (
            <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setOpen(false)}>{item.cn}</NavLink>
          ))}
        </nav>
        <div className="site-header__actions">
          {inBook && <button type="button" className="chrome-btn atlas-toggle" aria-label="章节目录"
            aria-haspopup="dialog" aria-expanded={atlas} onClick={() => { setOpen(false); setAtlas(v => !v); }}>
            <Compass /><span>目录</span>
          </button>}
          <button className="chrome-btn theme-button" type="button" onClick={switchTheme} aria-label="切换深浅色" title="切换深浅色">
            <Moon className="theme-moon" /><Sun className="theme-sun" />
          </button>
          {data.me.isOwner ? (
            <a className="account-link" href="/admin" title="管理后台"><UserRound />管理</a>
          ) : pathname !== '/login' && (
            <Link className="account-link" to="/login"><UserRound />登录</Link>
          )}
          <button ref={toggle} className="chrome-btn menu-toggle" type="button" aria-expanded={open}
            aria-label={open ? '收起菜单' : '更多功能'} aria-controls="site-menu" onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
        <nav className="site-menu" aria-label="更多功能" id="site-menu" hidden={!open}>
          <div className="site-menu__primary">
            {NAV_ITEMS.map(({ to, cn, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}><Icon />{cn}</NavLink>
            ))}
          </div>
          {extras.map(({ url, label, icon: Icon }) => <a key={url} href={url}><Icon />{label}</a>)}
          <div className="site-menu__theme">
            <label htmlFor="theme-mode">外观</label>
            <select id="theme-mode" value={themeMode} onChange={e => setThemeMode(e.target.value as typeof themeMode)}>
              <option value="auto">跟随系统</option>
              <option value="light">浅色</option>
              <option value="dark">深色</option>
            </select>
            <ChevronDown />
          </div>
        </nav>
      </div>
      {atlas && inBook && <Suspense fallback={<span role="status" className="atlas-status">正在展开目录…</span>}>
        <Atlas close={() => setAtlas(false)} />
      </Suspense>}
    </header>
  );
}

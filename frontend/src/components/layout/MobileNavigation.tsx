import { NavLink, useLocation } from 'react-router-dom';
import { NAV_ITEMS } from './navigation';

export function MobileNavigation() {
  const { pathname } = useLocation();
  return (
    <nav className="mobile-nav" aria-label="底部导航">
      {NAV_ITEMS.map(({ to, cn, end, icon: Icon }) => (
        <NavLink key={to} to={to} end={end}
          onClick={event => {
            if (to === pathname) {
              event.preventDefault();
              window.scrollTo({ top: 0 });
            }
          }}>
          <Icon aria-hidden="true" />{cn}
        </NavLink>
      ))}
    </nav>
  );
}

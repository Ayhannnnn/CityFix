import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, PlusCircle, List, Map, FileText, Shield, Menu, X, LogIn, Home, Trophy, Building2, AlarmClock,
  PanelLeftClose, PanelLeftOpen, Plus,
} from 'lucide-react';
import Logo, { LogoMark } from '../components/Logo';
import UserMenu from '../components/UserMenu';
import ThemeToggle from '../components/ThemeToggle';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { useI18n } from '../hooks/useI18n';
import { useAuth } from '../hooks/useAuth';

const COLLAPSE_KEY = 'cityfix-sidebar-collapsed';

// Top-bar title for the current route (longest matching prefix wins).
const TITLES = [
  ['/admin/departments', 'nav.departments'],
  ['/admin', 'nav.admin'],
  ['/department', 'nav.departmentDashboard'],
  ['/dashboard', 'nav.dashboard'],
  ['/report', 'nav.report'],
  ['/issues', 'nav.browse'],
  ['/map', 'nav.map'],
  ['/leaderboard', 'nav.leaderboard'],
  ['/my-reports', 'nav.myReports'],
  ['/profile', 'nav.profile'],
];

function SideLink({ to, label, icon: Icon, end, collapsed }) {
  return (
    <NavLink to={to} end={end} title={collapsed ? label : undefined} aria-label={collapsed ? label : undefined}>
      <span className="nav-icon"><Icon size={19} /></span>
      <span className="nav-label">{label}</span>
    </NavLink>
  );
}

export default function AppLayout() {
  const { user, profile, isAdmin, isOperator } = useAuth();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === '1');
  const location = useLocation();

  useEffect(() => { setOpen(false); }, [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  function toggleCollapsed() {
    setCollapsed((c) => {
      localStorage.setItem(COLLAPSE_KEY, c ? '0' : '1');
      return !c;
    });
  }

  const links = [
    user ? { to: '/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard } : { to: '/', label: t('nav.home'), icon: Home, end: true },
    { to: '/report', label: t('nav.report'), icon: PlusCircle },
    { to: '/issues', label: t('nav.browse'), icon: List, end: true },
    { to: '/map', label: t('nav.map'), icon: Map },
    { to: '/leaderboard', label: t('nav.leaderboard'), icon: Trophy },
    ...(user ? [{ to: '/my-reports', label: t('nav.myReports'), icon: FileText }] : []),
  ];
  const adminLinks = [
    ...(isAdmin ? [{ to: '/admin', label: t('nav.admin'), icon: Shield, end: true }] : []),
    ...(isAdmin ? [{ to: '/admin/departments', label: t('nav.departments'), icon: Building2 }] : []),
    ...(isAdmin || isOperator ? [{ to: '/department', label: t('nav.departmentDashboard'), icon: AlarmClock }] : []),
  ];

  const titleKey = TITLES.find(([prefix]) => location.pathname.startsWith(prefix))?.[1];
  const name = profile?.full_name || user?.email || '';
  const initials = name.split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase();
  const role = isAdmin ? t('common.admin') : isOperator ? t('common.operator') : t('common.citizen');

  return (
    <div className={`app-layout ${collapsed ? 'is-collapsed' : ''}`}>
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label={t('nav.mainMenu')}>
        <div className="sidebar-head">
          <span className="logo-full"><Logo to={user ? '/dashboard' : '/'} /></span>
          <Link to={user ? '/dashboard' : '/'} className="logo logo-compact" aria-label="CityFix"><LogoMark /></Link>
          <button className="icon-btn sidebar-close" onClick={() => setOpen(false)} aria-label={t('nav.closeMenu')}><X size={20} /></button>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section">{t('nav.mainMenu')}</div>
          {links.map((l) => <SideLink key={l.to} {...l} collapsed={collapsed} />)}
          {adminLinks.length > 0 && (
            <>
              <div className="sidebar-section">{t('nav.administration')}</div>
              {adminLinks.map((l) => <SideLink key={l.to} {...l} collapsed={collapsed} />)}
            </>
          )}
        </nav>

        <div className="sidebar-foot">
          {user ? (
            <Link to="/profile" className="sidebar-user" title={collapsed ? name : undefined}>
              <span className="avatar">{initials}</span>
              <span className="sidebar-user-text">
                <strong>{name}</strong>
                <span>{role}</span>
              </span>
            </Link>
          ) : (
            <div className="sidebar-cta">
              <p>{t('nav.sidebarCta')}</p>
              <Link to="/login" className="btn btn-primary btn-block btn-sm"><LogIn size={16} /> {t('nav.login')}</Link>
            </div>
          )}
          <button className="sidebar-collapse" onClick={toggleCollapsed}
            aria-label={collapsed ? t('nav.expand') : t('nav.collapse')} title={collapsed ? t('nav.expand') : t('nav.collapse')}>
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            <span className="nav-label">{t('nav.collapse')}</span>
          </button>
        </div>
      </aside>
      <div className={`sidebar-backdrop ${open ? 'show' : ''}`} onClick={() => setOpen(false)} aria-hidden="true" />

      <div className="app-main">
        <header className="topbar">
          <button className="icon-btn topbar-menu" onClick={() => setOpen(true)} aria-label={t('nav.openMenu')}><Menu size={22} /></button>
          {titleKey && <span className="topbar-title">{t(titleKey)}</span>}
          <div className="topbar-spacer" />
          {user && location.pathname !== '/report' && (
            <Link to="/report" className="btn btn-primary btn-sm hide-sm"><Plus size={16} /> {t('nav.reportShort')}</Link>
          )}
          <LanguageSwitcher />
          <ThemeToggle />
          {user ? (
            <UserMenu />
          ) : (
            <div className="nav-actions">
              <Link to="/login" className="btn btn-ghost btn-sm">{t('nav.login')}</Link>
              <Link to="/register" className="btn btn-primary btn-sm hide-sm">{t('nav.signup')}</Link>
            </div>
          )}
        </header>
        <main className="app-content" key={location.pathname}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

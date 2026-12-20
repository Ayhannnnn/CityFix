import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, PlusCircle, List, Map, FileText, Shield, Menu, X, LogIn, Home,
} from 'lucide-react';
import Logo from '../components/Logo';
import UserMenu from '../components/UserMenu';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../hooks/useAuth';

export default function AppLayout() {
  const { user, isAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => { setOpen(false); }, [location.pathname]);

  const links = [
    ...(user ? [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }] : [{ to: '/', label: 'Home', icon: Home }]),
    { to: '/report', label: 'Report an issue', icon: PlusCircle },
    { to: '/issues', label: 'Browse issues', icon: List },
    { to: '/map', label: 'City map', icon: Map },
    ...(user ? [{ to: '/my-reports', label: 'My reports', icon: FileText }] : []),
  ];

  return (
    <div className="app-layout">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-head">
          <Logo to={user ? '/dashboard' : '/'} />
          <button className="icon-btn sidebar-close" onClick={() => setOpen(false)} aria-label="Close menu"><X size={20} /></button>
        </div>
        <nav className="sidebar-nav">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'}><Icon size={18} /> {label}</NavLink>
          ))}
          {isAdmin && (
            <>
              <div className="sidebar-section">Administration</div>
              <NavLink to="/admin"><Shield size={18} /> Admin dashboard</NavLink>
            </>
          )}
        </nav>
        {!user && (
          <div className="sidebar-cta">
            <p>Log in to report issues and support reports in your neighbourhood.</p>
            <Link to="/login" className="btn btn-primary btn-block btn-sm"><LogIn size={16} /> Log in</Link>
          </div>
        )}
      </aside>
      {open && <div className="sidebar-backdrop" onClick={() => setOpen(false)} />}

      <div className="app-main">
        <header className="topbar">
          <button className="icon-btn topbar-menu" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={22} /></button>
          <div className="topbar-spacer" />
          <ThemeToggle />
          {user ? (
            <UserMenu />
          ) : (
            <div className="nav-actions">
              <Link to="/login" className="btn btn-ghost btn-sm">Log in</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Sign up</Link>
            </div>
          )}
        </header>
        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

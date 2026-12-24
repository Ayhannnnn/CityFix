import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X, Plus } from 'lucide-react';
import Logo from '../components/Logo';
import Footer from '../components/Footer';
import UserMenu from '../components/UserMenu';
import ThemeToggle from '../components/ThemeToggle';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { useI18n } from '../hooks/useI18n';
import { useAuth } from '../hooks/useAuth';

export default function PublicLayout() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  return (
    <div className="public-layout">
      <header className="navbar">
        <div className="container navbar-inner">
          <Logo />
          <nav className={`nav-links ${open ? 'open' : ''}`} onClick={() => setOpen(false)}>
            <NavLink to="/issues">{t('nav.browse')}</NavLink>
            <NavLink to="/map">{t('nav.map')}</NavLink>
            {user && <NavLink to="/dashboard">{t('nav.dashboard')}</NavLink>}
            {!user && <NavLink to="/login" className="mobile-only">{t('nav.login')}</NavLink>}
            {!user && <NavLink to="/register" className="mobile-only">{t('nav.signup')}</NavLink>}
          </nav>
          <div className="nav-actions">
            <LanguageSwitcher />
            <ThemeToggle />
            {user ? (
              <>
                <Link to="/report" className="btn btn-primary btn-sm hide-sm"><Plus size={16} /> {t('nav.reportShort')}</Link>
                <UserMenu />
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm hide-sm">{t('nav.login')}</Link>
                <Link to="/register" className="btn btn-primary btn-sm hide-sm">{t('nav.getStarted')}</Link>
              </>
            )}
            <button className="icon-btn nav-toggle" onClick={() => setOpen((o) => !o)} aria-label={t('nav.toggleMenu')}>
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>
      <main className="public-main">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

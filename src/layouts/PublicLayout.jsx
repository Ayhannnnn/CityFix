import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X, Plus } from 'lucide-react';
import Logo from '../components/Logo';
import Footer from '../components/Footer';
import UserMenu from '../components/UserMenu';
import ThemeToggle from '../components/ThemeToggle';
import { useAuth } from '../hooks/useAuth';

export default function PublicLayout() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <div className="public-layout">
      <header className="navbar">
        <div className="container navbar-inner">
          <Logo />
          <nav className={`nav-links ${open ? 'open' : ''}`} onClick={() => setOpen(false)}>
            <NavLink to="/issues">Browse issues</NavLink>
            <NavLink to="/map">City map</NavLink>
            {user && <NavLink to="/dashboard">Dashboard</NavLink>}
            {!user && <NavLink to="/login" className="mobile-only">Log in</NavLink>}
            {!user && <NavLink to="/register" className="mobile-only">Sign up</NavLink>}
          </nav>
          <div className="nav-actions">
            <ThemeToggle />
            {user ? (
              <>
                <Link to="/report" className="btn btn-primary btn-sm hide-sm"><Plus size={16} /> Report issue</Link>
                <UserMenu />
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm hide-sm">Log in</Link>
                <Link to="/register" className="btn btn-primary btn-sm hide-sm">Get started</Link>
              </>
            )}
            <button className="icon-btn nav-toggle" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu">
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

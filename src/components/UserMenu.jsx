import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, User, LayoutDashboard, ChevronDown } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { signOut } from '../services/authService';
import { getErrorMessage } from '../utils/errors';

export default function UserMenu() {
  const { user, profile, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  async function handleLogout() {
    try {
      await signOut();
      toast.success('You have been logged out.');
      navigate('/');
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  const name = profile?.full_name || user?.email || 'Account';
  const initials = name.split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="user-menu" ref={ref}>
      <button className="user-menu-trigger" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="avatar">{initials}</span>
        <span className="user-menu-name">{name}</span>
        <ChevronDown size={16} />
      </button>
      {open && (
        <div className="user-menu-dropdown" onClick={() => setOpen(false)}>
          <div className="user-menu-header">
            <strong>{name}</strong>
            <span className="muted small">{user?.email}</span>
            <span className={`role-pill ${isAdmin ? 'admin' : ''}`}>{isAdmin ? 'Admin' : 'Citizen'}</span>
          </div>
          <Link to="/dashboard"><LayoutDashboard size={16} /> Dashboard</Link>
          <Link to="/profile"><User size={16} /> Profile</Link>
          <button onClick={handleLogout}><LogOut size={16} /> Log out</button>
        </div>
      )}
    </div>
  );
}

import { Link } from 'react-router-dom';
import Logo from './Logo';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <Logo />
          <p className="muted">Helping citizens and city services work together to keep our streets safe, clean and well-maintained.</p>
        </div>
        <div className="footer-links">
          <h4>Platform</h4>
          <Link to="/issues">Browse issues</Link>
          <Link to="/map">City map</Link>
          <Link to="/report">Report an issue</Link>
        </div>
        <div className="footer-links">
          <h4>Account</h4>
          <Link to="/login">Log in</Link>
          <Link to="/register">Create account</Link>
          <Link to="/dashboard">Dashboard</Link>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} CityFix · A civic technology MVP</span>
        <span>Map data © OpenStreetMap contributors</span>
      </div>
    </footer>
  );
}

import { Link } from 'react-router-dom';
import { MapPinOff } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="not-found">
      <MapPinOff size={48} />
      <h1>404 — Page not found</h1>
      <p className="muted">The page you are looking for does not exist or has been moved.</p>
      <div className="hero-actions">
        <Link to="/" className="btn btn-primary">Go home</Link>
        <Link to="/issues" className="btn btn-secondary">Browse issues</Link>
      </div>
    </div>
  );
}

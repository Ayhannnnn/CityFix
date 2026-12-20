import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';

export default function Logo({ to = '/' }) {
  return (
    <Link to={to} className="logo">
      <span className="logo-mark"><MapPin size={18} strokeWidth={2.5} /></span>
      <span className="logo-text">City<strong>Fix</strong></span>
    </Link>
  );
}

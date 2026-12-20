import { useId } from 'react';
import { Link } from 'react-router-dom';

// The CityFix mark: a map pin (a place in the city) holding a check mark
// (the problem got fixed), with an orange dot for a new report.
export function LogoMark({ size = 36 }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <defs>
        <linearGradient id={`lg-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#397bff" />
          <stop offset="1" stopColor="#14b8d4" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill={`url(#lg-${id})`} />
      <ellipse cx="20" cy="33.2" rx="5.5" ry="1.4" fill="#fff" opacity="0.3" />
      <g className="logo-pin">
        <path d="M20 6.5c-5.6 0-10 4.3-10 9.8 0 7.2 10 16.4 10 16.4s10-9.2 10-16.4c0-5.5-4.4-9.8-10-9.8z" fill="#fff" />
        <path d="M15.6 16.6l3.1 3.1 5.8-6" fill="none" stroke="#16a34a" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <circle className="logo-dot" cx="32" cy="8" r="3.6" fill="#f97316" stroke="#fff" strokeWidth="1.8" />
    </svg>
  );
}

export default function Logo({ to = '/' }) {
  return (
    <Link to={to} className="logo" aria-label="CityFix">
      <LogoMark />
      <span className="logo-text">City<strong>Fix</strong></span>
    </Link>
  );
}

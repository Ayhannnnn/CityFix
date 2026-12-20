import { CheckCircle2 } from 'lucide-react';

// Shared two-column layout for the auth pages.
export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="auth-page">
      <div className="auth-aside">
        <h2>Better cities start with one report.</h2>
        <ul>
          <li><CheckCircle2 size={18} /> Report problems with a photo and exact location</li>
          <li><CheckCircle2 size={18} /> Follow every status change in real time</li>
          <li><CheckCircle2 size={18} /> Support reports from your neighbours</li>
        </ul>
      </div>
      <div className="auth-card card">
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
        {children}
      </div>
    </div>
  );
}

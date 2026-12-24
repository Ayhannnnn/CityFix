import AuthScene from '../components/AuthScene';
import { CATEGORIES } from '../utils/constants';

// Shared two-column layout for the auth pages: animated city scene on the
// left, the form on the right over softly drifting category icons.
export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="auth-page">
      <AuthScene />
      <div className="auth-main">
        <div className="auth-floaters" aria-hidden="true">
          {CATEGORIES.map((c, i) => {
            const Icon = c.icon;
            return (
              <span key={c.value} className={`auth-floater cat-${c.value}`} style={{ '--i': i }}>
                <Icon size={22} />
              </span>
            );
          })}
        </div>
        <div className="auth-card card">
          <h1>{title}</h1>
          {subtitle && <p className="muted">{subtitle}</p>}
          {children}
        </div>
      </div>
    </div>
  );
}

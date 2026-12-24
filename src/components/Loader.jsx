import { useI18n } from '../hooks/useI18n';

export function Spinner({ size = 20 }) {
  return <span className="spinner" style={{ width: size, height: size }} aria-hidden="true" />;
}

export function PageLoader({ label }) {
  const { t } = useI18n();
  return (
    <div className="page-loader" role="status">
      <Spinner size={32} />
      <span>{label || t('common.loading')}</span>
    </div>
  );
}

export function SkeletonCards({ count = 6 }) {
  return (
    <div className="issue-grid">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card skeleton-card">
          <div className="skeleton skeleton-img" />
          <div className="skeleton skeleton-line" />
          <div className="skeleton skeleton-line short" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonStats({ count = 5 }) {
  return (
    <div className="stat-grid" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card stat-card">
          <div className="skeleton" style={{ width: 42, height: 42, borderRadius: 12 }} />
          <div className="skeleton" style={{ width: '45%', height: 28, marginTop: 14 }} />
          <div className="skeleton" style={{ width: '70%', height: 12, marginTop: 10 }} />
        </div>
      ))}
    </div>
  );
}

export function SkeletonPanel({ height = 260 }) {
  return <div className="card panel skeleton-panel" aria-hidden="true"><div className="skeleton" style={{ height }} /></div>;
}

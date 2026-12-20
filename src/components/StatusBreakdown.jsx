import { STATUSES } from '../utils/constants';

// Stacked bar + labelled legend for issue statuses.
export default function StatusBreakdown({ stats }) {
  const total = Number(stats?.total || 0);
  return (
    <div>
      <div className="stacked-bar" aria-hidden="true">
        {STATUSES.map((s) => {
          const n = Number(stats?.[s.value] || 0);
          if (!total || !n) return null;
          return <span key={s.value} style={{ width: `${(n / total) * 100}%`, background: s.color }} title={`${s.label}: ${n}`} />;
        })}
        {!total && <span style={{ width: '100%', background: 'var(--gray-200)' }} />}
      </div>
      <ul className="status-legend">
        {STATUSES.map((s) => {
          const n = Number(stats?.[s.value] || 0);
          return (
            <li key={s.value}>
              <span className="legend-dot" style={{ background: s.color }} />
              <span>{s.label}</span>
              <strong>{n}</strong>
              <span className="muted small">{total ? Math.round((n / total) * 100) : 0}%</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

import { Link } from 'react-router-dom';
import { STATUSES } from '../utils/constants';
import { useI18n } from '../hooks/useI18n';

const R = 52;
const C = 2 * Math.PI * R;

// Donut chart + legend for issue statuses. Each legend row opens the filtered list.
export default function StatusBreakdown({ stats }) {
  const { t } = useI18n();
  const total = Number(stats?.total || 0);
  const resolvedPct = total ? Math.round((Number(stats?.resolved || 0) / total) * 100) : 0;

  let offset = 0;
  const arcs = STATUSES.map((s) => {
    const n = Number(stats?.[s.value] || 0);
    const len = total ? (n / total) * C : 0;
    const arc = { ...s, n, len, offset };
    offset += len;
    return arc;
  });

  return (
    <div className="status-breakdown">
      <div className="donut" role="img" aria-label={t('dashboard.resolvedShare', { pct: resolvedPct })}>
        <svg viewBox="0 0 128 128">
          <circle cx="64" cy="64" r={R} className="donut-track" />
          {arcs.map((a) => a.len > 0 && (
            <circle key={a.value} cx="64" cy="64" r={R} className="donut-arc" stroke={a.color}
              strokeDasharray={`${Math.max(0, a.len - (total > a.n ? 2 : 0))} ${C}`} strokeDashoffset={-a.offset}>
              <title>{`${t(`status.${a.value}`)}: ${a.n}`}</title>
            </circle>
          ))}
        </svg>
        <div className="donut-center">
          <strong>{resolvedPct}%</strong>
          <span>{t('status.resolved')}</span>
        </div>
      </div>
      <ul className="status-legend">
        {arcs.map((s) => (
          <li key={s.value}>
            <Link to={`/issues?status=${s.value}`}>
              <span className="legend-dot" style={{ background: s.color }} />
              <span>{t(`status.${s.value}`)}</span>
              <strong>{s.n}</strong>
              <span className="muted small">{total ? Math.round((s.n / total) * 100) : 0}%</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

import { Link } from 'react-router-dom';
import { CATEGORIES } from '../utils/constants';
import { useI18n } from '../hooks/useI18n';

// Horizontal bar chart of reports per category (single series). Each row opens the filtered list.
export default function CategoryChart({ byCategory = {} }) {
  const { t } = useI18n();
  const rows = CATEGORIES.map((c) => ({ ...c, label: t(`category.${c.value}`), count: Number(byCategory[c.value] || 0) }))
    .sort((a, b) => b.count - a.count);
  const max = Math.max(1, ...rows.map((r) => r.count));
  const total = rows.reduce((sum, r) => sum + r.count, 0);

  return (
    <ul className="bar-chart" aria-label={t('dashboard.byCategory')}>
      {rows.map((row, i) => {
        const Icon = row.icon;
        const pct = total ? Math.round((row.count / total) * 100) : 0;
        return (
          <li key={row.value}>
            <Link to={`/issues?category=${row.value}`} className="bar-row"
              title={`${row.label}: ${t('common.reports', { count: row.count })} (${pct}%)`}>
              <span className="bar-label"><span className={`bar-icon cat-${row.value}`}><Icon size={14} /></span> {row.label}</span>
              <span className="bar-track">
                <span className="bar-fill" style={{ width: `${(row.count / max) * 100}%`, animationDelay: `${i * 60}ms` }} />
              </span>
              <span className="bar-value">{row.count}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

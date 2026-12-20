import { CATEGORIES } from '../utils/constants';

// Horizontal bar chart of reports per category (single series, one color).
export default function CategoryChart({ byCategory = {} }) {
  const rows = CATEGORIES.map((c) => ({ ...c, count: Number(byCategory[c.value] || 0) }))
    .sort((a, b) => b.count - a.count);
  const max = Math.max(1, ...rows.map((r) => r.count));
  const total = rows.reduce((sum, r) => sum + r.count, 0);

  return (
    <div className="bar-chart" role="table" aria-label="Reports per category">
      {rows.map((row) => {
        const Icon = row.icon;
        const pct = total ? Math.round((row.count / total) * 100) : 0;
        return (
          <div
            className="bar-row"
            role="row"
            key={row.value}
            title={`${row.label}: ${row.count} report${row.count === 1 ? '' : 's'} (${pct}%)`}
          >
            <span className="bar-label" role="rowheader"><Icon size={14} /> {row.label}</span>
            <span className="bar-track" role="cell">
              <span className="bar-fill" style={{ width: `${(row.count / max) * 100}%` }} />
            </span>
            <span className="bar-value" role="cell">{row.count}</span>
          </div>
        );
      })}
    </div>
  );
}

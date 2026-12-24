import { Link } from 'react-router-dom';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { useCountUp } from '../hooks/useCountUp';
import { useI18n } from '../hooks/useI18n';

// Week-over-week indicator. Only rendered when there is real history
// (trend = { current, previous } from getWeeklyTrends, and at least one is > 0).
function Trend({ trend, goodWhen }) {
  const { t } = useI18n();
  if (!trend || trend.current + trend.previous === 0) return null;
  const dir = trend.current > trend.previous ? 'up' : trend.current < trend.previous ? 'down' : 'flat';
  const Icon = dir === 'up' ? TrendingUp : dir === 'down' ? TrendingDown : Minus;
  const mood = dir === 'flat' || !goodWhen ? 'neutral' : dir === goodWhen ? 'good' : 'bad';
  return (
    <span className={`stat-trend ${mood}`} title={t('dashboard.trendPrev', { count: trend.previous })}>
      <Icon size={13} /> {t('dashboard.trendWeek', { count: trend.current })}
    </span>
  );
}

export default function StatCard({ icon: Icon, label, value, tone = 'blue', hint, trend, trendGoodWhen, to, onClick, active }) {
  const animated = useCountUp(typeof value === 'number' ? value : Number.NaN);
  const shown = typeof value === 'number' ? animated.toLocaleString() : (value ?? '—');
  const body = (
    <>
      <div className="stat-top">
        <div className="stat-icon"><Icon size={20} /></div>
        <Trend trend={trend} goodWhen={trendGoodWhen} />
      </div>
      <div className="stat-value">{shown}</div>
      <div className="stat-label">{label}</div>
      {hint && <div className="stat-hint">{hint}</div>}
    </>
  );
  if (onClick) {
    return (
      <button type="button" className={`card stat-card tone-${tone} is-link ${active ? 'is-active' : ''}`} onClick={onClick} aria-pressed={Boolean(active)}>
        {body}
      </button>
    );
  }
  return to ? (
    <Link to={to} className={`card stat-card tone-${tone} is-link`} aria-label={`${label}: ${value}`}>{body}</Link>
  ) : (
    <div className={`card stat-card tone-${tone}`}>{body}</div>
  );
}

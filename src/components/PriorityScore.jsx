import { Gauge } from 'lucide-react';
import { calculatePriorityScore } from '../utils/priority';
import { useI18n } from '../hooks/useI18n';

export default function PriorityScore({ priority, category, voteCount = 0, compact = false }) {
  const { t } = useI18n();
  const score = calculatePriorityScore({ priority, category, vote_count: voteCount });
  return (
    <div className={`priority-score level-${score.level}`}>
      <div className="priority-score-head">
        <Gauge size={18} />
        <span>{t('score.title')}</span>
        <strong className="priority-score-value">{score.total}<small>/100</small></strong>
      </div>
      <div className="score-track"><span style={{ width: `${score.total}%` }} /></div>
      {!compact && (
        <ul className="score-breakdown">
          {score.breakdown.map((item) => (
            <li key={item.key}>
              <span>
                {t(item.key, {
                  ...item.vars,
                  value: item.vars.valueKey ? t(item.vars.valueKey) : undefined,
                })}
              </span>
              <span className="muted">+{item.points} <small>/ {item.max}</small></span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

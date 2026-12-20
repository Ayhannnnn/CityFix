import { Gauge } from 'lucide-react';
import { calculatePriorityScore } from '../utils/priority';

export default function PriorityScore({ priority, category, voteCount = 0, compact = false }) {
  const score = calculatePriorityScore({ priority, category, vote_count: voteCount });
  return (
    <div className={`priority-score level-${score.level}`}>
      <div className="priority-score-head">
        <Gauge size={18} />
        <span>Priority score</span>
        <strong className="priority-score-value">{score.total}<small>/100</small></strong>
      </div>
      <div className="score-track"><span style={{ width: `${score.total}%` }} /></div>
      {!compact && (
        <ul className="score-breakdown">
          {score.breakdown.map((item) => (
            <li key={item.label}>
              <span>{item.label}</span>
              <span className="muted">+{item.points} <small>/ {item.max}</small></span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

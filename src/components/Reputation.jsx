import { Award, Lock, Vote } from 'lucide-react';
import { useI18n } from '../hooks/useI18n';
import { BADGES, LEVELS, LEVEL_MIN_POINTS, VOTE_ALLOWANCE, levelProgress } from '../utils/reputation';

export function LevelPill({ level }) {
  const { t } = useI18n();
  if (!level) return null;
  return <span className={`level-pill level-${level.key}`}><Award size={13} /> {t(`reputation.level_${level.key}`)}</span>;
}

export function LevelProgress({ total, level }) {
  const { t } = useI18n();
  const pct = levelProgress(total, level);
  return (
    <div className="level-progress">
      <div className="level-progress-head">
        <LevelPill level={level} />
        <span className="muted small">
          {level?.next != null ? t('reputation.toNext', { points: level.next - total }) : t('reputation.maxLevel')}
        </span>
      </div>
      <div className="progress-track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

// All badges; earned ones in colour, locked ones greyed with how to earn them.
export function BadgeGrid({ earned = [] }) {
  const { t } = useI18n();
  return (
    <div className="badge-grid">
      {BADGES.map(({ key, icon: Icon, tone }) => {
        const has = earned.includes(key);
        return (
          <div key={key} className={`achievement ${has ? `earned tone-${tone}` : 'locked'}`} title={t(`reputation.badge_${key}_how`)}>
            <div className="achievement-icon">{has ? <Icon size={22} /> : <Lock size={18} />}</div>
            <strong>{t(`reputation.badge_${key}`)}</strong>
            <span className="muted small">{t(`reputation.badge_${key}_how`)}</span>
          </div>
        );
      })}
    </div>
  );
}

// "3 of 5 votes left this week" meter. The numbers come from the database.
export function VoteAllowance({ allowance, compact = false }) {
  const { t } = useI18n();
  if (!allowance) return null;
  if (allowance.unlimited) {
    return <p className="vote-allowance muted small"><Vote size={14} /> {t('reputation.votesUnlimited')}</p>;
  }
  const pct = allowance.limit ? Math.round((allowance.used / allowance.limit) * 100) : 0;
  const empty = allowance.remaining === 0;
  return (
    <div className={`vote-allowance ${empty ? 'empty' : ''} ${compact ? 'compact' : ''}`}>
      <div className="vote-allowance-head">
        <span><Vote size={14} /> {t('reputation.votesLeft', { remaining: allowance.remaining, limit: allowance.limit })}</span>
        {!compact && <LevelPill level={allowance.level} />}
      </div>
      <div className="progress-track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}
        aria-label={t('reputation.weeklyVotes')}>
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>
      <p className="muted small">
        {empty ? t('reputation.voteLimitReached') : t('reputation.votesReset')}
        {allowance.next_limit != null && allowance.level?.next != null && (
          <> {t('reputation.votesNextLevel', { points: allowance.level.next - allowance.points, limit: allowance.next_limit })}</>
        )}
      </p>
    </div>
  );
}

// Table: level -> minimum points -> votes per week.
export function VotesPerLevel({ current }) {
  const { t } = useI18n();
  return (
    <ul className="votes-per-level">
      {LEVELS.map((key) => (
        <li key={key} className={current === key ? 'current' : ''}>
          <span>{t(`reputation.level_${key}`)}</span>
          <span className="muted small">{LEVEL_MIN_POINTS[key]}+ {t('reputation.pts')}</span>
          <strong>{t('reputation.votesPerWeek', { count: VOTE_ALLOWANCE[key] })}</strong>
        </li>
      ))}
    </ul>
  );
}

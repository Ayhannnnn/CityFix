import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Save, User, Mail, Shield, Calendar, Trophy, Star, History, Building2, Vote } from 'lucide-react';
import { LevelProgress, BadgeGrid, VoteAllowance, VotesPerLevel } from '../components/Reputation';
import { Spinner } from '../components/Loader';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { updateProfile } from '../services/authService';
import { getErrorMessage } from '../utils/errors';
import { formatDate, timeAgo } from '../utils/format';
import { getUserReputation, getPointHistory, getMyVoteAllowance } from '../services/reputationService';
import { useI18n } from '../hooks/useI18n';

export default function Profile() {
  const { user, profile, setProfile, isAdmin, myDepartments } = useAuth();
  const toast = useToast();
  const { t } = useI18n();
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [reputation, setReputation] = useState(null);
  const [history, setHistory] = useState([]);
  const [allowance, setAllowance] = useState(null);

  useEffect(() => { setFullName(profile?.full_name || ''); }, [profile?.full_name]);

  // Points are calculated by the database; this page only displays them.
  useEffect(() => {
    getUserReputation(user.id).then(setReputation).catch(() => setReputation(null));
    getPointHistory(user.id).then(setHistory).catch(() => setHistory([]));
    getMyVoteAllowance().then(setAllowance).catch(() => setAllowance(null));
  }, [user.id]);

  async function handleSubmit(e) {
    e.preventDefault();
    const name = fullName.trim();
    if (name.length < 2 || name.length > 100) { setError('validation.nameLength'); return; }
    setError('');
    setBusy(true);
    try {
      setProfile(await updateProfile(user.id, { fullName: name }));
      toast.success('profile.updated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page narrow">
      <div className="page-header">
        <div>
          <h1>{t('profile.title')}</h1>
          <p className="muted">{t('profile.subtitle')}</p>
        </div>
      </div>
      {reputation && (
        <section className="card panel reputation-card">
          <div className="reputation-head">
            <div className="reputation-total">
              <Star size={22} />
              <div>
                <div className="stat-value">{reputation.total}</div>
                <div className="stat-label">{t('reputation.totalPoints')}</div>
              </div>
            </div>
            <div className="reputation-periods">
              <span><strong>{reputation.week}</strong> <span className="muted small">{t('reputation.period_week')}</span></span>
              <span><strong>{reputation.month}</strong> <span className="muted small">{t('reputation.period_month')}</span></span>
              {reputation.rank && <span><strong>#{reputation.rank}</strong> <span className="muted small">{t('reputation.rank')}</span></span>}
            </div>
          </div>
          <LevelProgress total={reputation.total} level={reputation.level} />
          <h3 className="panel-subtitle"><Vote size={16} /> {t('reputation.weeklyVotes')}</h3>
          <VoteAllowance allowance={allowance} />
          <VotesPerLevel current={reputation.level?.key} />
          <h3 className="panel-subtitle"><Trophy size={16} /> {t('reputation.badges')}</h3>
          <BadgeGrid earned={reputation.badges} />
          <h3 className="panel-subtitle"><History size={16} /> {t('reputation.history')}</h3>
          {history.length === 0 ? <p className="muted small">{t('reputation.noHistory')}</p> : (
            <ul className="points-history">
              {history.map((h) => (
                <li key={h.id}>
                  <span className="rule-points">+{h.points}</span>
                  <span>
                    {t(`reputation.action_${h.action}`)}
                    {h.issue && <> · <Link to={`/issues/${h.issue.id}`} className="issue-code">{h.issue.report_code}</Link></>}
                  </span>
                  <span className="muted small">{timeAgo(h.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="muted small">{t('reputation.secureNote')} <Link to="/leaderboard">{t('reputation.viewLeaderboard')}</Link></p>
        </section>
      )}

      <div className="card panel">
        <dl className="info-list">
          <div><dt><Mail size={14} /> {t('auth.email')}</dt><dd>{user.email}</dd></div>
          <div><dt><Shield size={14} /> {t('profile.role')}</dt><dd><span className={`role-pill ${isAdmin ? 'admin' : ''}`}>{isAdmin ? t('common.admin') : t('common.citizen')}</span></dd></div>
          {myDepartments.length > 0 && (
            <div><dt><Building2 size={14} /> {t('departments.operatorOf')}</dt><dd>{myDepartments.map((d) => d.name).join(', ')}</dd></div>
          )}
          <div><dt><Calendar size={14} /> {t('profile.memberSince')}</dt><dd>{formatDate(profile?.created_at || user.created_at)}</dd></div>
        </dl>
        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <div className="field">
            <label htmlFor="fullName">{t('auth.fullName')}</label>
            <div className="input-icon"><User size={16} />
              <input id="fullName" value={fullName} maxLength={100} onChange={(e) => setFullName(e.target.value)} className={error ? 'invalid' : ''} />
            </div>
            {error && <p className="field-error">{t(error)}</p>}
          </div>
          <button className="btn btn-primary" disabled={busy}>{busy ? <Spinner size={16} /> : <Save size={16} />} {t('common.save')}</button>
        </form>
        <p className="muted small">{t('profile.roleNote')}</p>
      </div>
    </div>
  );
}

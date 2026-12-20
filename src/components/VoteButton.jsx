import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ThumbsUp } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { useI18n } from '../hooks/useI18n';
import { addVote, removeVote, hasUserVoted, getVoteCount } from '../services/issueService';
import { getMyVoteAllowance } from '../services/reputationService';
import { getErrorMessage } from '../utils/errors';
import { Spinner } from './Loader';
import { VoteAllowance } from './Reputation';

// Support button. How many votes a user may cast per week depends on their
// reputation level; the database enforces the limit (010_vote_allowance.sql).
export default function VoteButton({ issueId, initialCount = 0, onCountChange }) {
  const { user } = useAuth();
  const { t } = useI18n();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [voted, setVoted] = useState(false);
  const [count, setCount] = useState(initialCount);
  const [busy, setBusy] = useState(false);
  const [allowance, setAllowance] = useState(null);

  useEffect(() => { setCount(initialCount); }, [initialCount]);

  const loadAllowance = useCallback(() => {
    if (!user) { setAllowance(null); return; }
    getMyVoteAllowance().then(setAllowance).catch(() => setAllowance(null));
  }, [user]);

  useEffect(() => {
    if (!user) { setVoted(false); setAllowance(null); return undefined; }
    let active = true;
    hasUserVoted(issueId, user.id)
      .then((v) => active && setVoted(v))
      .catch(() => {});
    loadAllowance();
    return () => { active = false; };
  }, [issueId, user, loadAllowance]);

  const outOfVotes = !voted && allowance && !allowance.unlimited && allowance.remaining === 0;

  async function handleClick() {
    if (!user) {
      toast.info('details.loginToVote');
      navigate('/login', { state: { from: location } });
      return;
    }
    if (outOfVotes) {
      toast.error('errors.voteLimit');
      return;
    }
    setBusy(true);
    try {
      if (voted) await removeVote(issueId, user.id);
      else await addVote(issueId, user.id);
      // Read the real count back from the database.
      const fresh = await getVoteCount(issueId);
      setVoted(!voted);
      setCount(fresh);
      onCountChange?.(fresh);
      toast.success(voted ? 'details.voteRemoved' : 'details.voteAdded');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
      loadAllowance();
    }
  }

  return (
    <>
      <button
        className={`btn vote-btn ${voted ? 'voted' : ''} ${outOfVotes ? 'out-of-votes' : ''}`}
        onClick={handleClick}
        disabled={busy}
        aria-pressed={voted}
        aria-describedby={allowance ? `vote-allowance-${issueId}` : undefined}
      >
        {busy ? <Spinner size={16} /> : <ThumbsUp size={18} />}
        <span>{voted ? t('details.supported') : t('details.support')}</span>
        <span className="vote-count">{count}</span>
      </button>
      {allowance && (
        <div id={`vote-allowance-${issueId}`}>
          <VoteAllowance allowance={allowance} compact />
        </div>
      )}
    </>
  );
}

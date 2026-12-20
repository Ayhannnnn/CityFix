import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ThumbsUp } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { addVote, removeVote, hasUserVoted, getVoteCount } from '../services/issueService';
import { getErrorMessage } from '../utils/errors';
import { Spinner } from './Loader';

export default function VoteButton({ issueId, initialCount = 0, onCountChange }) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [voted, setVoted] = useState(false);
  const [count, setCount] = useState(initialCount);
  const [busy, setBusy] = useState(false);

  useEffect(() => { setCount(initialCount); }, [initialCount]);

  useEffect(() => {
    if (!user) { setVoted(false); return; }
    let active = true;
    hasUserVoted(issueId, user.id)
      .then((v) => active && setVoted(v))
      .catch(() => {});
    return () => { active = false; };
  }, [issueId, user]);

  async function handleClick() {
    if (!user) {
      toast.info('Please log in to support this report.');
      navigate('/login', { state: { from: location } });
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
      toast.success(voted ? 'Your vote was removed.' : 'Thanks! Your vote was counted.');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      className={`btn vote-btn ${voted ? 'voted' : ''}`}
      onClick={handleClick}
      disabled={busy}
      aria-pressed={voted}
    >
      {busy ? <Spinner size={16} /> : <ThumbsUp size={18} />}
      <span>{voted ? 'Supported' : 'Support this report'}</span>
      <span className="vote-count">{count}</span>
    </button>
  );
}

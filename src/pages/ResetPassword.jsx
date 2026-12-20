import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, KeyRound } from 'lucide-react';
import AuthShell from './AuthShell';
import { Spinner, PageLoader } from '../components/Loader';
import { updatePassword } from '../services/authService';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../utils/errors';
import { validatePassword } from '../utils/validation';

// Opened from the email link. Supabase reads the recovery token from the URL
// and creates a temporary session, which lets the user set a new password.
export default function ResetPassword() {
  const { user, loading, setRecoveryMode } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  if (loading) return <PageLoader label="Verifying reset link..." />;

  if (!user) {
    return (
      <AuthShell title="Link invalid or expired" subtitle="Please request a new password reset link.">
        <Link to="/forgot-password" className="btn btn-primary btn-block">Request new link</Link>
      </AuthShell>
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = {};
    const pwError = validatePassword(password);
    if (pwError) errs.password = pwError;
    if (password !== confirm) errs.confirm = 'Passwords do not match.';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      await updatePassword(password);
      setRecoveryMode(false);
      toast.success('Your password has been updated.');
      navigate('/dashboard', { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Choose a new password" subtitle={`Resetting the password for ${user.email}`}>
      <form onSubmit={handleSubmit} noValidate className="auth-form">
        <div className="field">
          <label htmlFor="password">New password</label>
          <div className="input-icon"><Lock size={16} />
            <input id="password" type="password" autoComplete="new-password" value={password}
              onChange={(e) => setPassword(e.target.value)} className={errors.password ? 'invalid' : ''} />
          </div>
          {errors.password && <p className="field-error">{errors.password}</p>}
        </div>
        <div className="field">
          <label htmlFor="confirm">Confirm new password</label>
          <div className="input-icon"><Lock size={16} />
            <input id="confirm" type="password" autoComplete="new-password" value={confirm}
              onChange={(e) => setConfirm(e.target.value)} className={errors.confirm ? 'invalid' : ''} />
          </div>
          {errors.confirm && <p className="field-error">{errors.confirm}</p>}
        </div>
        <button className="btn btn-primary btn-block btn-lg" disabled={busy}>
          {busy ? <Spinner size={18} /> : <KeyRound size={18} />} Update password
        </button>
      </form>
    </AuthShell>
  );
}

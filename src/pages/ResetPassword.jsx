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
import { useI18n } from '../hooks/useI18n';

// Opened from the email link. Supabase reads the recovery token from the URL
// and creates a temporary session, which lets the user set a new password.
export default function ResetPassword() {
  const { user, loading, setRecoveryMode } = useAuth();
  const toast = useToast();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  if (loading) return <PageLoader label={t('auth.verifyingLink')} />;

  if (!user) {
    return (
      <AuthShell title={t('auth.linkInvalid')} subtitle={t('auth.linkInvalidSub')}>
        <Link to="/forgot-password" className="btn btn-primary btn-block">{t('auth.requestNewLink')}</Link>
      </AuthShell>
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = {};
    const pwError = validatePassword(password);
    if (pwError) errs.password = pwError;
    if (password !== confirm) errs.confirm = 'validation.passwordMismatch';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      await updatePassword(password);
      setRecoveryMode(false);
      toast.success('auth.passwordUpdated');
      navigate('/dashboard', { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title={t('auth.newPasswordTitle')} subtitle={t('auth.resettingFor', { email: user.email })}>
      <form onSubmit={handleSubmit} noValidate className="auth-form">
        <div className="field">
          <label htmlFor="password">{t('auth.newPassword')}</label>
          <div className="input-icon"><Lock size={16} />
            <input id="password" type="password" autoComplete="new-password" value={password}
              onChange={(e) => setPassword(e.target.value)} className={errors.password ? 'invalid' : ''} />
          </div>
          {errors.password && <p className="field-error">{t(errors.password)}</p>}
        </div>
        <div className="field">
          <label htmlFor="confirm">{t('auth.confirmNewPassword')}</label>
          <div className="input-icon"><Lock size={16} />
            <input id="confirm" type="password" autoComplete="new-password" value={confirm}
              onChange={(e) => setConfirm(e.target.value)} className={errors.confirm ? 'invalid' : ''} />
          </div>
          {errors.confirm && <p className="field-error">{t(errors.confirm)}</p>}
        </div>
        <button className="btn btn-primary btn-block btn-lg" disabled={busy}>
          {busy ? <Spinner size={18} /> : <KeyRound size={18} />} {t('auth.updatePassword')}
        </button>
      </form>
    </AuthShell>
  );
}

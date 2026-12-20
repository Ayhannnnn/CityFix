import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Send, MailCheck, ArrowLeft } from 'lucide-react';
import AuthShell from './AuthShell';
import { Spinner } from '../components/Loader';
import { sendPasswordReset } from '../services/authService';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../utils/errors';
import { EMAIL_REGEX } from '../utils/validation';
import { useI18n } from '../hooks/useI18n';

export default function ForgotPassword() {
  const toast = useToast();
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!EMAIL_REGEX.test(email.trim())) { setError('validation.email'); return; }
    setError('');
    setBusy(true);
    try {
      await sendPasswordReset(email.trim());
      setSent(true);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title={t('auth.resetTitle')} subtitle={sent ? null : t('auth.resetSubtitle')}>
      {sent ? (
        <div className="auth-success">
          <MailCheck size={40} />
          <p>{t('auth.resetSent', { email })}</p>
          <Link to="/login" className="btn btn-secondary btn-block"><ArrowLeft size={16} /> {t('auth.backToLogin')}</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="auth-form">
          <div className="field">
            <label htmlFor="email">{t('auth.email')}</label>
            <div className="input-icon"><Mail size={16} />
              <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={error ? 'invalid' : ''} />
            </div>
            {error && <p className="field-error">{t(error)}</p>}
          </div>
          <button className="btn btn-primary btn-block btn-lg" disabled={busy}>
            {busy ? <Spinner size={18} /> : <Send size={18} />} {t('auth.sendLink')}
          </button>
          <p className="auth-switch"><Link to="/login">{t('auth.backToLogin')}</Link></p>
        </form>
      )}
    </AuthShell>
  );
}

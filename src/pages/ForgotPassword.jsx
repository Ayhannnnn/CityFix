import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Send, MailCheck, ArrowLeft } from 'lucide-react';
import AuthShell from './AuthShell';
import { Spinner } from '../components/Loader';
import { sendPasswordReset } from '../services/authService';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../utils/errors';
import { EMAIL_REGEX } from '../utils/validation';

export default function ForgotPassword() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!EMAIL_REGEX.test(email.trim())) { setError('Enter a valid email address.'); return; }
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
    <AuthShell title="Reset your password" subtitle={sent ? null : 'We will email you a secure link to choose a new password.'}>
      {sent ? (
        <div className="auth-success">
          <MailCheck size={40} />
          <p>If an account exists for <strong>{email}</strong>, a password reset link is on its way.</p>
          <Link to="/login" className="btn btn-secondary btn-block"><ArrowLeft size={16} /> Back to login</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="auth-form">
          <div className="field">
            <label htmlFor="email">Email</label>
            <div className="input-icon"><Mail size={16} />
              <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={error ? 'invalid' : ''} />
            </div>
            {error && <p className="field-error">{error}</p>}
          </div>
          <button className="btn btn-primary btn-block btn-lg" disabled={busy}>
            {busy ? <Spinner size={18} /> : <Send size={18} />} Send reset link
          </button>
          <p className="auth-switch"><Link to="/login">Back to login</Link></p>
        </form>
      )}
    </AuthShell>
  );
}

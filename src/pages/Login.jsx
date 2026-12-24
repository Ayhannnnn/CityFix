import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { LogIn, Mail, Lock } from 'lucide-react';
import AuthShell from './AuthShell';
import { Spinner } from '../components/Loader';
import { signIn } from '../services/authService';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../utils/errors';
import { EMAIL_REGEX } from '../utils/validation';
import { useI18n } from '../hooks/useI18n';

export default function Login() {
  const { user } = useAuth();
  const toast = useToast();
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const redirectTo = location.state?.from?.pathname || '/dashboard';
  if (user && !busy) return <Navigate to={redirectTo} replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (!EMAIL_REGEX.test(form.email.trim())) errs.email = 'validation.email';
    if (!form.password) errs.password = 'validation.passwordRequired';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      await signIn({ email: form.email.trim(), password: form.password });
      toast.success('auth.welcomeBack');
      navigate(redirectTo, { replace: true });
    } catch (error) {
      const msg = /invalid login credentials/i.test(error.message)
        ? 'auth.wrongCredentials'
        : /email not confirmed/i.test(error.message)
          ? 'auth.emailNotConfirmed'
          : getErrorMessage(error);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title={t('auth.loginTitle')} subtitle={t('auth.loginSubtitle')}>
      <form onSubmit={handleSubmit} noValidate className="auth-form">
        <div className="field">
          <label htmlFor="email">{t('auth.email')}</label>
          <div className="input-icon"><Mail size={16} />
            <input id="email" type="email" autoComplete="email" value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })} className={errors.email ? 'invalid' : ''} />
          </div>
          {errors.email && <p className="field-error">{t(errors.email)}</p>}
        </div>
        <div className="field">
          <div className="label-row">
            <label htmlFor="password">{t('auth.password')}</label>
            <Link to="/forgot-password" className="small">{t('auth.forgot')}</Link>
          </div>
          <div className="input-icon"><Lock size={16} />
            <input id="password" type="password" autoComplete="current-password" value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })} className={errors.password ? 'invalid' : ''} />
          </div>
          {errors.password && <p className="field-error">{t(errors.password)}</p>}
        </div>
        <button className="btn btn-primary btn-block btn-lg" disabled={busy}>
          {busy ? <Spinner size={18} /> : <LogIn size={18} />} {t('auth.loginButton')}
        </button>
      </form>
      <p className="auth-switch">{t('auth.newHere')} <Link to="/register">{t('auth.createAccountLink')}</Link></p>
    </AuthShell>
  );
}

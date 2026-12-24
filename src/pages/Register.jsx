import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { UserPlus, Mail, Lock, User, MailCheck } from 'lucide-react';
import AuthShell from './AuthShell';
import { Spinner } from '../components/Loader';
import { signUp } from '../services/authService';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../utils/errors';
import { EMAIL_REGEX, validatePassword } from '../utils/validation';
import { useI18n } from '../hooks/useI18n';

export default function Register() {
  const { user } = useAuth();
  const toast = useToast();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  if (user && !busy) return <Navigate to="/dashboard" replace />;

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (form.fullName.trim().length < 2) errs.fullName = 'validation.fullName';
    if (!EMAIL_REGEX.test(form.email.trim())) errs.email = 'validation.email';
    const pwError = validatePassword(form.password);
    if (pwError) errs.password = pwError;
    if (form.password !== form.confirm) errs.confirm = 'validation.passwordMismatch';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      const data = await signUp({ fullName: form.fullName.trim(), email: form.email.trim(), password: form.password });
      if (data.session) {
        toast.success('auth.accountCreated');
        navigate('/dashboard', { replace: true });
      } else {
        setNeedsConfirmation(true);
      }
    } catch (error) {
      toast.error(/already registered/i.test(error.message)
        ? 'auth.alreadyExists'
        : getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  if (needsConfirmation) {
    return (
      <AuthShell title={t('auth.checkInbox')}>
        <div className="auth-success">
          <MailCheck size={40} />
          <p>{t('auth.confirmSent', { email: form.email })}</p>
          <Link to="/login" className="btn btn-primary btn-block">{t('auth.goToLogin')}</Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={t('auth.registerTitle')} subtitle={t('auth.registerSubtitle')}>
      <form onSubmit={handleSubmit} noValidate className="auth-form">
        <div className="field">
          <label htmlFor="fullName">{t('auth.fullName')}</label>
          <div className="input-icon"><User size={16} />
            <input id="fullName" autoComplete="name" value={form.fullName} onChange={set('fullName')} className={errors.fullName ? 'invalid' : ''} />
          </div>
          {errors.fullName && <p className="field-error">{t(errors.fullName)}</p>}
        </div>
        <div className="field">
          <label htmlFor="email">{t('auth.email')}</label>
          <div className="input-icon"><Mail size={16} />
            <input id="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} className={errors.email ? 'invalid' : ''} />
          </div>
          {errors.email && <p className="field-error">{t(errors.email)}</p>}
        </div>
        <div className="field">
          <label htmlFor="password">{t('auth.password')}</label>
          <div className="input-icon"><Lock size={16} />
            <input id="password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} className={errors.password ? 'invalid' : ''} />
          </div>
          {errors.password ? <p className="field-error">{t(errors.password)}</p> : <p className="muted small">{t('auth.passwordHint')}</p>}
        </div>
        <div className="field">
          <label htmlFor="confirm">{t('auth.confirmPassword')}</label>
          <div className="input-icon"><Lock size={16} />
            <input id="confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} className={errors.confirm ? 'invalid' : ''} />
          </div>
          {errors.confirm && <p className="field-error">{t(errors.confirm)}</p>}
        </div>
        <button className="btn btn-primary btn-block btn-lg" disabled={busy}>
          {busy ? <Spinner size={18} /> : <UserPlus size={18} />} {t('auth.createAccountButton')}
        </button>
      </form>
      <p className="auth-switch">{t('auth.haveAccount')} <Link to="/login">{t('auth.loginButton')}</Link></p>
    </AuthShell>
  );
}

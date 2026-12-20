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

export default function Register() {
  const { user } = useAuth();
  const toast = useToast();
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
    if (form.fullName.trim().length < 2) errs.fullName = 'Enter your full name.';
    if (!EMAIL_REGEX.test(form.email.trim())) errs.email = 'Enter a valid email address.';
    const pwError = validatePassword(form.password);
    if (pwError) errs.password = pwError;
    if (form.password !== form.confirm) errs.confirm = 'Passwords do not match.';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      const data = await signUp({ fullName: form.fullName.trim(), email: form.email.trim(), password: form.password });
      if (data.session) {
        toast.success('Account created. Welcome to CityFix!');
        navigate('/dashboard', { replace: true });
      } else {
        setNeedsConfirmation(true);
      }
    } catch (error) {
      toast.error(/already registered/i.test(error.message)
        ? 'An account with this email already exists. Try logging in.'
        : getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  if (needsConfirmation) {
    return (
      <AuthShell title="Check your inbox">
        <div className="auth-success">
          <MailCheck size={40} />
          <p>We sent a confirmation link to <strong>{form.email}</strong>. Click the link to activate your account, then log in.</p>
          <Link to="/login" className="btn btn-primary btn-block">Go to login</Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Create your account" subtitle="Join your neighbours in improving the city.">
      <form onSubmit={handleSubmit} noValidate className="auth-form">
        <div className="field">
          <label htmlFor="fullName">Full name</label>
          <div className="input-icon"><User size={16} />
            <input id="fullName" autoComplete="name" value={form.fullName} onChange={set('fullName')} className={errors.fullName ? 'invalid' : ''} />
          </div>
          {errors.fullName && <p className="field-error">{errors.fullName}</p>}
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <div className="input-icon"><Mail size={16} />
            <input id="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} className={errors.email ? 'invalid' : ''} />
          </div>
          {errors.email && <p className="field-error">{errors.email}</p>}
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <div className="input-icon"><Lock size={16} />
            <input id="password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} className={errors.password ? 'invalid' : ''} />
          </div>
          {errors.password ? <p className="field-error">{errors.password}</p> : <p className="muted small">At least 8 characters, with letters and numbers.</p>}
        </div>
        <div className="field">
          <label htmlFor="confirm">Confirm password</label>
          <div className="input-icon"><Lock size={16} />
            <input id="confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} className={errors.confirm ? 'invalid' : ''} />
          </div>
          {errors.confirm && <p className="field-error">{errors.confirm}</p>}
        </div>
        <button className="btn btn-primary btn-block btn-lg" disabled={busy}>
          {busy ? <Spinner size={18} /> : <UserPlus size={18} />} Create account
        </button>
      </form>
      <p className="auth-switch">Already have an account? <Link to="/login">Log in</Link></p>
    </AuthShell>
  );
}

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

export default function Login() {
  const { user } = useAuth();
  const toast = useToast();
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
    if (!EMAIL_REGEX.test(form.email.trim())) errs.email = 'Enter a valid email address.';
    if (!form.password) errs.password = 'Enter your password.';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      await signIn({ email: form.email.trim(), password: form.password });
      toast.success('Welcome back!');
      navigate(redirectTo, { replace: true });
    } catch (error) {
      const msg = /invalid login credentials/i.test(error.message)
        ? 'Incorrect email or password.'
        : /email not confirmed/i.test(error.message)
          ? 'Please confirm your email address first (check your inbox).'
          : getErrorMessage(error);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Log in to CityFix" subtitle="Welcome back! Enter your details to continue.">
      <form onSubmit={handleSubmit} noValidate className="auth-form">
        <div className="field">
          <label htmlFor="email">Email</label>
          <div className="input-icon"><Mail size={16} />
            <input id="email" type="email" autoComplete="email" value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })} className={errors.email ? 'invalid' : ''} />
          </div>
          {errors.email && <p className="field-error">{errors.email}</p>}
        </div>
        <div className="field">
          <div className="label-row">
            <label htmlFor="password">Password</label>
            <Link to="/forgot-password" className="small">Forgot password?</Link>
          </div>
          <div className="input-icon"><Lock size={16} />
            <input id="password" type="password" autoComplete="current-password" value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })} className={errors.password ? 'invalid' : ''} />
          </div>
          {errors.password && <p className="field-error">{errors.password}</p>}
        </div>
        <button className="btn btn-primary btn-block btn-lg" disabled={busy}>
          {busy ? <Spinner size={18} /> : <LogIn size={18} />} Log in
        </button>
      </form>
      <p className="auth-switch">New to CityFix? <Link to="/register">Create an account</Link></p>
    </AuthShell>
  );
}

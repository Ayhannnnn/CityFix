import { useEffect, useState } from 'react';
import { Save, User, Mail, Shield, Calendar } from 'lucide-react';
import { Spinner } from '../components/Loader';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { updateProfile } from '../services/authService';
import { getErrorMessage } from '../utils/errors';
import { formatDate } from '../utils/format';

export default function Profile() {
  const { user, profile, setProfile, isAdmin } = useAuth();
  const toast = useToast();
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { setFullName(profile?.full_name || ''); }, [profile?.full_name]);

  async function handleSubmit(e) {
    e.preventDefault();
    const name = fullName.trim();
    if (name.length < 2 || name.length > 100) { setError('Name must be 2-100 characters.'); return; }
    setError('');
    setBusy(true);
    try {
      setProfile(await updateProfile(user.id, { fullName: name }));
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page narrow">
      <div className="page-header">
        <div>
          <h1>Your profile</h1>
          <p className="muted">Your name is shown publicly on reports you submit.</p>
        </div>
      </div>
      <div className="card panel">
        <dl className="info-list">
          <div><dt><Mail size={14} /> Email</dt><dd>{user.email}</dd></div>
          <div><dt><Shield size={14} /> Role</dt><dd><span className={`role-pill ${isAdmin ? 'admin' : ''}`}>{isAdmin ? 'Admin' : 'Citizen'}</span></dd></div>
          <div><dt><Calendar size={14} /> Member since</dt><dd>{formatDate(profile?.created_at || user.created_at)}</dd></div>
        </dl>
        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <div className="field">
            <label htmlFor="fullName">Full name</label>
            <div className="input-icon"><User size={16} />
              <input id="fullName" value={fullName} maxLength={100} onChange={(e) => setFullName(e.target.value)} className={error ? 'invalid' : ''} />
            </div>
            {error && <p className="field-error">{error}</p>}
          </div>
          <button className="btn btn-primary" disabled={busy}>{busy ? <Spinner size={16} /> : <Save size={16} />} Save changes</button>
        </form>
        <p className="muted small">Roles can only be changed by a CityFix administrator on the server.</p>
      </div>
    </div>
  );
}

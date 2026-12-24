import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, Plus, Pencil, Trash2, Save, X, Users, UserPlus, Building2, Route, PlugZap, Plug, Info, AlarmClock,
} from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog';
import { DepartmentTag } from '../components/Badges';
import { PageLoader, Spinner } from '../components/Loader';
import { EmptyState, ErrorState } from '../components/EmptyState';
import { useToast } from '../hooks/useToast';
import { useI18n } from '../hooks/useI18n';
import {
  getDepartments, getCategoryRouting, getDepartmentStats, getIntegrationEndpoints, saveDepartment, deleteDepartment,
  setCategoryDepartment, getDepartmentMembers, addDepartmentMember, removeDepartmentMember,
} from '../services/departmentService';
import { getErrorMessage } from '../utils/errors';
import { CATEGORIES } from '../utils/constants';

const EMPTY_FORM = {
  code: '', name: '', description: '', contact_email: '', response_hours: 48, resolution_hours: 336, is_demo: false, is_active: true,
};

function DepartmentForm({ initial, onSaved, onCancel }) {
  const { t } = useI18n();
  const toast = useToast();
  const [form, setForm] = useState({ ...EMPTY_FORM, ...initial });
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    if (!/^[a-z0-9_-]{2,40}$/.test(form.code.trim().toLowerCase())) { toast.error('departments.codeInvalid'); return; }
    if (form.name.trim().length < 2) { toast.error('departments.nameInvalid'); return; }
    setBusy(true);
    try {
      await saveDepartment(form);
      toast.success('departments.saved');
      onSaved();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card panel dept-form" onSubmit={handleSubmit}>
      <h2 className="panel-title">{form.id ? t('departments.editTitle') : t('departments.newTitle')}</h2>
      <div className="dept-form-grid">
        <div className="field">
          <label htmlFor="d-name">{t('departments.name')}</label>
          <input id="d-name" value={form.name} maxLength={120} onChange={set('name')} required />
        </div>
        <div className="field">
          <label htmlFor="d-code">{t('departments.code')}</label>
          <input id="d-code" value={form.code} maxLength={40} onChange={set('code')} placeholder="roads" required />
        </div>
        <div className="field">
          <label htmlFor="d-resp">{t('departments.responseHours')}</label>
          <input id="d-resp" type="number" min={1} max={2160} value={form.response_hours} onChange={set('response_hours')} required />
        </div>
        <div className="field">
          <label htmlFor="d-res">{t('departments.resolutionHours')}</label>
          <input id="d-res" type="number" min={1} max={8760} value={form.resolution_hours} onChange={set('resolution_hours')} required />
        </div>
        <div className="field">
          <label htmlFor="d-email">{t('departments.contactEmail')} <span className="muted">{t('form.optional')}</span></label>
          <input id="d-email" type="email" value={form.contact_email || ''} onChange={set('contact_email')} />
        </div>
        <div className="field dept-checks">
          <label className="checkbox"><input type="checkbox" checked={form.is_active} onChange={set('is_active')} /> {t('departments.active')}</label>
          <label className="checkbox"><input type="checkbox" checked={form.is_demo} onChange={set('is_demo')} /> {t('departments.isDemo')}</label>
        </div>
      </div>
      <div className="field">
        <label htmlFor="d-desc">{t('departments.description')} <span className="muted">{t('form.optional')}</span></label>
        <textarea id="d-desc" rows={2} maxLength={1000} value={form.description || ''} onChange={set('description')} />
      </div>
      <p className="muted small">{t('departments.demoFlagHint')}</p>
      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel}><X size={16} /> {t('common.cancel')}</button>
        <button className="btn btn-primary" disabled={busy}>{busy ? <Spinner size={16} /> : <Save size={16} />} {t('common.save')}</button>
      </div>
    </form>
  );
}

function Members({ department }) {
  const { t } = useI18n();
  const toast = useToast();
  const [members, setMembers] = useState(null);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    getDepartmentMembers(department.id).then(setMembers).catch((err) => toast.error(getErrorMessage(err)));
  }, [department.id, toast]);
  useEffect(() => { load(); }, [load]);

  async function handleAdd(e) {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    try {
      await addDepartmentMember(department.id, email);
      toast.success('departments.memberAdded');
      setEmail('');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove(userId) {
    try {
      await removeDepartmentMember(department.id, userId);
      toast.success('departments.memberRemoved');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <div className="dept-members">
      {members === null ? <Spinner size={16} /> : members.length === 0 ? (
        <p className="muted small">{t('departments.noMembers')}</p>
      ) : (
        <ul>
          {members.map((m) => (
            <li key={m.user_id}>
              <span>{m.member?.full_name || t('reporter.anonymous')}</span>
              <button className="btn btn-ghost btn-sm" onClick={() => handleRemove(m.user_id)} aria-label={t('departments.removeMember')}>
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form className="dept-member-add" onSubmit={handleAdd}>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('departments.memberEmailPh')}
          aria-label={t('departments.memberEmailPh')} />
        <button className="btn btn-secondary btn-sm" disabled={busy}>{busy ? <Spinner size={14} /> : <UserPlus size={14} />} {t('departments.addMember')}</button>
      </form>
      <p className="muted small">{t('departments.memberHint')}</p>
    </div>
  );
}

export default function AdminDepartments() {
  const { t } = useI18n();
  const toast = useToast();
  const [departments, setDepartments] = useState([]);
  const [routing, setRouting] = useState([]);
  const [stats, setStats] = useState([]);
  const [endpoints, setEndpoints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null); // null | {} (new) | department
  const [openMembers, setOpenMembers] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [list, routes, s, e] = await Promise.all([
        getDepartments(), getCategoryRouting(), getDepartmentStats(), getIntegrationEndpoints().catch(() => []),
      ]);
      setDepartments(list); setRouting(routes); setStats(s); setEndpoints(e);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function handleRouting(category, departmentId) {
    try {
      await setCategoryDepartment(category, departmentId);
      setRouting((list) => [...list.filter((r) => r.category !== category), ...(departmentId ? [{ category, department_id: departmentId }] : [])]);
      toast.success('departments.routingSaved');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteDepartment(toDelete.id);
      toast.success('departments.deleted');
      setToDelete(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  }

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="page">
      <Link to="/admin" className="back-link"><ArrowLeft size={16} /> {t('nav.admin')}</Link>
      <div className="page-header">
        <div>
          <h1>{t('departments.title')}</h1>
          <p className="muted">{t('departments.subtitle')}</p>
        </div>
        <div className="page-header-actions">
          <Link to="/department" className="btn btn-secondary"><AlarmClock size={16} /> {t('nav.departmentDashboard')}</Link>
          {!editing && <button className="btn btn-primary" onClick={() => setEditing({})}><Plus size={16} /> {t('departments.add')}</button>}
        </div>
      </div>

      <div className="notice card">
        <Info size={18} />
        <div>
          <strong>{t('departments.disclaimerTitle')}</strong>
          <p className="small">{t('departments.disclaimer')}</p>
        </div>
      </div>

      {editing && (
        <DepartmentForm key={editing.id || 'new'} initial={editing}
          onSaved={() => { setEditing(null); load(); }} onCancel={() => setEditing(null)} />
      )}

      {departments.length === 0 ? (
        <EmptyState icon={Building2} title={t('departments.noneYet')} message={t('departments.noneAdminText')} />
      ) : (
        <div className="dept-grid">
          {departments.map((d) => {
            const s = stats.find((x) => x.department_id === d.id);
            const connected = endpoints.some((e) => e.department_id === d.id && e.is_enabled && e.partnership_verified);
            return (
              <article key={d.id} className={`card dept-card ${d.is_active ? '' : 'inactive'}`}>
                <div className="dept-card-head">
                  <DepartmentTag department={d} />
                  {!d.is_active && <span className="badge">{t('departments.inactive')}</span>}
                </div>
                {d.description && <p className="muted small">{d.description}</p>}
                <dl className="info-list compact">
                  <div><dt>{t('departments.code')}</dt><dd className="issue-code">{d.code}</dd></div>
                  <div><dt>{t('departments.targetsShort')}</dt><dd>{t('departments.targetsValue', { response: d.response_hours, resolution: d.resolution_hours })}</dd></div>
                  <div><dt>{t('departments.statOpen')}</dt><dd>{s?.open_count ?? 0}</dd></div>
                  <div><dt>{t('departments.statOverdue')}</dt><dd className={s?.overdue_count ? 'text-danger' : ''}>{s?.overdue_count ?? 0}</dd></div>
                  <div>
                    <dt>{t('departments.integration')}</dt>
                    <dd className={`integration-state ${connected ? 'on' : ''}`}>
                      {connected ? <PlugZap size={14} /> : <Plug size={14} />} {connected ? t('departments.connected') : t('departments.notConnected')}
                    </dd>
                  </div>
                </dl>
                <div className="dept-card-actions">
                  <button className="btn btn-ghost btn-sm" onClick={() => setOpenMembers(openMembers === d.id ? null : d.id)}>
                    <Users size={14} /> {t('departments.operators')}
                  </button>
                  <Link className="btn btn-ghost btn-sm" to={`/department?dept=${d.id}`}><AlarmClock size={14} /> {t('departments.openDashboard')}</Link>
                  <button className="btn btn-ghost btn-sm" onClick={() => setEditing(d)}><Pencil size={14} /> {t('common.edit')}</button>
                  <button className="btn btn-ghost btn-sm text-danger" onClick={() => setToDelete(d)}><Trash2 size={14} /> {t('common.delete')}</button>
                </div>
                {openMembers === d.id && <Members department={d} />}
              </article>
            );
          })}
        </div>
      )}

      <section className="card panel">
        <h2 className="panel-title"><Route size={18} /> {t('departments.routingTitle')}</h2>
        <p className="muted small">{t('departments.routingHint')}</p>
        <div className="routing-list">
          {CATEGORIES.map((c) => (
            <label key={c.value} className="routing-row">
              <span><c.icon size={16} /> {t(`category.${c.value}`)}</span>
              <select value={routing.find((r) => r.category === c.value)?.department_id || ''}
                onChange={(e) => handleRouting(c.value, e.target.value)}>
                <option value="">{t('departments.notAssigned')}</option>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </label>
          ))}
        </div>
      </section>

      <section className="card panel">
        <h2 className="panel-title"><Plug size={18} /> {t('departments.integrationTitle')}</h2>
        <p className="small">{t('departments.integrationText')}</p>
        <p className="muted small">{t('departments.integrationDocs')}</p>
      </section>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title={t('departments.deleteTitle')}
        message={toDelete ? t('departments.deleteText', { name: toDelete.name }) : ''}
        confirmLabel={t('common.delete')}
        danger
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}

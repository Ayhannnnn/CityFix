import { Navigate, Outlet, useLocation, Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../hooks/useI18n';
import { PageLoader } from './Loader';
import { EmptyState } from './EmptyState';

// UX guard only. Admin actions are verified again by the database
// (is_admin() in RLS policies and in admin_update_issue_status()).
export default function AdminRoute() {
  const { user, isAdmin, loading } = useAuth();
  const { t } = useI18n();
  const location = useLocation();
  if (loading) return <PageLoader label={t('auth.checkingPermissions')} />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (!isAdmin) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title={t('auth.adminsOnly')}
        message={t('auth.noPermission')}
        action={<Link to="/dashboard" className="btn btn-primary">{t('auth.backToDashboard')}</Link>}
      />
    );
  }
  return <Outlet />;
}

import { Navigate, Outlet, useLocation, Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../hooks/useI18n';
import { PageLoader } from './Loader';
import { EmptyState } from './EmptyState';

// UX guard for department dashboards (department operators and admins).
// The database decides what each user can see and change.
export default function OperatorRoute() {
  const { user, isAdmin, isOperator, loading } = useAuth();
  const { t } = useI18n();
  const location = useLocation();
  if (loading) return <PageLoader label={t('auth.checkingPermissions')} />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (!isAdmin && !isOperator) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title={t('departments.operatorsOnly')}
        message={t('departments.operatorsOnlyText')}
        action={<Link to="/dashboard" className="btn btn-primary">{t('auth.backToDashboard')}</Link>}
      />
    );
  }
  return <Outlet />;
}

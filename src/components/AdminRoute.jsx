import { Navigate, Outlet, useLocation, Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { PageLoader } from './Loader';
import { EmptyState } from './EmptyState';

// UX guard only. Admin actions are verified again by the database
// (is_admin() in RLS policies and in admin_update_issue_status()).
export default function AdminRoute() {
  const { user, isAdmin, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader label="Checking permissions..." />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (!isAdmin) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Administrators only"
        message="You do not have permission to view this page."
        action={<Link to="/dashboard" className="btn btn-primary">Back to dashboard</Link>}
      />
    );
  }
  return <Outlet />;
}

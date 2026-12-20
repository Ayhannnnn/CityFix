import { useEffect } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout';
import AppLayout from './layouts/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';
import OperatorRoute from './components/OperatorRoute';
import ScrollToTop from './components/ScrollToTop';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import ReportIssue from './pages/ReportIssue';
import EditIssue from './pages/EditIssue';
import BrowseIssues from './pages/BrowseIssues';
import IssueDetails from './pages/IssueDetails';
import CityMap from './pages/CityMap';
import MyReports from './pages/MyReports';
import AdminDashboard from './pages/AdminDashboard';
import AdminDepartments from './pages/AdminDepartments';
import DepartmentDashboard from './pages/DepartmentDashboard';
import Leaderboard from './pages/Leaderboard';
import Profile from './pages/Profile';
import NotFound from './pages/NotFound';
import SetupRequired from './pages/SetupRequired';
import { isSupabaseConfigured } from './lib/supabase';
import { useAuth } from './hooks/useAuth';

export default function App() {
  const { recoveryMode } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // A password-recovery link logs the user in temporarily: send them to the reset form.
  useEffect(() => {
    if (recoveryMode && pathname !== '/reset-password') navigate('/reset-password', { replace: true });
  }, [recoveryMode, pathname, navigate]);

  if (!isSupabaseConfigured) return <SetupRequired />;

  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
        </Route>

        <Route element={<AppLayout />}>
          {/* Public app pages */}
          <Route path="/issues" element={<BrowseIssues />} />
          <Route path="/issues/:id" element={<IssueDetails />} />
          <Route path="/map" element={<CityMap />} />
          <Route path="/leaderboard" element={<Leaderboard />} />

          {/* Logged-in users */}
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/report" element={<ReportIssue />} />
            <Route path="/issues/:id/edit" element={<EditIssue />} />
            <Route path="/my-reports" element={<MyReports />} />
            <Route path="/profile" element={<Profile />} />
          </Route>

          {/* Department operators and admins */}
          <Route element={<OperatorRoute />}>
            <Route path="/department" element={<DepartmentDashboard />} />
          </Route>

          {/* Admins only */}
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/departments" element={<AdminDepartments />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  );
}

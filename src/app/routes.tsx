import { Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from '../features/auth/ProtectedRoute';
import { LoginPage } from '../features/auth/pages/LoginPage';
import { ResetPasswordPage } from '../features/auth/pages/ResetPasswordPage';
import { AppUserLayout } from './layouts/AppUserLayout';
import { AdminLayout } from './layouts/AdminLayout';
import { HomePage } from '@/features/qr/pages/HomePage';
import { RegisterMenuPage } from '@/features/menu/pages/RegisterMenuPage';
import { AdminMenuPlanPage } from '@/features/menu/pages/AdminMenuPlanPage';
import { AdminDashboardPage } from '@/features/dashboard/pages/AdminDashboardPage';
import { AdminRegisterOnBehalfPage } from '@/features/users/pages/AdminRegisterOnBehalfPage';
import { AdminSyncPage } from '../features/users/pages/AdminSyncPage';
import { PosKioskPage } from '@/features/scan/pages/PosKioskPage';
import { UserHistoryPage } from '@/features/users/pages/UserHistoryPage';
import { UserProfilePage } from '@/features/users/pages/UserProfilePage';
import { AdminUsersPresentPage } from '@/features/users/pages/AdminUsersPresentPage';
import { AdminTodayRegistrationsPage } from '@/features/users/pages/AdminTodayRegistrationsPage';
import { AdminQrManagementPage } from '@/features/qr/pages/AdminQrManagementPage';
import { AdminPosDevicesPage } from '@/features/scan/pages/AdminPosDevicesPage';
import { AdminReportsPage } from '@/features/dashboard/pages/AdminReportsPage';
import { AdminSettingsPage } from '@/features/dashboard/pages/AdminSettingsPage';
import { ScannerDashboardPage } from '@/features/dashboard/pages/ScannerDashboardPage';
const Forbidden = () => <div className="p-4">403 Forbidden</div>;

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/403" element={<Forbidden />} />

      {/* Routes cho mọi role (đã đăng nhập) - User App */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppUserLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/register-menu" element={<RegisterMenuPage />} />
          <Route path="/history" element={<UserHistoryPage />} />
          <Route path="/profile" element={<UserProfilePage />} />
        </Route>
      </Route>

      {/* Routes cho Scanner & Admin */}
      <Route element={<ProtectedRoute allowedRoles={['scanner', 'admin']} />}>
        <Route path="/scanner" element={<ScannerDashboardPage />} />
        <Route path="/pos" element={<PosKioskPage />} />
      </Route>

      {/* Routes cho Admin */}
      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/menu-plans" element={<AdminMenuPlanPage />} />
          <Route path="/admin/register-for-user" element={<AdminRegisterOnBehalfPage />} />
          <Route path="/admin/sync" element={<AdminSyncPage />} />
          <Route path="/admin/users-present" element={<AdminUsersPresentPage />} />
          <Route path="/admin/today-registrations" element={<AdminTodayRegistrationsPage />} />
          <Route path="/admin/qr-management" element={<AdminQrManagementPage />} />
          <Route path="/admin/pos-devices" element={<AdminPosDevicesPage />} />
          <Route path="/admin/reports" element={<AdminReportsPage />} />
          <Route path="/admin/settings" element={<AdminSettingsPage />} />
        </Route>
      </Route>
    </Routes>
  );
}

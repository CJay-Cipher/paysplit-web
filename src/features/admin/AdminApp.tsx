import { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import ForgotPasswordPage from '@/features/auth/ForgotPasswordPage'
import { AdminAuthPage } from './AdminAuthPage'
import { AdminAuthProvider } from './AdminAuthProvider'
import { AdminPublicOnly, RequireAdmin } from './AdminGuards'
import AdminLoginPage from './AdminLoginPage'
import { AdminShell } from './AdminShell'

const AdminOverviewPage = lazy(() => import('./AdminOverviewPage'))
const SalaryPaymentsPage = lazy(() => import('./SalaryPaymentsPage'))
const UsersPage = lazy(() => import('./UsersPage'))
const UserDetailPage = lazy(() => import('./UserDetailPage'))
const AdminReceiptPage = lazy(() => import('./AdminReceiptPage'))
const AdminSettingsPage = lazy(() => import('./AdminSettingsPage'))
const AdminNotFound = lazy(() => import('./AdminNotFound'))

/** Everything under /admin. It keeps its own session, apart from the customer's. */
export default function AdminApp() {
  return (
    <AdminAuthProvider>
      <Routes>
        <Route element={<AdminPublicOnly />}>
          <Route element={<AdminAuthPage />}>
            <Route path="login" element={<AdminLoginPage />} />
            <Route path="forgot-password" element={<ForgotPasswordPage loginPath="/admin/login" closeTo={null} />} />
          </Route>
        </Route>
        <Route element={<RequireAdmin />}>
          <Route path="receipts/:reference" element={<AdminReceiptPage />} />
          <Route element={<AdminShell />}>
            <Route index element={<Navigate to="/admin/overview" replace />} />
            <Route path="overview" element={<AdminOverviewPage />} />
            <Route path="overview/payments" element={<SalaryPaymentsPage />} />
            <Route path="users" element={<UsersPage />} />
            <Route path="users/:userId" element={<UserDetailPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
            <Route path="*" element={<AdminNotFound />} />
          </Route>
        </Route>
      </Routes>
    </AdminAuthProvider>
  )
}

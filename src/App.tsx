import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { PublicOnly, RequireAuth } from '@/components/layout/Guards'
import { Spinner } from '@/components/ui/Feedback'
import { AuthLayout } from '@/features/auth/AuthLayout'

const LoginPage = lazy(() => import('@/features/auth/LoginPage'))
const SignupPage = lazy(() => import('@/features/auth/SignupPage'))
const VerifyEmailPage = lazy(() => import('@/features/auth/VerifyEmailPage'))
const SetPasswordPage = lazy(() => import('@/features/auth/SetPasswordPage'))
const ForgotPasswordPage = lazy(() => import('@/features/auth/ForgotPasswordPage'))
const WelcomePage = lazy(() => import('@/features/auth/WelcomePage'))
const KycPage = lazy(() => import('@/features/kyc/KycPage'))
const DestinationsPage = lazy(() => import('@/features/destinations/DestinationsPage'))
const WalletDetailPage = lazy(() => import('@/features/destinations/WalletDetailPage'))
const BeneficiaryDetailPage = lazy(() => import('@/features/destinations/BeneficiaryDetailPage'))
const RulesPage = lazy(() => import('@/features/rules/RulesPage'))
const NotFound = lazy(() => import('@/pages/NotFound'))
const DashboardPage = lazy(() => import('@/features/dashboard/DashboardPage'))
const TransactionsPage = lazy(() => import('@/features/transactions/TransactionsPage'))
const ReceiptPage = lazy(() => import('@/features/transactions/ReceiptPage'))
const StatementPage = lazy(() => import('@/features/transactions/StatementPage'))
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage'))
const NotificationsPage = lazy(() => import('@/features/notifications/NotificationsPage'))

export function App() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-dvh place-items-center">
          <Spinner />
        </div>
      }
    >
      <Routes>
        <Route element={<PublicOnly />}>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/signup/verify" element={<VerifyEmailPage />} />
            <Route path="/signup/password" element={<SetPasswordPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          </Route>
        </Route>
        <Route element={<RequireAuth />}>
          <Route path="/welcome" element={<WelcomePage />} />
          <Route path="/transactions/:id/receipt" element={<ReceiptPage />} />
          <Route path="/transactions/statement" element={<StatementPage />} />
          <Route element={<AppShell />}>
            <Route path="/kyc" element={<KycPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/destinations" element={<DestinationsPage />} />
            <Route path="/destinations/wallets/:id" element={<WalletDetailPage />} />
            <Route path="/destinations/beneficiaries/:id" element={<BeneficiaryDetailPage />} />
            <Route path="/transactions" element={<TransactionsPage />} />
            <Route path="/split-rules" element={<RulesPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
          </Route>
        </Route>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  )
}

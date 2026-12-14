import { Suspense } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { Spinner } from '@/components/ui/Feedback'
import { AuthPage } from '@/features/auth/AuthLayout'
import { AdminLogo } from './AdminLogo'

/** Admin sign-in and password reset: a plain page with its own header, as the design has it. */
export function AdminAuthPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-page">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-[52px] max-w-[1440px] items-center justify-between gap-3 px-3 sm:px-5 md:h-14 lg:px-6">
          <AdminLogo />
          <Link to="/" className="whitespace-nowrap text-[13px] font-medium text-action-ink hover:underline sm:text-sm">
            Back to PaySplit
          </Link>
        </div>
      </header>
      <main id="main" className="grid flex-1 place-items-center px-4 py-8 sm:px-8">
        <div className="w-full max-w-[460px]">
          <AuthPage>
            <Suspense
              fallback={
                <div className="grid h-80 place-items-center">
                  <Spinner />
                </div>
              }
            >
              <Outlet />
            </Suspense>
          </AuthPage>
        </div>
      </main>
    </div>
  )
}

import { lazy, Suspense, useEffect, useState } from 'react'
import { Download, Plus } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Feedback'
import { useToast } from '@/components/ui/toast-context'
import { AccountPanel } from '@/components/layout/AccountPanel'
import { SignOutDialog } from '@/components/layout/SignOutDialog'
import { errorMessage } from '@/lib/api'
import { formatLongDate, greeting } from '@/lib/format'
import { markWelcomed, wasWelcomed } from '@/lib/session'
import { useAuth } from '@/features/auth/auth-context'
import { WalletFormModal } from '@/features/destinations/WalletFormModal'
import { exportStatement } from '@/features/transactions/api'
import { useDashboardSummary, useSalaryAccount } from './api'
import { BalanceSummary } from './BalanceSummary'
import { DashboardHero } from './DashboardHero'
import { NudgeCarousel } from './NudgeCarousel'
import { OnboardingBanner } from './OnboardingBanner'
import { RecentActivityCard } from './RecentActivityCard'
import { RunSplitDialog } from './RunSplitDialog'
import { SetupProgressModal } from './SetupProgressModal'
import { SetupWizard } from './SetupWizard'
import { SimulateCreditModal } from './SimulateCreditModal'
import { StatCards } from './StatCards'
import { WalletsPanel } from './WalletsPanel'
import { WelcomeBackDialog } from './WelcomeBackDialog'
import { WelcomeDialog } from './WelcomeDialog'

// The charts pull in the whole Recharts library, so they load after the rest of the dashboard is on screen.
const CashFlowCard = lazy(() => import('./CashFlowCard').then((m) => ({ default: m.CashFlowCard })))
const PartitionCard = lazy(() => import('./PartitionCard').then((m) => ({ default: m.PartitionCard })))

function CashFlowFallback() {
  return (
    <Card className="p-3.5 sm:p-6">
      <div role="status" aria-label="Loading cash flow">
        <Skeleton className="h-5 w-4/5 max-w-72" />
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <Skeleton className="h-14 w-40" />
          <div className="flex flex-col gap-3 sm:flex-row">
            <Skeleton className="h-10 rounded-full sm:w-[9.5rem]" />
            <Skeleton className="h-10 rounded-full sm:w-32" />
          </div>
        </div>
        <Skeleton className="mt-11 h-[220px] rounded-[1rem] sm:h-[260px]" />
      </div>
    </Card>
  )
}

function PartitionFallback() {
  return (
    <Card className="p-3.5 sm:p-6">
      <div role="status" aria-label="Loading salary partition" className="flex flex-col items-center gap-5">
        <Skeleton className="h-5 w-36 self-start" />
        <div className="relative size-[180px] sm:size-[220px]">
          <Skeleton className="size-full rounded-full" />
          <span className="absolute inset-[9%] rounded-full bg-surface" />
        </div>
        <div className="grid w-full grid-cols-2 gap-3">
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
        </div>
      </div>
    </Card>
  )
}

export default function DashboardPage() {
  const { user, onboarding, signOut } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const newAccount = (useLocation().state as { welcome?: boolean } | null)?.welcome === true
  // one welcome per sign-in: the first-time one for a new account, otherwise "welcome back" if setup is unfinished
  const [greeted, setGreeted] = useState(wasWelcomed)
  const welcome = newAccount && !greeted
  const welcomeBack = !newAccount && !greeted && onboarding !== null && onboarding.progress.percent < 100
  useEffect(() => {
    if (welcome || welcomeBack) markWelcomed()
  }, [welcome, welcomeBack])
  const summary = useDashboardSummary()
  const account = useSalaryAccount()

  const [accountOpen, setAccountOpen] = useState(false)
  const [signOutOpen, setSignOutOpen] = useState(false)
  const [runOpen, setRunOpen] = useState(false)
  const [simulateOpen, setSimulateOpen] = useState(false)
  const [progressOpen, setProgressOpen] = useState(false)
  const [wizardOpen, setWizardOpen] = useState(false)
  const [walletOpen, setWalletOpen] = useState(false)
  const [exporting, setExporting] = useState(false)

  const date = formatLongDate()
  const name = user?.firstName ?? summary.data?.firstName ?? ''

  const exportCsv = async () => {
    setExporting(true)
    try {
      await exportStatement()
      toast.success('Statement downloaded.')
    } catch (e) {
      toast.error(errorMessage(e, "We couldn't export your statement."))
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="flex flex-col gap-3 sm:gap-5">
      <DashboardHero
        title={`${greeting()}${name && `, ${name}`}!`}
        date={`${date.weekday}, ${date.rest}`}
        actions={
          <>
            <Button variant="onDark" onClick={() => void exportCsv()} loading={exporting} className="w-full whitespace-nowrap focus-visible:outline-white max-sm:px-2 sm:w-auto">
              <Download className="size-4 shrink-0" aria-hidden /> Export
            </Button>
            <Button onClick={() => setWalletOpen(true)} className="w-full whitespace-nowrap focus-visible:outline-white max-sm:px-2 sm:w-auto">
              <Plus className="size-4 shrink-0" aria-hidden /> Create Wallet
            </Button>
          </>
        }
      >
        <NudgeCarousel onboarding={onboarding} unread={summary.data?.unreadNotifications ?? 0} onOpenWizard={() => setWizardOpen(true)} />
      </DashboardHero>

      <OnboardingBanner onboarding={onboarding} onOpen={() => setProgressOpen(true)} />

      <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,3fr)] lg:gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,3fr)]">
        <BalanceSummary query={account} onAccountDetails={() => setAccountOpen(true)} onRunSplit={() => setRunOpen(true)} onSimulate={() => setSimulateOpen(true)} />
        <StatCards query={summary} />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Suspense fallback={<CashFlowFallback />}>
          <CashFlowCard />
        </Suspense>
        <Suspense fallback={<PartitionFallback />}>
          <PartitionCard query={summary} onAddSalary={() => setWizardOpen(true)} />
        </Suspense>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <RecentActivityCard />
        <WalletsPanel onCreate={() => setWalletOpen(true)} />
      </div>

      <AccountPanel open={accountOpen} onOpenChange={setAccountOpen} onSignOut={() => setSignOutOpen(true)} />
      <SignOutDialog open={signOutOpen} onOpenChange={setSignOutOpen} onConfirm={signOut} />
      <RunSplitDialog open={runOpen} onOpenChange={setRunOpen} />
      <SimulateCreditModal open={simulateOpen} onOpenChange={setSimulateOpen} />
      <SetupProgressModal open={progressOpen} onOpenChange={setProgressOpen} onboarding={onboarding} onOpenWizard={() => setWizardOpen(true)} />
      <SetupWizard open={wizardOpen} onOpenChange={setWizardOpen} />
      <WalletFormModal open={walletOpen} onOpenChange={setWalletOpen} />
      <WelcomeDialog
        open={welcome}
        onClose={() => {
          setGreeted(true)
          navigate('.', { replace: true, state: null })
        }}
      />
      {onboarding && <WelcomeBackDialog open={welcomeBack} onClose={() => setGreeted(true)} onboarding={onboarding} onContinueSetup={() => setWizardOpen(true)} />}
    </div>
  )
}

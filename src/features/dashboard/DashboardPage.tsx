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

function ChartFallback({ label }: { label: string }) {
  return (
    <Card className="p-3.5 sm:p-6">
      <div role="status" aria-label={label}>
        <Skeleton className="h-6 w-40" />
        <Skeleton className="mt-6 h-[220px] rounded-[1rem] sm:h-[260px]" />
      </div>
    </Card>
  )
}

export default function DashboardPage() {
  const { user, onboarding } = useAuth()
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
            <Button variant="onDark" onClick={() => void exportCsv()} loading={exporting} className="w-full whitespace-nowrap focus-visible:outline-white max-sm:h-10 max-sm:text-[13px] sm:w-auto">
              <Download className="size-4" aria-hidden /> Export
            </Button>
            <Button onClick={() => setWalletOpen(true)} className="w-full whitespace-nowrap focus-visible:outline-white max-sm:h-10 max-sm:text-[13px] sm:w-auto">
              <Plus className="size-4" aria-hidden /> Create Wallet
            </Button>
          </>
        }
      >
        <NudgeCarousel onboarding={onboarding} unread={summary.data?.unreadNotifications ?? 0} onOpenWizard={() => setWizardOpen(true)} />
      </DashboardHero>

      <OnboardingBanner onboarding={onboarding} onOpen={() => setProgressOpen(true)} />

      <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,3fr)] lg:items-center lg:gap-5">
        <BalanceSummary query={account} onAccountDetails={() => setAccountOpen(true)} onRunSplit={() => setRunOpen(true)} onSimulate={() => setSimulateOpen(true)} />
        <StatCards query={summary} />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Suspense fallback={<ChartFallback label="Loading cash flow" />}>
          <CashFlowCard />
        </Suspense>
        <Suspense fallback={<ChartFallback label="Loading salary partition" />}>
          <PartitionCard query={summary} onAddSalary={() => setWizardOpen(true)} />
        </Suspense>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <RecentActivityCard />
        <WalletsPanel onCreate={() => setWalletOpen(true)} />
      </div>

      <AccountPanel open={accountOpen} onOpenChange={setAccountOpen} onSignOut={() => setSignOutOpen(true)} />
      <SignOutDialog open={signOutOpen} onOpenChange={setSignOutOpen} />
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

import { useState } from 'react'
import { Download, Plus } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/toast-context'
import { SignOutDialog } from '@/components/layout/SignOutDialog'
import { errorMessage } from '@/lib/api'
import { formatLongDate, greeting } from '@/lib/format'
import { useAuth } from '@/features/auth/auth-context'
import { WalletFormModal } from '@/features/destinations/WalletFormModal'
import { exportStatement } from '@/features/transactions/api'
import { AccountDetailsModal } from './AccountDetailsModal'
import { useDashboardSummary, useSalaryAccount } from './api'
import { BalanceHero } from './BalanceHero'
import { CashFlowCard } from './CashFlowCard'
import { NudgeCarousel } from './NudgeCarousel'
import { OnboardingBanner } from './OnboardingBanner'
import { PartitionCard } from './PartitionCard'
import { RecentActivityCard } from './RecentActivityCard'
import { RunSplitDialog } from './RunSplitDialog'
import { SetupProgressModal } from './SetupProgressModal'
import { SetupWizard } from './SetupWizard'
import { SimulateCreditModal } from './SimulateCreditModal'
import { StatCards } from './StatCards'
import { WalletsPanel } from './WalletsPanel'

export default function DashboardPage() {
  const { user, onboarding } = useAuth()
  const toast = useToast()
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
    <div className="flex flex-col gap-4 sm:gap-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted">
            {date.weekday}, {date.rest}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-[32px] sm:leading-10">
            {greeting()}
            {name && `, ${name}`}
          </h1>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:flex">
          <Button variant="outline" onClick={() => void exportCsv()} loading={exporting} className="w-full sm:w-auto">
            <Download className="size-4" aria-hidden /> Export
          </Button>
          <Button onClick={() => setWalletOpen(true)} className="w-full sm:w-auto">
            <Plus className="size-4" aria-hidden /> Create Wallet
          </Button>
        </div>
      </div>

      <OnboardingBanner onboarding={onboarding} onOpen={() => setProgressOpen(true)} />

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <BalanceHero query={account} onAccountDetails={() => setAccountOpen(true)} onRunSplit={() => setRunOpen(true)} onSimulate={() => setSimulateOpen(true)} />
        </div>
        <NudgeCarousel onboarding={onboarding} unread={summary.data?.unreadNotifications ?? 0} onOpenWizard={() => setWizardOpen(true)} />
      </div>

      <StatCards query={summary} />

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <CashFlowCard />
        <PartitionCard query={summary} onAddSalary={() => setWizardOpen(true)} />
      </div>

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <RecentActivityCard />
        <WalletsPanel onCreate={() => setWalletOpen(true)} />
      </div>

      <AccountDetailsModal open={accountOpen} onOpenChange={setAccountOpen} account={account.data} onSignOut={() => setSignOutOpen(true)} />
      <SignOutDialog open={signOutOpen} onOpenChange={setSignOutOpen} />
      <RunSplitDialog open={runOpen} onOpenChange={setRunOpen} />
      <SimulateCreditModal open={simulateOpen} onOpenChange={setSimulateOpen} />
      <SetupProgressModal open={progressOpen} onOpenChange={setProgressOpen} onboarding={onboarding} onOpenWizard={() => setWizardOpen(true)} />
      <SetupWizard open={wizardOpen} onOpenChange={setWizardOpen} />
      <WalletFormModal open={walletOpen} onOpenChange={setWalletOpen} />
    </div>
  )
}

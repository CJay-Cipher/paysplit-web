import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Tabs'
import { PageHeader } from '@/components/layout/PageHeader'
import { KycNotice } from '@/features/kyc/KycNotice'
import { BeneficiariesTab } from './BeneficiariesTab'
import { BeneficiaryFormModal } from './BeneficiaryFormModal'
import { PagePanel } from '@/components/layout/PagePanel'
import { WalletFormModal } from './WalletFormModal'
import { WalletsTab } from './WalletsTab'

type Tab = 'wallets' | 'beneficiaries'

export default function DestinationsPage() {
  const [params, setParams] = useSearchParams()
  const tab: Tab = params.get('tab') === 'beneficiaries' ? 'beneficiaries' : 'wallets'
  const [walletOpen, setWalletOpen] = useState(false)
  const [beneficiaryOpen, setBeneficiaryOpen] = useState(false)

  return (
    <>
      <PageHeader title="Destinations" crumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Destinations' }]} />
      <PagePanel>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Segmented
            label="Destination type"
            className="max-[359px]:[&>button]:h-8 max-[359px]:[&>button]:px-2.5 max-[359px]:[&>button]:text-[13px]"
            value={tab}
            onValueChange={(v) => setParams(v === 'wallets' ? {} : { tab: v }, { replace: true })}
            items={[
              { value: 'wallets', label: 'Wallets' },
              { value: 'beneficiaries', label: 'Beneficiaries' },
            ]}
          />
          {/* Phones keep the button short so it shares the tabs' row; screen readers hear it in full. */}
          {tab === 'wallets' ? (
            <Button onClick={() => setWalletOpen(true)} className="max-[359px]:px-3">
              <Plus className="size-4" aria-hidden />
              <span>
                Create<span className="max-sm:sr-only"> Wallet</span>
              </span>
            </Button>
          ) : (
            <Button onClick={() => setBeneficiaryOpen(true)} className="max-[359px]:px-3">
              <Plus className="size-4" aria-hidden />
              <span>
                Add<span className="max-sm:sr-only"> beneficiary</span>
              </span>
            </Button>
          )}
        </div>
        {tab === 'beneficiaries' && <KycNotice restricted="You can save recipients now, but payments to them stay on hold until then." />}
        <div key={tab} className="tab-enter flex flex-col gap-4">
          {tab === 'wallets' ? <WalletsTab onCreate={() => setWalletOpen(true)} /> : <BeneficiariesTab onAdd={() => setBeneficiaryOpen(true)} />}
        </div>
      </PagePanel>
      <WalletFormModal open={walletOpen} onOpenChange={setWalletOpen} />
      <BeneficiaryFormModal open={beneficiaryOpen} onOpenChange={setBeneficiaryOpen} />
    </>
  )
}

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Tabs'
import { PageHeader } from '@/components/layout/PageHeader'
import { KycNotice } from '@/features/kyc/KycNotice'
import { BeneficiariesTab } from './BeneficiariesTab'
import { BeneficiaryFormModal } from './BeneficiaryFormModal'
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
      <PageHeader
        title="Destinations"
        crumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Destinations' }]}
        actions={
          tab === 'wallets' ? (
            <Button onClick={() => setWalletOpen(true)} className="w-full sm:w-auto">
              <Plus className="size-4" aria-hidden /> Create Wallet
            </Button>
          ) : (
            <Button onClick={() => setBeneficiaryOpen(true)} className="w-full sm:w-auto">
              <Plus className="size-4" aria-hidden /> Add beneficiary
            </Button>
          )
        }
      />
      <div className="mb-4 sm:mb-5">
        <Segmented
          fill
          label="Destination type"
          value={tab}
          onValueChange={(v) => setParams(v === 'wallets' ? {} : { tab: v }, { replace: true })}
          items={[
            { value: 'wallets', label: 'Wallets' },
            { value: 'beneficiaries', label: 'Beneficiaries' },
          ]}
        />
      </div>
      {tab === 'beneficiaries' && <KycNotice className="mb-5" restricted="You can save recipients now, but payments to them stay on hold until then." />}
      <div key={tab} className="tab-enter">
        {tab === 'wallets' ? <WalletsTab onCreate={() => setWalletOpen(true)} /> : <BeneficiariesTab onAdd={() => setBeneficiaryOpen(true)} />}
      </div>
      <WalletFormModal open={walletOpen} onOpenChange={setWalletOpen} />
      <BeneficiaryFormModal open={beneficiaryOpen} onOpenChange={setBeneficiaryOpen} />
    </>
  )
}

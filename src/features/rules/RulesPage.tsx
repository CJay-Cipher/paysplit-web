import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { PageHeader } from '@/components/layout/PageHeader'
import { PagePanel } from '@/components/layout/PagePanel'
import { KycNotice } from '@/features/kyc/KycNotice'
import { useAllRules, useRule, useRuleSummary } from './api'
import { BaselineCard } from './BaselineCard'
import { RuleFormModal, type RulePreset } from './RuleFormModal'
import { RulesTable } from './RulesTable'
import type { DestinationKind, SplitRule } from './types'

type Dialog = { mode: 'create'; preset?: RulePreset } | { mode: 'edit'; rule: SplitRule }

export default function RulesPage() {
  const [params, setParams] = useSearchParams()
  const summary = useRuleSummary()
  const allRules = useAllRules()
  const [local, setLocal] = useState<Dialog | null>(null)

  // Deep links from elsewhere in the app:
  //   /split-rules?new=wallet&id=…   (Create Rule on a wallet or beneficiary)
  //   /split-rules?edit=<ruleId>     (Reconfigure Rule)
  const newKind = params.get('new')
  const newId = params.get('id')
  const editId = params.get('edit')
  const linkedRule = useRule(editId)

  const fromLink: Dialog | null =
    newKind === 'wallet' || newKind === 'beneficiary'
      ? { mode: 'create', preset: newId ? { kind: newKind as DestinationKind, id: newId } : undefined }
      : editId && linkedRule.data
        ? { mode: 'edit', rule: linkedRule.data }
        : null
  const dialog = local ?? fromLink

  const close = () => {
    setLocal(null)
    if (params.size) setParams({}, { replace: true })
  }

  return (
    <>
      <PageHeader
        title="Split Rules"
        crumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Split Rules' }]}
        besideTitle
        actions={
          <Button onClick={() => setLocal({ mode: 'create' })}>
            <Plus className="size-4" aria-hidden />
            <span>
              <span className="max-sm:sr-only">Add </span>New Rule
            </span>
          </Button>
        }
      />
      <PagePanel>
        <KycNotice restricted="You can still create and edit rules, but they will not run and no money will move until you are verified." />
        <BaselineCard query={summary} rules={allRules.data} />
        <RulesTable onAdd={() => setLocal({ mode: 'create' })} onEdit={(rule) => setLocal({ mode: 'edit', rule })} />
      </PagePanel>
      <RuleFormModal
        key={dialog ? (dialog.mode === 'edit' ? dialog.rule.id : `new-${dialog.preset?.id ?? ''}`) : 'closed'}
        open={dialog !== null}
        onOpenChange={(o) => !o && close()}
        rule={dialog?.mode === 'edit' ? dialog.rule : undefined}
        preset={dialog?.mode === 'create' ? dialog.preset : undefined}
      />
    </>
  )
}

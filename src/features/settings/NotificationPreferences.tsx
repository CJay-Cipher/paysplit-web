import { useState } from 'react'
import { cn } from '@/lib/cn'
import { Button } from '@/components/ui/Button'
import { ErrorState, FormError, ListSkeleton } from '@/components/ui/Feedback'
import { Switch } from '@/components/ui/Switch'
import { useToast } from '@/components/ui/toast-context'
import { errorMessage } from '@/lib/api'
import { useNotificationSettings, useSaveNotificationSettings } from './api'
import { CHANNELS, TOPICS, type Channel, type Preferences, type Topic } from './types'

const CHANNEL_LABEL: Record<Channel, string> = { email: 'Email', push: 'Push', sms: 'SMS' }
const TOPIC_LABEL: Record<Topic, string> = {
  salaryReceived: 'Salary received',
  splitCompleted: 'Split completed',
  transferUpdates: 'Transfer updates',
  accountUpdates: 'Account updates',
}
const TOPIC_FALLBACK: Record<Topic, string> = {
  salaryReceived: 'Salary received in your PaySplit account',
  splitCompleted: 'Split rules ran and money was distributed',
  transferUpdates: 'Beneficiary transfer succeeded, failed or was reversed',
  accountUpdates: 'Security and account updates (KYC, password, setup)',
}

export function NotificationPreferences() {
  const toast = useToast()
  const query = useNotificationSettings()
  const save = useSaveNotificationSettings()
  const [draft, setDraft] = useState<Preferences | null>(null)
  const [error, setError] = useState<string | null>(null)

  if (query.isPending) return <ListSkeleton rows={4} label="Loading notification preferences" />
  if (query.isError) return <ErrorState error={query.error} title="We couldn't load your notification settings" onRetry={() => void query.refetch()} className="py-8" />

  const { preferences, topics, deliveredChannels } = query.data
  const current = draft ?? preferences
  const dirty = draft !== null && JSON.stringify(draft) !== JSON.stringify(preferences)
  const channels = [...CHANNELS].sort((a, b) => Number(deliveredChannels.includes(b)) - Number(deliveredChannels.includes(a)))

  const toggle = (channel: Channel, topic: Topic, value: boolean) => {
    setDraft({ ...current, [channel]: { ...current[channel], [topic]: value } })
  }

  const onSave = async () => {
    if (!draft) return
    setError(null)
    try {
      await save.mutateAsync(draft)
      setDraft(null)
      toast.success('Notification settings saved.')
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  const undelivered = channels.filter((c) => !deliveredChannels.includes(c)).map((c) => CHANNEL_LABEL[c])

  return (
    <div className="flex flex-col gap-4">
      <FormError message={error} />
      <div className="overflow-x-auto">
        <table className="w-full sm:min-w-[420px] text-left text-sm">
          <caption className="sr-only">Choose how you are told about each kind of event</caption>
          <thead>
            <tr className="border-b border-line text-[13px] text-muted">
              <th scope="col" className="py-3 pr-3 font-medium">Notify me when</th>
              {channels.map((c) => (
                <th key={c} scope="col" className={cn('px-2 py-3 text-center font-medium', !deliveredChannels.includes(c) && 'hidden sm:table-cell')}>
                  {CHANNEL_LABEL[c]}
                  {!deliveredChannels.includes(c) && <span className="block text-[11px] font-normal">Coming soon</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {TOPICS.map((topic) => (
              <tr key={topic} className="border-b border-line/70 last:border-0">
                <th scope="row" className="py-3.5 pr-3 font-normal">
                  <span className="block font-medium text-ink">{TOPIC_LABEL[topic]}</span>
                  <span className="block text-[13px] text-muted">{topics[topic] ?? TOPIC_FALLBACK[topic]}</span>
                </th>
                {channels.map((c) => (
                  <td key={c} className={cn('px-2 py-3.5 text-center', !deliveredChannels.includes(c) && 'hidden sm:table-cell')}>
                    <span className="inline-flex">
                      <Switch
                        checked={current[c][topic]}
                        onCheckedChange={(v) => toggle(c, topic, v)}
                        disabled={!deliveredChannels.includes(c)}
                        label={`${CHANNEL_LABEL[c]} notification for ${TOPIC_LABEL[topic].toLowerCase()}`}
                      />
                    </span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {undelivered.length > 0 && <p className="text-[13px] text-muted">{undelivered.join(' and ')} notifications are not delivered yet, so those switches are locked for now.</p>}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {dirty && (
          <Button size="lg" variant="outline" onClick={() => setDraft(null)} disabled={save.isPending}>
            Discard
          </Button>
        )}
        <Button size="lg" onClick={() => void onSave()} loading={save.isPending} disabled={!dirty}>
          Save preferences
        </Button>
      </div>
    </div>
  )
}

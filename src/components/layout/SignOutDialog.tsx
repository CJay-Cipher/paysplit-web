import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useAuth } from '@/features/auth/auth-context'

export function SignOutDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { signOut } = useAuth()
  const [busy, setBusy] = useState(false)
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title="Sign out of Paysplit?"
      description="You'll need to sign in again to see your salary splits."
      footer={
        <div className="flex gap-3">
          <Button variant="outline" fullWidth onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            fullWidth
            loading={busy}
            onClick={async () => {
              setBusy(true)
              await signOut()
            }}
          >
            Sign out
          </Button>
        </div>
      }
    />
  )
}

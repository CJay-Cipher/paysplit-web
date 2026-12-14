import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useAdminAuth } from './auth-context'
import { roleLabel } from './normalize'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSignOut: () => void
}

/** The panel under the admin's avatar: who they are, settings and sign out. */
export function AdminAccountPanel({ open, onOpenChange, onSignOut }: Props) {
  const { admin } = useAdminAuth()
  const navigate = useNavigate()
  const close = () => onOpenChange(false)
  const name = [admin?.firstName, admin?.lastName].filter(Boolean).join(' ')

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      placement="top-right"
      size="sm"
      title="Your account"
      hideTitle
      hideClose
      footer={
        <div className="flex gap-3">
          <Button
            variant="outline"
            fullWidth
            onClick={() => {
              close()
              onSignOut()
            }}
          >
            Log Out
          </Button>
          <Button
            fullWidth
            onClick={() => {
              close()
              navigate('/admin/settings')
            }}
          >
            Settings
          </Button>
        </div>
      }
    >
      <div className="flex items-center gap-3">
        <Avatar src={admin?.profileImageUrl} firstName={admin?.firstName} lastName={admin?.lastName} className="size-11 text-sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-lg font-bold leading-6 text-ink">{name || 'Your account'}</p>
          <p className="truncate text-xs text-muted">{roleLabel(admin?.role ?? null)}</p>
        </div>
        <Dialog.Close aria-label="Close" className="-mr-2 grid size-9 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-gray-50">
          <X className="size-5" aria-hidden />
        </Dialog.Close>
      </div>
      {admin?.email && (
        <dl className="mt-4 border-t border-line pt-3">
          <dt className="text-xs text-muted">Email:</dt>
          <dd className="mt-0.5 break-words text-sm font-medium text-ink">{admin.email}</dd>
        </dl>
      )}
    </Modal>
  )
}

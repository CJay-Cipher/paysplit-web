import { useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Check, Copy } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { PagePanel } from '@/components/layout/PagePanel'
import { SignOutDialog } from '@/components/layout/SignOutDialog'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { FormError } from '@/components/ui/Feedback'
import { Field, Input } from '@/components/ui/Field'
import { useToast } from '@/components/ui/toast-context'
import { ChangePasswordForm } from '@/features/settings/ChangePasswordForm'
import { ApiError, errorMessage } from '@/lib/api'
import { formatDate } from '@/lib/format'
import { useUpdateAdminProfile, type AdminProfileInput } from './api'
import { useAdminAuth } from './auth-context'
import { roleLabel } from './normalize'
import type { AdminProfile } from './types'

const CARD = 'rounded-2xl border border-line bg-surface p-4 sm:p-5'
const HEADING = 'px-3 py-3 text-[15px] font-semibold text-ink sm:px-4 sm:text-base'

/** Who is signed in: photo, name and role, the account facts and the way out. */
function AdminCard({ admin, onSignOut }: { admin: AdminProfile; onSignOut: () => void }) {
  const toast = useToast()
  const [copied, setCopied] = useState(false)
  const copy = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
      toast.success('Account ID copied.')
    } catch {
      toast.error("We couldn't copy that. Select the ID and copy it manually.")
    }
  }
  const rows: [string, ReactNode][] = []
  if (admin.accountId) {
    const id = admin.accountId
    rows.push([
      'Account ID',
      <span key="id" className="flex min-w-0 items-center gap-1">
        <span className="break-all">{id}</span>
        <button type="button" onClick={() => void copy(id)} aria-label="Copy account ID" className="-mr-2 grid size-9 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-primary-100">
          {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
        </button>
      </span>,
    ])
  }
  if (admin.createdAt) rows.push(['Created', formatDate(admin.createdAt)])

  return (
    <div className="flex flex-col rounded-[1.5rem] border border-primary-100 bg-gradient-to-b from-primary-50 to-surface to-70% p-4 sm:p-5">
      <div className="flex items-center gap-4">
        <Avatar src={admin.profileImageUrl} firstName={admin.firstName} lastName={admin.lastName} className="size-16 shrink-0 text-xl ring-4 ring-surface sm:size-[72px] sm:text-2xl" />
        <div className="min-w-0">
          <h2 className="break-words font-display text-lg font-bold leading-6 tracking-tight text-ink sm:text-xl sm:leading-7">
            {[admin.firstName, admin.lastName].filter(Boolean).join(' ') || 'Admin'}
          </h2>
          <p className="mt-0.5 text-[13px] text-muted">{roleLabel(admin.role)}</p>
        </div>
      </div>
      {rows.length > 0 && (
        <dl className="mt-4 border-t border-primary-100 pt-2 text-[13px] sm:text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex min-h-9 items-center justify-between gap-3">
              <dt className="shrink-0 text-muted">{label}</dt>
              <dd className="min-w-0 font-medium text-ink">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <Button variant="ghost" fullWidth onClick={onSignOut} className="mt-4 border border-action/50 bg-surface">
        Sign out
      </Button>
    </div>
  )
}

const detailsSchema = (hadPhone: boolean) =>
  z.object({
    firstName: z.string().trim().min(1, 'Enter your first name').max(60, 'Use 60 characters or fewer'),
    lastName: z.string().trim().min(1, 'Enter your last name').max(60, 'Use 60 characters or fewer'),
    phoneNumber: z
      .string()
      .trim()
      // The API has no way to remove a number, so an emptied field would silently keep the old one.
      .refine((v) => v !== '' || !hadPhone, 'Enter a phone number')
      .refine((v) => v === '' || /^\+?\d{10,15}$/.test(v.replace(/[\s-]/g, '')), 'Enter a valid phone number, for example 08012345678 or +2348012345678'),
  })
type Details = z.infer<ReturnType<typeof detailsSchema>>

function DetailsForm({ admin }: { admin: AdminProfile }) {
  const toast = useToast()
  const update = useUpdateAdminProfile()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<Details>({
    resolver: zodResolver(detailsSchema(Boolean(admin.phoneNumber))),
    values: { firstName: admin.firstName, lastName: admin.lastName, phoneNumber: admin.phoneNumber ?? '' },
    resetOptions: { keepDirtyValues: true },
  })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    const body: AdminProfileInput = { firstName: values.firstName.trim(), lastName: values.lastName.trim() }
    const phone = values.phoneNumber.replace(/[\s-]/g, '')
    if (phone) body.phoneNumber = phone
    try {
      await update.mutateAsync(body)
      toast.success('Personal details saved.')
      reset(values)
    } catch (e) {
      if (e instanceof ApiError && e.code === 'INVALID_PHONE') setError('phoneNumber', { message: e.message }, { shouldFocus: true })
      else setFormError(errorMessage(e))
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormError message={formError} />
      <div className="grid gap-4 sm:grid-cols-2 sm:items-start">
        <Field label="First name" error={errors.firstName?.message} required>
          <Input autoComplete="given-name" {...register('firstName')} />
        </Field>
        <Field label="Last name" error={errors.lastName?.message} required>
          <Input autoComplete="family-name" {...register('lastName')} />
        </Field>
        <Field label="Email address" hint="Your email can't be changed here.">
          <Input value={admin.email} readOnly disabled autoComplete="email" />
        </Field>
        <Field label="Phone number" error={errors.phoneNumber?.message} optionalLabel={!admin.phoneNumber}>
          <Input type="tel" inputMode="tel" autoComplete="tel" placeholder="e.g. 08012345678" {...register('phoneNumber')} />
        </Field>
      </div>
      <Button type="submit" size="lg" loading={isSubmitting} disabled={!isDirty} className="sm:self-end">
        Save changes
      </Button>
    </form>
  )
}

export default function AdminSettingsPage() {
  const { admin, signOut } = useAdminAuth()
  const [signOutOpen, setSignOutOpen] = useState(false)
  if (!admin) return null

  return (
    <>
      <PageHeader title="Settings" crumbs={[{ label: 'Overview', to: '/admin/overview' }, { label: 'Settings' }]} />
      <PagePanel>
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
          <AdminCard admin={admin} onSignOut={() => setSignOutOpen(true)} />
          <div className="min-w-0 rounded-[1.25rem] border border-line bg-panel p-1.5">
            <section aria-labelledby="personal-title">
              <h2 id="personal-title" className={HEADING}>
                Personal details
              </h2>
              <div className={CARD}>
                <DetailsForm admin={admin} />
              </div>
            </section>
            <section aria-labelledby="security-title">
              <h2 id="security-title" className={HEADING}>
                Security
              </h2>
              <div className={CARD}>
                <p className="text-sm font-semibold text-ink">Password</p>
                <p className="mb-4 text-[13px] text-muted">{admin.passwordLastUpdated ? `Last updated ${formatDate(admin.passwordLastUpdated)}` : 'Changing it signs you out on your other devices.'}</p>
                <ChangePasswordForm scope="admin" wide />
              </div>
            </section>
          </div>
        </div>
      </PagePanel>
      <SignOutDialog open={signOutOpen} onOpenChange={setSignOutOpen} onConfirm={signOut} />
    </>
  )
}

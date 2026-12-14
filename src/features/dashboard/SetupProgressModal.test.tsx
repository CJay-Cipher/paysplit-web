import { screen } from '@testing-library/react'
import type { Onboarding } from '@/features/auth/schemas'
import { renderWithProviders } from '@/test/render'
import { SetupProgressModal } from './SetupProgressModal'

const onboarding = (kycStatus: string) =>
  ({
    kycStatus,
    setupChecklist: { salaryDateSet: false },
    progress: { signupCompleted: true, kycCompleted: false, setupCompleted: false, percent: 34 },
  }) as Onboarding

const show = (kycStatus: string) => renderWithProviders(<SetupProgressModal open onOpenChange={() => {}} onboarding={onboarding(kycStatus)} onOpenWizard={() => {}} />)

describe('SetupProgressModal', () => {
  it('says what each step is for', () => {
    show('not_started')
    for (const text of ['Create your Paysplit account', 'Verify using a government-issued ID', 'Add salary source and set your first rule']) {
      expect(screen.getByText(text)).toBeInTheDocument()
    }
    expect(screen.getAllByRole('button', { name: 'Start' })).toHaveLength(2)
  })

  it('does not ask someone under review to start over', () => {
    show('pending_review')
    expect(screen.getByText('We are checking your identity')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'View' })).toHaveAccessibleDescription('Complete KYC')
  })
})

import { z } from 'zod'
import { request } from '@/lib/api'
import { onboardingSchema } from '@/features/auth/schemas'

const stepStatus = z
  .object({
    status: z.string().optional(),
    failureReason: z.string().nullish(),
    attemptsRemaining: z.number().nullish(),
    retryAvailableAt: z.string().nullish(),
  })
  .passthrough()

export const kycStatusSchema = z
  .object({
    kycStatus: z.string(),
    currentStep: z.string().nullish(),
    steps: z
      .object({
        profile: z.object({ completed: z.boolean(), countryCode: z.string().nullish(), phoneNumber: z.string().nullish() }).passthrough(),
        identity: stepStatus.extend({ method: z.string().nullish(), maskedIdNumber: z.string().nullish() }),
        liveness: stepStatus,
      })
      .passthrough(),
    onboarding: onboardingSchema.optional(),
  })
  .passthrough()
export type KycStatus = z.infer<typeof kycStatusSchema>

export type DocumentType = 'passport' | 'drivers_license'

export const kycApi = {
  status: () => request('/kyc/status', { schema: kycStatusSchema }),
  saveProfile: (body: { countryCode: string; phoneNumber: string }) => request('/kyc/profile', { method: 'PUT', body }),
  verifyNigeria: (body: { method: 'bvn' | 'nin'; idNumber: string }) => request('/kyc/identity/nigeria', { method: 'POST', body }),
  verifyInternational: ({ documentType, front, back }: { documentType: DocumentType; front: File; back?: File }) => {
    const form = new FormData()
    form.append('documentType', documentType)
    form.append('front', front, front.name)
    if (back) form.append('back', back, back.name)
    return request('/kyc/identity/international', { method: 'POST', form, timeoutMs: 60_000 })
  },
  liveness: (selfie: Blob) => {
    const form = new FormData()
    form.append('selfie', selfie, 'selfie.jpg')
    return request('/kyc/liveness', { method: 'POST', form, timeoutMs: 60_000 })
  },
}

export const KYC_KEY = ['kyc', 'status'] as const

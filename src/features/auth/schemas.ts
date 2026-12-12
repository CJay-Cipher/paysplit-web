import { z } from 'zod'

/** The "onboarding" block the API attaches to auth responses. It drives every setup prompt in the UI. */
export const onboardingSchema = z
  .object({
    emailVerified: z.boolean(),
    passwordSet: z.boolean(),
    profileCompleted: z.boolean(),
    kycStatus: z.string(),
    kyc: z.object({ identityStatus: z.string(), livenessStatus: z.string() }).passthrough(),
    setupChecklist: z
      .object({
        salaryDateSet: z.boolean(),
        hasWallet: z.boolean(),
        hasBeneficiary: z.boolean(),
        hasSplitRule: z.boolean(),
        completed: z.boolean(),
      })
      .passthrough(),
    progress: z
      .object({
        signupCompleted: z.boolean(),
        kycCompleted: z.boolean(),
        setupCompleted: z.boolean(),
        percent: z.number(),
      })
      .passthrough(),
    nextStep: z.string().nullish(),
  })
  .passthrough()
export type Onboarding = z.infer<typeof onboardingSchema>

export const userSchema = z
  .object({
    id: z.string(),
    email: z.string(),
    firstName: z.string(),
    lastName: z.string(),
    phoneNumber: z.string().nullish(),
    countryCode: z.string().nullish(),
    profileImageUrl: z.string().nullish(),
    kycStatus: z.string().optional(),
  })
  .passthrough()
export type User = z.infer<typeof userSchema>

export const meSchema = z.object({ user: userSchema, onboarding: onboardingSchema }).passthrough()
export type Me = z.infer<typeof meSchema>

/**
 * Login / set-password responses return a bearer token next to the user + onboarding.
 * The OpenAPI file doesn't name the token field, so we accept the common spellings.
 */
export const sessionResponseSchema = z
  .object({
    token: z.string().optional(),
    accessToken: z.string().optional(),
    access_token: z.string().optional(),
    user: userSchema,
    onboarding: onboardingSchema,
  })
  .passthrough()
  .refine((v) => Boolean(v.token ?? v.accessToken ?? v.access_token), { message: 'No token in response' })
export type SessionResponse = z.infer<typeof sessionResponseSchema>

export function tokenOf(response: SessionResponse): string {
  return (response.token ?? response.accessToken ?? response.access_token) as string
}

export const verifyEmailResponseSchema = z.object({ setupToken: z.string() }).passthrough()
export const resendResponseSchema = z.object({ resendAvailableInSeconds: z.number().optional() }).passthrough()

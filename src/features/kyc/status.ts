export type KycState = 'not_started' | 'in_progress' | 'pending_review' | 'action_required' | 'approved' | 'rejected' | 'reverify'
export type KycTone = 'success' | 'danger' | 'warning' | 'neutral' | 'info'

export interface KycStatusInfo {
  state: KycState
  /** Words shown in the badge */
  label: string
  tone: KycTone
  /** What the person should do next, in one sentence */
  next: string
}

const INFO: Record<KycState, Omit<KycStatusInfo, 'state'>> = {
  not_started: { label: 'Not started', tone: 'neutral', next: 'Start your verification to unlock payments and automatic splits.' },
  in_progress: { label: 'In progress', tone: 'info', next: 'Pick up where you left off. Steps you have finished stay finished.' },
  pending_review: { label: 'Pending review', tone: 'warning', next: 'We are checking your details. You do not need to do anything. We will tell you the result.' },
  action_required: { label: 'Action required', tone: 'warning', next: 'We need something more from you. Follow the message below to finish.' },
  approved: { label: 'Approved', tone: 'success', next: 'You are verified. Payments and automatic splits are available.' },
  rejected: { label: 'Rejected', tone: 'danger', next: 'We could not verify your identity. Check your details and try again, or contact support.' },
  reverify: { label: 'Re-verification required', tone: 'warning', next: 'Please verify your identity again to keep payments switched on.' },
}

/** Maps whatever status word the API or provider sends onto the seven states the product shows. */
export function kycState(status: string | null | undefined): KycState {
  const key = (status ?? '').toLowerCase().trim().replace(/[\s-]+/g, '_')
  if (!key) return 'not_started'
  if (key === 'approved' || key === 'verified' || key === 'success' || key === 'passed') return 'approved'
  if (key.startsWith('reverif') || key === 'expired') return 'reverify'
  if (key === 'rejected' || key === 'failed' || key === 'declined' || key === 'denied') return 'rejected'
  if (key === 'action_required' || key === 'needs_action' || key === 'more_info_required' || key === 'retry') return 'action_required'
  if (key === 'pending' || key === 'pending_review' || key === 'in_review' || key === 'under_review' || key === 'processing' || key === 'submitted') return 'pending_review'
  if (key === 'in_progress' || key === 'started' || key === 'partial' || key === 'incomplete') return 'in_progress'
  return 'not_started'
}

export function kycStatusInfo(status: string | null | undefined): KycStatusInfo {
  const state = kycState(status)
  return { state, ...INFO[state] }
}

export const isKycApproved = (status: string | null | undefined): boolean => kycState(status) === 'approved'

const FAILURES: [RegExp, string][] = [
  [/FACE|SELFIE|LIVE/, 'We could not match your face. Use good light, look straight at the camera and try again.'],
  [/NAME/, 'The name on that ID does not match the name on your account.'],
  [/NOT_FOUND/, 'We could not find a record for that ID number. Check it and try again.'],
  [/DOC/, 'We could not read that document. Use a clear photo of the whole page.'],
]

/** The API can send a code such as IDENTITY_NOT_FOUND where a sentence belongs. Sentences are kept as they are. */
export function failureText(reason: string): string {
  if (!/^[A-Z0-9_]+$/.test(reason)) return reason
  return FAILURES.find(([code]) => code.test(reason))?.[1] ?? 'We could not verify your details. Check them and try again.'
}

export const isLater = (iso: string | null | undefined, now = Date.now()): boolean => Boolean(iso) && Date.parse(iso!) > now

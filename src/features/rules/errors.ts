import { ApiError, errorMessage } from '@/lib/api'

/** Friendly text for the error codes the split-rules endpoints can return. */
export function ruleErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'DESTINATION_HAS_RULE':
        return 'That destination already has a rule. Edit the existing rule instead.'
      case 'ALLOCATION_EXCEEDS_SALARY':
        return 'This rule would allocate more than your monthly salary. Lower the value or pause another rule.'
      case 'DESTINATION_NOT_FOUND':
        return 'That wallet or beneficiary no longer exists. Pick another destination.'
      case 'INVALID_RULE_VALUE':
        return 'That value is not valid for this method. Check the amount or percentage.'
    }
  }
  return errorMessage(error)
}

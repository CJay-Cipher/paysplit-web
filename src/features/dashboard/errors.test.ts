import { ApiError } from '@/lib/api'
import { fundStatusLabel, runSplitError, simulateError } from './errors'

const http = (status: number, code: string, message = 'x') => new ApiError({ kind: 'http', status, code, message })

describe('dashboard error messages', () => {
  it('explains each run-split business error and where to fix it', () => {
    expect(runSplitError(http(409, 'SALARY_ACCOUNT_NOT_ACTIVE')).action).toBe('account')
    expect(runSplitError(http(422, 'NO_ACTIVE_RULES')).action).toBe('rules')
    expect(runSplitError(http(422, 'NOTHING_TO_SPLIT')).action).toBeUndefined()
    expect(runSplitError(http(500, 'OTHER', 'Boom')).message).toBe('Boom')
  })

  it('explains the demo credit errors', () => {
    expect(simulateError(http(403, 'SIMULATION_DISABLED'))).toMatch(/switched off/)
    expect(simulateError(http(403, 'KYC_REQUIRED'))).toMatch(/verification/)
  })

  it('maps fund status to a label and tone', () => {
    expect(fundStatusLabel('funded')).toEqual({ label: 'Funded', tone: 'success' })
    expect(fundStatusLabel('unavailable').tone).toBe('neutral')
  })
})

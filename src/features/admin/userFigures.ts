import type { Overview } from './types'

export type Verification = 'all' | 'verified' | 'unverified'

export const userListPath = (verification: Verification) => (verification === 'all' ? '/admin/users' : `/admin/users?verification=${verification}`)

const count = (value: number | null) => (value === null ? '-' : value.toLocaleString('en-NG'))

/** The three user figures the overview and Manage Users both lead with. */
export function userFigures(o: Overview) {
  return {
    total: { label: 'Total Users', value: count(o.totalUsers), hint: 'Registered' },
    verified: { label: 'Verified Users', value: count(o.verifiedUsers), rate: o.verificationRate },
    pending: { label: 'Pending Verification', shortLabel: 'Unverified', value: count(o.unverifiedUsers), hint: 'Not verified yet' },
  }
}

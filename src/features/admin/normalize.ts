import { isRaw, obj, str, type Raw } from '@/lib/loose'
import type { AdminProfile } from './types'

/**
 * The only place that knows what the admin API's objects look like. The OpenAPI file does not document
 * them, so every field is read tolerantly. If something shows up empty, adjust the key list here.
 */

export function toAdminProfile(payload: unknown): AdminProfile {
  const raw: Raw = isRaw(payload) ? (obj(payload, 'data') ?? payload) : {}
  const user = obj(raw, 'user', 'admin', 'profile') ?? raw
  const security = obj(raw, 'security') ?? {}
  return {
    firstName: str(user, 'firstName') ?? '',
    lastName: str(user, 'lastName') ?? '',
    email: str(user, 'email') ?? '',
    phoneNumber: str(user, 'phoneNumber', 'phone'),
    profileImageUrl: str(user, 'profileImageUrl', 'avatarUrl'),
    role: str(raw, 'roleLabel', 'role') ?? str(user, 'roleLabel', 'role'),
    accountId: str(raw, 'accountId') ?? str(user, 'accountId'),
    createdAt: str(raw, 'createdAt', 'memberSince') ?? str(user, 'createdAt'),
    passwordLastUpdated: str(security, 'passwordLastUpdated') ?? str(raw, 'passwordLastUpdated'),
  }
}

/** "super_admin" -> "Super Admin" */
export function roleLabel(role: string | null): string {
  if (!role) return 'Admin'
  return role
    .toLowerCase()
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ')
}

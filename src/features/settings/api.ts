import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { request } from '@/lib/api'
import { ME_KEY } from '@/features/auth/auth-context'
import { toNotificationSettings, toProfile } from './normalize'
import type { NotificationSettings, Preferences, Profile } from './types'

const unknownSchema = z.unknown()

export const PROFILE_KEY = ['profile'] as const
const PREFS_KEY = ['profile', 'notification-preferences'] as const

export const useProfile = () =>
  useQuery({
    queryKey: PROFILE_KEY,
    queryFn: async (): Promise<Profile> => toProfile(await request('/users/me/profile', { schema: unknownSchema })),
  })

/** After any profile change the header (name, photo) must follow. */
function useRefreshProfile() {
  const qc = useQueryClient()
  return () => Promise.all([qc.invalidateQueries({ queryKey: PROFILE_KEY }), qc.invalidateQueries({ queryKey: ME_KEY })])
}

export interface ProfileInput {
  firstName?: string
  lastName?: string
  phoneNumber?: string
}

export const useUpdateProfile = () => {
  const refresh = useRefreshProfile()
  return useMutation({
    mutationFn: (body: ProfileInput) => request('/users/me', { method: 'PATCH', body, schema: unknownSchema }),
    onSuccess: async () => {
      await refresh()
    },
  })
}

export const useUploadPhoto = () => {
  const refresh = useRefreshProfile()
  return useMutation({
    mutationFn: (file: File) => {
      const form = new FormData()
      form.append('image', file, file.name)
      return request('/users/me/profile-image', { method: 'PUT', form, timeoutMs: 60_000, schema: unknownSchema })
    },
    onSuccess: async () => {
      await refresh()
    },
  })
}

export const useRemovePhoto = () => {
  const refresh = useRefreshProfile()
  return useMutation({
    mutationFn: () => request('/users/me/profile-image', { method: 'DELETE' }),
    onSuccess: async () => {
      await refresh()
    },
  })
}

export const useNotificationSettings = () =>
  useQuery({
    queryKey: PREFS_KEY,
    queryFn: async (): Promise<NotificationSettings> => toNotificationSettings(await request('/users/me/notification-preferences', { schema: unknownSchema })),
  })

export const useSaveNotificationSettings = () => {
  const qc = useQueryClient()
  return useMutation({
    // The API takes the three channels at the top level of the body.
    mutationFn: (prefs: Preferences) => request('/users/me/notification-preferences', { method: 'PUT', body: prefs, schema: unknownSchema }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: PREFS_KEY })
    },
  })
}

export interface ChangePasswordInput {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

export const useChangePassword = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: ChangePasswordInput) => request('/auth/password/change', { method: 'POST', body, keepSessionOn401: true, schema: unknownSchema }),
    // So "Last updated" follows; not awaited, so the form closes straight away.
    onSuccess: () => void qc.invalidateQueries({ queryKey: PROFILE_KEY }),
  })
}

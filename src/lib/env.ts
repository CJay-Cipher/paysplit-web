const raw = import.meta.env.VITE_API_BASE_URL as string | undefined

export const API_BASE_URL = (raw ?? 'https://paysplit-be-dev-14573850302.europe-west1.run.app').replace(/\/$/, '')
export const API_PREFIX = '/api/v1'
export const ENABLE_DEMO = import.meta.env.VITE_ENABLE_DEMO === 'true'

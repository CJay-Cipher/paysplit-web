export const USER_TABS = ['transactions', 'split', 'wallets', 'beneficiaries', 'profile'] as const
export type UserTab = (typeof USER_TABS)[number]

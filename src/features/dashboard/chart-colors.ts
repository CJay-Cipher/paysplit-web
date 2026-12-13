/**
 * Chart colours. Wallets and beneficiaries keep the same hue everywhere on the dashboard
 * (cash-flow bars, donut, legends). Both pass the dataviz palette check (colour-blind
 * separation and 3:1 against white); the "unallocated" grey is never the only carrier of meaning
 * because every segment is also listed with its amount.
 */
export const WALLET_COLOR = '#2986C4'
export const BENEFICIARY_COLOR = '#1A1D23'
export const REMAINING_COLOR = '#C2C2C2'

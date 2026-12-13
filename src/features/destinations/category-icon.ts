import { Briefcase, Bus, GraduationCap, HeartPulse, House, PiggyBank, Plane, Receipt, Users, Utensils, Wallet, type LucideIcon } from 'lucide-react'

const ICONS: [RegExp, LucideIcon][] = [
  [/travel|vacation|trip|holiday/, Plane],
  [/emergency|health|medical/, HeartPulse],
  [/invest/, Briefcase],
  [/sav/, PiggyBank],
  [/rent|hous|home/, House],
  [/food|drink|grocer/, Utensils],
  [/educat|school/, GraduationCap],
  [/transport|fuel/, Bus],
  [/bill|utilit/, Receipt],
  [/family/, Users],
]

/** A picture for a wallet's category; a plain wallet when the name matches nothing. */
export const categoryIcon = (name: string | null): LucideIcon => ICONS.find(([pattern]) => pattern.test((name ?? '').toLowerCase()))?.[1] ?? Wallet

import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

/** The large rounded panel used for page sections (Figma: radius 32, 16px padding, 1px line). */
export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('rounded-[1.5rem] border border-line bg-surface p-3 shadow-card sm:rounded-card sm:p-4', className)}
      {...rest}
    />
  )
}

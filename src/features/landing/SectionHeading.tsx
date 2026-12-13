import { enterOnce } from './play'

interface SectionHeadingProps {
  id: string
  eyebrow: string
  title: string
  lead: string
  align?: 'center' | 'left'
}

export function SectionHeading({ id, eyebrow, title, lead, align = 'center' }: SectionHeadingProps) {
  const centred = align === 'center'
  return (
    <div ref={enterOnce} className={centred ? 'mx-auto flex max-w-[40rem] flex-col items-center text-center' : 'flex max-w-[30rem] flex-col items-start'}>
      <p className="inline-flex items-center gap-2 rounded-full border border-primary-150 bg-primary-50 px-3 py-1 text-xs font-semibold text-action-ink">
        <span aria-hidden className="size-1.5 rounded-full bg-primary-500" />
        {eyebrow}
      </p>
      <h2 id={id} className="mt-4 text-balance font-display text-3xl font-bold leading-tight tracking-tight text-ink sm:text-[2.75rem]">
        {title}
      </h2>
      <p className="mt-3 text-balance text-base leading-7 text-muted">{lead}</p>
    </div>
  )
}

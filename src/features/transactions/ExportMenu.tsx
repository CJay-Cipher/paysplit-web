import { useState } from 'react'
import * as Popover from '@radix-ui/react-popover'
import { ChevronDown, Download, FileSpreadsheet, FileText } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'

interface Props {
  onCsv: () => void
  onPdf: () => void
  busy?: boolean
  disabled?: boolean
}

/** One export button, as the design has it, that asks which kind of statement. */
export function ExportMenu({ onCsv, onPdf, busy, disabled }: Props) {
  const [open, setOpen] = useState(false)
  const choices = [
    { label: 'CSV file', hint: 'For Excel or Google Sheets', icon: FileSpreadsheet, run: onCsv },
    { label: 'PDF statement', hint: 'View it, then print or save', icon: FileText, run: onPdf },
  ]
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <Button loading={busy} disabled={disabled} className="shrink-0 whitespace-nowrap">
          {!busy && <Download className="size-4" aria-hidden />}
          <span>
            Export<span className="hidden sm:inline"> Statement</span>
          </span>
          <ChevronDown className={cn('size-4 transition-transform duration-150 max-[359px]:hidden', open && 'rotate-180')} aria-hidden />
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="end" sideOffset={6} collisionPadding={12} aria-label="Export statement as" className="tab-enter z-30 w-64 rounded-2xl border border-line bg-surface p-1.5 shadow-lift">
          {choices.map(({ label, hint, icon: Icon, run }) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                setOpen(false)
                run()
              }}
              className="flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-solid"
            >
              <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-50 text-action-ink">
                <Icon className="size-[18px]" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-ink">{label}</span>
                <span className="block text-xs text-muted">{hint}</span>
              </span>
            </button>
          ))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

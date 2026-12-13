import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react'
import { cn } from '@/lib/cn'

interface OtpInputProps {
  value: string
  onChange: (value: string) => void
  length?: number
  disabled?: boolean
  invalid?: boolean
  label?: string
}

/** Six single-digit boxes (as in the Figma) that behave like one field: paste, backspace and arrow keys all work. */
export function OtpInput({ value, onChange, length = 6, disabled, invalid, label = 'Verification code' }: OtpInputProps) {
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const digits = Array.from({ length }, (_, i) => value[i] ?? '')

  const focus = (index: number) => refs.current[Math.max(0, Math.min(length - 1, index))]?.focus()

  const setDigit = (index: number, digit: string) => {
    const next = digits.slice()
    next[index] = digit
    onChange(next.join('').slice(0, length))
  }

  const onKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && !digits[index]) {
      event.preventDefault()
      setDigit(Math.max(0, index - 1), '')
      focus(index - 1)
    } else if (event.key === 'ArrowLeft') focus(index - 1)
    else if (event.key === 'ArrowRight') focus(index + 1)
  }

  const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, length)
    if (!pasted) return
    event.preventDefault()
    onChange(pasted)
    focus(pasted.length >= length ? length - 1 : pasted.length)
  }

  return (
    <div role="group" aria-label={label} className="flex justify-center gap-2 sm:gap-3">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            refs.current[index] = el
          }}
          value={digit}
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={1}
          disabled={disabled}
          aria-label={`${label}, digit ${index + 1} of ${length}`}
          aria-invalid={invalid || undefined}
          onChange={(e) => {
            const char = e.target.value.replace(/\D/g, '').slice(-1)
            setDigit(index, char)
            if (char) focus(index + 1)
          }}
          onKeyDown={(e) => onKeyDown(index, e)}
          onPaste={onPaste}
          onFocus={(e) => e.target.select()}
          className={cn(
            'h-11 w-full min-w-0 max-w-11 sm:h-[52px] sm:max-w-[52px] rounded-control border border-line bg-surface text-center text-xl font-medium text-ink outline-none transition-colors',
            'focus:border-primary-600 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-primary-700',
            digit && 'border-gray-300',
            invalid && 'border-danger-ink',
          )}
        />
      ))}
    </div>
  )
}

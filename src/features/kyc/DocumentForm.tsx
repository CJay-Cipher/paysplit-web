import { useEffect, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useMutation } from '@tanstack/react-query'
import { ArrowRight, ImageUp, Loader2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { FormError } from '@/components/ui/Feedback'
import { Segmented } from '@/components/ui/Tabs'
import { ApiError, errorMessage } from '@/lib/api'
import { cn } from '@/lib/cn'
import { kycApi, type DocumentType } from './api'
import { fitImage } from './image'

interface Photo {
  file: File
  preview: string
}

const makePhoto = (file: File): Photo => ({ file, preview: URL.createObjectURL?.(file) ?? '' })
const release = (photo: Photo | null) => photo?.preview && URL.revokeObjectURL?.(photo.preview)

/** One side of the document: an empty tile to tap, or the chosen photo with replace and remove. */
function PhotoSlot({ label, hint, photo, onPick, error }: { label: string; hint: string; photo: Photo | null; onPick: (photo: Photo | null) => void; error?: string }) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const tile = useRef<HTMLButtonElement>(null)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const message = problem ?? error

  const choose = async (file?: File) => {
    if (!file) return
    setBusy(true)
    setProblem(null)
    try {
      onPick(makePhoto(await fitImage(file)))
    } catch (e) {
      setProblem(e instanceof Error ? e.message : 'We could not read that image.')
    } finally {
      setBusy(false)
      // Picking the same file again must still count as a change.
      if (input.current) input.current.value = ''
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <p id={`${id}-label`} className="text-sm font-medium text-ink-soft">
        {label}
      </p>
      {photo ? (
        <div className="overflow-hidden rounded-2xl border border-line">
          <img src={photo.preview || undefined} alt={`${label}, chosen photo`} className="h-32 w-full bg-gray-50 object-contain" />
          <div className="flex items-center gap-1 border-t border-line py-1 pl-3 pr-1">
            <span className="min-w-0 flex-1 truncate text-xs text-muted">{photo.file.name}</span>
            <Button size="sm" variant="ghost" onClick={() => input.current?.click()} aria-label={`Replace ${label.toLowerCase()}`}>
              Replace
            </Button>
            <button type="button" onClick={() => {
                flushSync(() => onPick(null))
                // The button that had focus is gone, so hand focus to the empty tile.
                tile.current?.focus()
              }} aria-label={`Remove ${label.toLowerCase()}`} className="grid size-9 place-items-center rounded-full text-danger-ink hover:bg-danger-tint">
              <Trash2 className="size-4" aria-hidden />
            </button>
          </div>
        </div>
      ) : (
        <button
          ref={tile}
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          aria-describedby={`${id}-hint`}
          aria-label={`Add ${label.toLowerCase()}`}
          className={cn(
            'flex min-h-32 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-3 py-4 text-center transition-colors hover:border-primary-600 hover:bg-primary-50/60',
            message ? 'border-danger-ink' : 'border-gray-200',
          )}
        >
          <span aria-hidden className="grid size-10 place-items-center rounded-full bg-primary-50 text-action-ink">
            {busy ? <Loader2 className="size-5 animate-spin" /> : <ImageUp className="size-5" />}
          </span>
          <span className="text-sm font-medium text-action-ink">{busy ? 'Preparing photo…' : 'Add photo'}</span>
          <span id={`${id}-hint`} className="text-xs text-muted">
            {hint}
          </span>
        </button>
      )}
      <input ref={input} type="file" accept="image/png,image/jpeg" className="hidden" data-testid={`file-${label}`} onChange={(e) => void choose(e.target.files?.[0])} />
      {message && (
        <p role="alert" className="text-[13px] text-danger-ink">
          {message}
        </p>
      )}
    </div>
  )
}

/** Identity check for people outside Nigeria: photos of a passport or driver's licence. */
export function DocumentForm({ onDone }: { onDone: () => Promise<void> }) {
  const [type, setType] = useState<DocumentType>('passport')
  const [front, setFront] = useState<Photo | null>(null)
  const [back, setBack] = useState<Photo | null>(null)
  const [missing, setMissing] = useState(false)
  const hasBack = type === 'drivers_license'
  const mutation = useMutation({
    mutationFn: () => kycApi.verifyInternational({ documentType: type, front: front!.file, back: hasBack ? back?.file : undefined }),
    onSuccess: onDone,
  })

  // Free the previews when the form goes away.
  const photos = useRef<(Photo | null)[]>([])
  useEffect(() => {
    photos.current = [front, back]
  }, [front, back])
  useEffect(() => () => photos.current.forEach(release), [])

  const err = mutation.error
  const message =
    err instanceof ApiError && err.status === 422
      ? `We couldn't accept that document. ${err.message}`
      : err instanceof ApiError && err.status === 429
        ? 'Too many attempts. Please wait a bit before trying again.'
        : err instanceof ApiError && err.status === 503
          ? 'Our identity provider is unavailable right now. Please try again shortly.'
          : mutation.isError
            ? errorMessage(err)
            : null

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        setMissing(!front)
        if (front) mutation.mutate()
      }}
    >
      <div className="flex flex-col gap-1.5">
        <p className="text-sm font-medium text-ink-soft">Document type</p>
        <Segmented
          label="Document type"
          className="w-full [&>[role=tab]]:flex-1"
          value={type}
          onValueChange={(v) => {
            setType(v)
            // A passport photo must not be sent as the front of a licence.
            release(front)
            release(back)
            setFront(null)
            setBack(null)
            setMissing(false)
            mutation.reset()
          }}
          items={[
            { value: 'passport', label: 'Passport' },
            { value: 'drivers_license', label: "Driver's licence" },
          ]}
        />
      </div>
      <FormError message={message} />
      <div className={cn('grid gap-3', hasBack && 'sm:grid-cols-2')}>
        <PhotoSlot
          label={hasBack ? 'Front of licence' : 'Passport photo page'}
          hint="PNG or JPG"
          photo={front}
          onPick={(photo) => {
            release(front)
            setFront(photo)
            setMissing(false)
          }}
          error={missing && !front ? 'Add this photo to continue' : undefined}
        />
        {hasBack && (
          <PhotoSlot
            label="Back of licence"
            hint="Add it if it has details"
            photo={back}
            onPick={(photo) => {
              release(back)
              setBack(photo)
            }}
          />
        )}
      </div>
      <p className="text-[13px] leading-5 text-muted">All four corners in view, no glare, and every word readable. The name must match your account.</p>
      <Button type="submit" size="lg" fullWidth loading={mutation.isPending} className="mt-1">
        {mutation.isPending ? 'Uploading…' : 'Submit document'} <ArrowRight className="size-4" aria-hidden />
      </Button>
    </form>
  )
}

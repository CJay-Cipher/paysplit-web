import { useEffect, useRef, useState } from 'react'
import { Camera, ImageUp } from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface LivenessProps {
  busy: boolean
  onCapture: (blob: Blob) => void
}

const MAX_BYTES = 2 * 1024 * 1024

const cameraSupported = () => typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getUserMedia === 'function'

/** Oval camera preview with "Take shot". Falls back to a file picker when there is no camera or permission is denied. */
export function Liveness({ busy, onCapture }: LivenessProps) {
  const video = useRef<HTMLVideoElement>(null)
  const picker = useRef<HTMLInputElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const [ready, setReady] = useState(false)
  const [problem, setProblem] = useState<string | null>(() =>
    cameraSupported()
      ? null
      : "This browser can't open the camera. Upload a clear selfie instead.",
  )

  useEffect(() => {
    if (!cameraSupported()) return
    let cancelled = false
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'user', width: 720, height: 720 }, audio: false })
      .then(async (s) => {
        if (cancelled) return s.getTracks().forEach((t) => t.stop())
        stream.current = s
        if (video.current) {
          video.current.srcObject = s
          await video.current.play().catch(() => undefined)
        }
        setReady(true)
      })
      .catch(() => setProblem('Camera access was blocked. Allow it in your browser settings, or upload a clear selfie instead.'))
    return () => {
      cancelled = true
      stream.current?.getTracks().forEach((t) => t.stop())
      stream.current = null
    }
  }, [])

  const shoot = () => {
    const v = video.current
    if (!v || !v.videoWidth) return
    const size = Math.min(v.videoWidth, v.videoHeight, 720)
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.translate(size, 0)
    ctx.scale(-1, 1) // preview is mirrored; save the unmirrored frame
    ctx.drawImage(v, (v.videoWidth - size) / 2, (v.videoHeight - size) / 2, size, size, 0, 0, size, size)
    canvas.toBlob(
      (blob) => {
        if (blob && blob.size <= MAX_BYTES) onCapture(blob)
        else setProblem('That photo is larger than 2 MB. Please try again.')
      },
      'image/jpeg',
      0.85,
    )
  }

  // With no camera there is nothing to shoot, so uploading becomes the main action.
  const noCamera = Boolean(problem) && !ready

  const onFile = (file?: File) => {
    if (!file) return
    if (!/^image\/(png|jpe?g)$/.test(file.type)) return setProblem('Use a PNG or JPG image.')
    if (file.size > MAX_BYTES) return setProblem('The image must be 2 MB or smaller.')
    onCapture(file)
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="grid w-full place-items-center rounded-[1.25rem] bg-gray-50 px-4 py-4 sm:py-6">
        <div className="relative aspect-square w-full max-w-[180px] overflow-hidden rounded-full bg-gray-100 ring-4 ring-primary-100 sm:max-w-[260px]">
          <video ref={video} playsInline muted aria-label="Camera preview" className="size-full -scale-x-100 object-cover" />
          {!ready && (
            <div className="absolute inset-0 grid place-items-center text-sm text-muted">
              <Camera className="size-8" aria-hidden />
              {!problem && <span className="sr-only">Starting camera</span>}
            </div>
          )}
        </div>
      </div>
      <p className="text-center text-sm text-muted">Position your face inside the oval, in good light, with no hat or glasses.</p>
      {problem && (
        <p role="alert" className="max-w-[44ch] text-center text-sm text-danger-ink">
          {problem}
        </p>
      )}
      <div className="flex w-full flex-col gap-2.5">
        {!noCamera && (
          <Button size="lg" onClick={shoot} disabled={!ready} loading={busy} fullWidth>
            <Camera className="size-4" aria-hidden /> Take shot
          </Button>
        )}
        <Button size="lg" variant={noCamera ? 'primary' : 'outline'} fullWidth disabled={busy} loading={noCamera && busy} onClick={() => picker.current?.click()}>
          <ImageUp className="size-4" aria-hidden />
          {noCamera ? 'Upload a selfie' : 'Upload a selfie instead'}
        </Button>
        <input ref={picker} type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
      </div>
    </div>
  )
}

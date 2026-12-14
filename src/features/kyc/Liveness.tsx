import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Camera, CameraOff, ImageUp, ScanFace } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { Callout } from './Callout'
import { fitImage, MAX_IMAGE_BYTES } from './image'

interface LivenessProps {
  busy: boolean
  onCapture: (blob: Blob) => void
}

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
      : "This browser can't open the camera.",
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
      .catch(() => setProblem('Camera is blocked. Allow it in your browser, or upload a selfie.'))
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
        if (blob && blob.size <= MAX_IMAGE_BYTES) onCapture(blob)
        else setProblem('That photo is larger than 2 MB. Please try again.')
      },
      'image/jpeg',
      0.85,
    )
  }

  // With no camera there is nothing to shoot, so uploading becomes the main action.
  const noCamera = Boolean(problem) && !ready

  const onFile = async (file?: File) => {
    if (!file) return
    try {
      onCapture(await fitImage(file))
    } catch (e) {
      setProblem(e instanceof Error ? e.message : 'We could not read that image.')
    }
  }

  return (
    <div className="flex flex-col items-center gap-4">
      {/* a soft "camera stage" that frames the oval; it shrinks when there is no camera to show */}
      <div className="grid w-full place-items-center rounded-[1.5rem] border border-primary-100 bg-[radial-gradient(70%_80%_at_50%_40%,#ffffff_0%,#ebf6fe_80%)] px-4 py-4">
        <div className={cn('relative aspect-square w-full rounded-full bg-surface p-1.5 shadow-card ring-2 ring-primary-400', noCamera ? 'max-w-[112px]' : 'max-w-[180px] sm:max-w-[210px]')}>
          <div className="size-full overflow-hidden rounded-full bg-primary-50">
            <video ref={video} playsInline muted aria-label="Camera preview" className="size-full -scale-x-100 object-cover" />
          </div>
          {!ready && (
            <div className="absolute inset-0 grid place-items-center text-action">
              <ScanFace className={noCamera ? 'size-10' : 'size-14'} strokeWidth={1.25} aria-hidden />
              {!problem && <span className="sr-only">Starting camera</span>}
            </div>
          )}
        </div>
      </div>
      <p className="text-center text-[13px] leading-5 text-muted">Face inside the oval, good light, no hat or glasses.</p>
      {problem && (
        <Callout icon={noCamera ? CameraOff : AlertTriangle} tone="warning" role="alert">
          {problem}
        </Callout>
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
        <input ref={picker} type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => void onFile(e.target.files?.[0])} />
      </div>
    </div>
  )
}

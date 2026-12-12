import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'

export default function NotFound() {
  return (
    <main id="main" className="grid min-h-dvh place-items-center px-6 text-center">
      <div className="flex flex-col items-center gap-3">
        <p className="text-sm font-medium text-action-ink">404</p>
        <h1 className="text-3xl font-semibold">Page not found</h1>
        <p className="max-w-[36ch] text-muted">The page you are looking for doesn&apos;t exist or has moved.</p>
        <Link to="/dashboard">
          <Button>Back to dashboard</Button>
        </Link>
      </div>
    </main>
  )
}

import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/ui/Feedback'

export default function AdminNotFound() {
  return (
    <EmptyState
      title="Page not found"
      description="The admin page you are looking for doesn't exist or has moved."
      action={
        <Link to="/admin/overview" className="text-sm font-medium text-action-ink hover:underline">
          Back to overview
        </Link>
      }
    />
  )
}

import { render, screen } from '@testing-library/react'
import { TableSkeleton } from './TableSkeleton'

it("puts the table's own headings over placeholder rows while it loads", () => {
  const { container } = render(
    <TableSkeleton
      label="Loading users"
      head={
        <thead>
          <tr>
            <th>Employee</th>
          </tr>
        </thead>
      }
      cells={[{ shape: 'person', className: 'px-4' }]}
      from="md"
      rows={3}
      rowClass="py-3"
      stacked={{ lines: 2 }}
    />,
  )
  expect(screen.getByRole('status')).toHaveTextContent('Loading users')
  expect(screen.getByText('Employee')).toBeInTheDocument()
  // One row each for the table and the stacked phone list.
  expect(container.querySelectorAll('tbody tr')).toHaveLength(3)
  expect(container.querySelectorAll('li')).toHaveLength(3)
})

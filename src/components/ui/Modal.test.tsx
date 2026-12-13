import { useState } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Modal } from './Modal'

/** One dialog that hands over to a second one, like the account panel and the sign-out question. */
function Chain() {
  const [first, setFirst] = useState(false)
  const [second, setSecond] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setFirst(true)}>
        Open
      </button>
      <Modal open={first} onOpenChange={setFirst} title="First">
        <button
          type="button"
          onClick={() => {
            setFirst(false)
            setSecond(true)
          }}
        >
          Next
        </button>
      </Modal>
      <Modal open={second} onOpenChange={setSecond} title="Second" />
    </>
  )
}

describe('Modal', () => {
  it('returns focus to the page button after one dialog replaces another', async () => {
    const user = userEvent.setup()
    render(<Chain />)

    await user.click(screen.getByRole('button', { name: 'Open' }))
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await screen.findByRole('dialog', { name: 'Second' })
    await user.keyboard('{Escape}')

    await waitFor(() => expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus())
  })
})

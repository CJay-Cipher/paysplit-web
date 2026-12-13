import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ExportMenu } from './ExportMenu'

describe('ExportMenu', () => {
  it('offers CSV and PDF, and closes after a choice', async () => {
    const user = userEvent.setup()
    const onCsv = vi.fn()
    const onPdf = vi.fn()
    render(<ExportMenu onCsv={onCsv} onPdf={onPdf} />)

    await user.click(screen.getByRole('button', { name: /^Export/ }))
    await user.click(screen.getByRole('button', { name: /^CSV file/ }))
    expect(onCsv).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^Export/ }))
    await user.click(screen.getByRole('button', { name: /^PDF statement/ }))
    expect(onPdf).toHaveBeenCalledTimes(1)
  })
})

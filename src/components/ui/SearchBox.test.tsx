import { useState } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { SearchBox } from './SearchBox'

/** A list the way the pages use it: a new search handler on every render, and it goes back to page 1. */
function List() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  return (
    <>
      <SearchBox
        label="Search"
        onSearch={(v) => {
          setSearch(v)
          setPage(1)
        }}
      />
      <button type="button" onClick={() => setPage(2)}>
        Next page
      </button>
      <p>
        page {page}, searching "{search}"
      </p>
    </>
  )
}

describe('SearchBox', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())
  const wait = () => act(() => vi.advanceTimersByTime(500))

  it('leaves the page alone when nothing was typed', () => {
    render(<List />)
    wait()
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
    wait()
    expect(screen.getByText('page 2, searching ""')).toBeInTheDocument()
  })

  it('searches after a pause, and again when cleared', () => {
    render(<List />)
    fireEvent.change(screen.getByLabelText('Search'), { target: { value: ' rent ' } })
    wait()
    expect(screen.getByText('page 1, searching "rent"')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
    wait()
    expect(screen.getByText('page 2, searching "rent"')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }))
    wait()
    expect(screen.getByText('page 1, searching ""')).toBeInTheDocument()
  })
  it('follows a search changed from outside, without asking for it again', () => {
    const onSearch = vi.fn()
    const { rerender } = render(<SearchBox label="Search" defaultValue="rent" onSearch={onSearch} />)
    rerender(<SearchBox label="Search" defaultValue="" onSearch={onSearch} />)
    wait()
    expect(screen.getByLabelText('Search')).toHaveValue('')
    expect(onSearch).not.toHaveBeenCalled()
  })
})

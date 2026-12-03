import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import Page from './index.tsx'

function cell(line: number, column: number) {
  const terminal = screen.getByRole('group', { name: 'Terminal' })
  return terminal.querySelector(`[data-line="${line}"][data-column="${column}"]`) as HTMLElement
}

describe('mouse page', () => {
  it('scrolls the drawing surface without a drag on the terminal', async () => {
    const user = userEvent.setup()
    render(<Page />, { wrapper: MemoryRouter })
    const terminal = screen.getByRole('group', { name: 'Terminal' })
    const scrollBy = vi.fn()
    Object.defineProperties(terminal, { clientWidth: { value: 320 }, scrollBy: { value: scrollBy } })
    await user.click(screen.getByRole('button', { name: 'Scroll right' }))
    await user.click(screen.getByRole('button', { name: 'Scroll left' }))
    expect(scrollBy.mock.calls).toEqual([[160, 0], [-160, 0]])
  })

  it('draws with the mouse in the color picked on the keyboard', () => {
    render(<Page />, { wrapper: MemoryRouter })
    const terminal = screen.getByRole('group', { name: 'Terminal' })
    fireEvent.keyDown(terminal, { key: '4' })
    expect(screen.getByText('red')).toBeInTheDocument()
    expect(cell(19, 21)).toHaveClass('bg-4')

    fireEvent.pointerDown(cell(2, 3), { button: 0 })
    fireEvent.pointerMove(cell(2, 4), { buttons: 1 })
    fireEvent.pointerUp(cell(2, 4), { button: 0 })
    fireEvent.pointerMove(cell(2, 5))
    expect(cell(2, 3)).toHaveClass('bg-4')
    expect(cell(2, 4)).toHaveClass('bg-4')
    expect(cell(2, 5)).toHaveClass('bg-0')
  })

  it('ends on Esc and can run again', async () => {
    const user = userEvent.setup()
    render(<Page />, { wrapper: MemoryRouter })
    fireEvent.keyDown(screen.getByRole('group', { name: 'Terminal' }), { key: 'Escape' })
    expect(screen.queryByRole('group', { name: 'Terminal' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Run again' }))
    expect(cell(19, 21)).toHaveClass('bg-1')
  })

  it('stops drawing when a move reports the left button up', () => {
    render(<Page />, { wrapper: MemoryRouter })
    fireEvent.pointerDown(cell(3, 3), { button: 0 })
    fireEvent.pointerMove(cell(3, 4), { buttons: 2 })
    fireEvent.pointerMove(cell(3, 5), { buttons: 2 })
    expect(cell(3, 3).className).toContain('bg-1')
    expect(cell(3, 4).className).not.toContain('bg-1')
    expect(cell(3, 5).className).not.toContain('bg-1')
  })

  it('keeps drawing when a second finger lifts', () => {
    render(<Page />, { wrapper: MemoryRouter })
    fireEvent.pointerDown(cell(4, 3), { button: 0, pointerId: 1 })
    fireEvent.pointerDown(cell(8, 8), { button: 0, pointerId: 2 })
    fireEvent.pointerUp(window, { button: 0, pointerId: 2 })
    fireEvent.pointerMove(cell(4, 4), { buttons: 1, pointerId: 1 })
    expect(cell(4, 3).className).toContain('bg-1')
    expect(cell(4, 4).className).toContain('bg-1')
    expect(cell(8, 8).className).not.toContain('bg-1')
  })

  it('releases the implicit touch capture so a drag reaches the cells under the finger', () => {
    render(<Page />, { wrapper: MemoryRouter })
    const start = cell(5, 3)
    const releasePointerCapture = vi.fn()
    Object.assign(start, { hasPointerCapture: () => true, releasePointerCapture })
    fireEvent.pointerDown(start, { button: 0, pointerId: 7 })
    expect(releasePointerCapture).toHaveBeenCalledWith(7)
  })
})

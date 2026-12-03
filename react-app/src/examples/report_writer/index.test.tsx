import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import Page from './index.tsx'

function renderPage() {
  render(
    <MemoryRouter>
      <Page />
    </MemoryRouter>,
  )
  return {
    display: screen.getByRole('log', { name: 'Program output' }),
    report: screen.getByRole('log', { name: 'report.txt' }),
    input: screen.getByRole('textbox', { name: /input\.txt/ }),
  }
}

const generateCount = (text: string | null) => text?.match(/Generate report line\./g)?.length

describe('report_writer page', () => {
  it('runs the program against input.txt', () => {
    const { display, report, input } = renderPage()
    expect(input).toHaveValue('003345Test Name2          PHY12\n'.repeat(7))
    expect(generateCount(display.textContent)).toBe(8)
    expect(report.textContent).toContain('Customer Order Report')
    expect(report.textContent).toContain('   003345     Test Name2               PHY   12')
  })

  it('regenerates the report from the edited input', async () => {
    const user = userEvent.setup()
    const { display, report, input } = renderPage()
    fireEvent.change(input, { target: { value: '000042Jane Doe            ENG07\n' } })
    expect(generateCount(display.textContent)).toBe(2)
    expect(report.textContent).toContain('   000042     Jane Doe                 ENG   07')
    expect(report.textContent).not.toContain('Test Name2')

    await user.click(screen.getByRole('button', { name: 'Load 45 records (two pages)' }))
    expect(generateCount(display.textContent)).toBe(46)
    expect(report.textContent?.split('\n')).toHaveLength(131)

    await user.click(screen.getByRole('button', { name: 'Reset to input.txt' }))
    expect(generateCount(display.textContent)).toBe(8)
  })
})

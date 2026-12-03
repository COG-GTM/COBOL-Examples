import { picZ } from './edited.ts'

describe('picZ', () => {
  it('replaces leading zeros with spaces but keeps the last digit', () => {
    expect(picZ(80, 3)).toBe(' 80')
    expect(picZ(0, 3)).toBe('  0')
  })
  it('keeps only the low-order digits', () => {
    expect(picZ(1234, 3)).toBe('234')
  })
})

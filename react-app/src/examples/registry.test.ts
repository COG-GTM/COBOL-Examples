import { hasSource } from '../lib/sources.ts'
import { CATEGORIES, EXAMPLES } from './registry.ts'

describe('example registry', () => {
  it('has unique slugs', () => {
    const slugs = EXAMPLES.map((e) => e.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
  })

  it.each(EXAMPLES)('$slug lists source files that exist in its folder', (example) => {
    expect(example.sources.length).toBeGreaterThan(0)
    for (const file of example.sources) {
      expect(file.startsWith(`${example.slug}/`)).toBe(true)
      expect(hasSource(file)).toBe(true)
    }
  })

  it('uses only known categories', () => {
    const ids = new Set(CATEGORIES.map((c) => c.id))
    for (const example of EXAMPLES) expect(ids.has(example.category)).toBe(true)
  })
})

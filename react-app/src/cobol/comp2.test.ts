import { comp2FromBytes, comp2ToBytes } from './comp2.ts'

it('stores a double little-endian and reads it back', () => {
  expect(Array.from(comp2ToBytes(12345.63))).toEqual([0x3d, 0x0a, 0xd7, 0xa3, 0xd0, 0x1c, 0xc8, 0x40])
  expect(comp2FromBytes(comp2ToBytes(12345.63))).toBe(12345.63)
})

it('reads text bytes as a double', () => {
  expect(comp2FromBytes(new TextEncoder().encode('ABC123  '))).toBe(6.041250258948924e-154)
  expect(comp2FromBytes(new TextEncoder().encode('AAAAAAAAXX'))).toBe(2261634.5098039214)
})

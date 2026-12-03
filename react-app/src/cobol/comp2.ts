// Storage of COMP-2 (double precision) fields, for REDEFINES views over their bytes.

/** The 8 bytes of a COMP-2 field as stored on a little-endian machine (x86-64, arm64). */
export function comp2ToBytes(value: number): Uint8Array {
  const bytes = new Uint8Array(8)
  new DataView(bytes.buffer).setFloat64(0, value, true)
  return bytes
}

/** Reads the first 8 bytes of storage as a little-endian COMP-2, as a REDEFINES over them does. */
export function comp2FromBytes(bytes: Uint8Array): number {
  const buffer = new Uint8Array(8)
  buffer.set(bytes.slice(0, 8))
  return new DataView(buffer.buffer).getFloat64(0, true)
}

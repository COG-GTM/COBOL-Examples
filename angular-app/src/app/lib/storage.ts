/**
 * A fixed block of bytes with multiple typed views over it - the TypeScript
 * equivalent of COBOL REDEFINES, where several data descriptions share storage.
 */
export class SharedStorage {
  readonly bytes: Uint8Array;
  private readonly view: DataView;

  constructor(readonly length: number) {
    this.bytes = new Uint8Array(length).fill(0x20);
    this.view = new DataView(this.bytes.buffer);
  }

  /** MOVE to a PIC X field at offset: UTF-8 encoded, space-padded / truncated to the byte length. */
  writeText(offset: number, length: number, value: string): void {
    const encoded = new TextEncoder().encode(value);
    for (let i = 0; i < length; i++) {
      this.bytes[offset + i] = i < encoded.length ? encoded[i] : 0x20;
    }
  }

  readText(offset: number, length: number): string {
    return Array.from(this.bytes.slice(offset, offset + length), (b) =>
      b >= 0x20 && b < 0x7f ? String.fromCharCode(b) : '.',
    ).join('');
  }

  /** COMP-2 is an 8-byte IEEE double in native (little-endian on x86) byte order. */
  writeFloat64(offset: number, value: number): void {
    this.view.setFloat64(offset, value, true);
  }

  readFloat64(offset: number): number {
    return this.view.getFloat64(offset, true);
  }

  hex(offset = 0, length = this.length): string[] {
    return Array.from(this.bytes.slice(offset, offset + length), (b) =>
      b.toString(16).padStart(2, '0').toUpperCase(),
    );
  }
}

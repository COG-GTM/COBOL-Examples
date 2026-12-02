package com.example.cobol.redefines;

import com.example.cobol.common.Pic;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;

/**
 * One {@code ws-diff-data-types} occurrence: 11 bytes of storage.
 *
 * <pre>
 * offset  len  item
 *      0    1  ws-data-type        pic a   ('D' display, 'C' comp)
 *      1   10  ws-data-disp-value  pic x(10)
 *      1    8  ws-data-comp-value  comp-2   (redefines ws-data-disp-value)
 * </pre>
 *
 * COMP-2 is a native IEEE 754 double; GnuCOBOL on x86-64 stores it little-endian, so that byte
 * order is used here to reproduce the same bytes on every platform.
 */
public final class DataTypeRecord {
    public static final int LENGTH = 11;
    public static final char DISPLAY_TYPE = 'D';
    public static final char COMP_TYPE = 'C';

    private static final int TYPE = 0;
    private static final int VALUE = 1;
    private static final int DISP_LEN = 10;
    private static final int COMP_LEN = Double.BYTES;

    private final byte[] storage = new byte[LENGTH];

    public DataTypeRecord() {
        Arrays.fill(storage, (byte) ' ');
    }

    public void setType(char type) {
        storage[TYPE] = (byte) type;
    }

    public char type() {
        return (char) storage[TYPE];
    }

    /** MOVE ... TO ws-data-disp-value: PIC X(10) semantics. */
    public void setDisplayValue(String value) {
        byte[] b = Pic.x(value, DISP_LEN).getBytes(StandardCharsets.ISO_8859_1);
        System.arraycopy(b, 0, storage, VALUE, DISP_LEN);
    }

    /** MOVE ... TO ws-data-comp-value: overwrites only the first 8 bytes of the shared area. */
    public void setCompValue(double value) {
        buffer().putDouble(value);
    }

    /** ws-data-disp-value: the raw 10 bytes, whatever was stored through either view. */
    public byte[] displayValue() {
        return Arrays.copyOfRange(storage, VALUE, VALUE + DISP_LEN);
    }

    /** ws-data-comp-value: the first 8 bytes interpreted as a double. */
    public double compValue() {
        return buffer().getDouble();
    }

    private ByteBuffer buffer() {
        return ByteBuffer.wrap(storage, VALUE, COMP_LEN).slice().order(ByteOrder.LITTLE_ENDIAN);
    }
}

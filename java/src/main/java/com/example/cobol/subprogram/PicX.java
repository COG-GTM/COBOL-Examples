package com.example.cobol.subprogram;

import com.example.cobol.common.Pic;

/**
 * Mutable PIC X(n) data item. Passing the same instance to a callee models CALL ... BY REFERENCE
 * (the callee's MOVEs are visible to the caller); passing {@link #copy()} models BY CONTENT.
 */
public final class PicX {
    private final int length;
    private String value;

    public PicX(int length) {
        this.length = length;
        this.value = Pic.x("", length);
    }

    /** MOVE value TO item. */
    public void set(String newValue) {
        value = Pic.x(newValue, length);
    }

    public String get() {
        return value;
    }

    public PicX copy() {
        PicX c = new PicX(length);
        c.value = value;
        return c;
    }

    @Override
    public String toString() {
        return value;
    }
}

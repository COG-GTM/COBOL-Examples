package com.example.cobol.comptest;

import com.example.cobol.common.Cobol;
import com.example.cobol.common.Pic;
import java.io.BufferedReader;
import java.io.PrintStream;

/**
 * Port of comp_test.cbl: converts a binary (COMP) item to DISPLAY and edited (ZZ9) items and back.
 *
 * <p>{@code PIC 999 COMP} is a 2 byte binary item in GnuCOBOL; it is held in a {@code short}, and
 * every store is truncated to the 3 PIC digits as GnuCOBOL does by default (binary-truncate).
 * {@code PIC 999} and {@code PIC ZZ9} are DISPLAY items, i.e. their text representation.
 */
public final class CompTest {
    private static final int DIGITS = 3;

    private short wsCompVal;
    private String wsDispVal;
    private String wsDynDispVal;
    private String wsInput;

    public static void main(String[] args) {
        new CompTest().run(Cobol.stdin(), System.out);
    }

    void run(BufferedReader in, PrintStream out) {
        wsCompVal = comp(12);
        wsCompVal = comp(wsCompVal * 2L);
        Cobol.display(out, "COMP: ", Pic.nine(wsCompVal, DIGITS));

        wsDispVal = Pic.nine(wsCompVal, DIGITS);
        Cobol.display(out, "DISP:", wsDispVal);

        wsDynDispVal = Pic.zeroSuppressed(wsCompVal, DIGITS);
        Cobol.display(out, "DYNA:", wsDynDispVal);

        Cobol.displayNoAdvancing(out, "INPUT: ");
        wsInput = Pic.nine(NumericMove.accept(Cobol.accept(in), DIGITS), DIGITS);

        Cobol.display(out, "INPUT: ", wsInput);

        wsCompVal = comp(Long.parseLong(wsInput));
        Cobol.display(out, "COMP: ", Pic.nine(wsCompVal, DIGITS));
    }

    /** Store into PIC 999 COMP: unsigned, truncated to 3 digits. */
    static short comp(long value) {
        return (short) Pic.truncate(value, DIGITS);
    }
}

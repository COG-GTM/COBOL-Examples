package com.example.cobol.isnumeric;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.cobol.support.Golden;
import com.example.cobol.support.StdoutCapture;
import org.junit.jupiter.api.Test;

class IsNumericTest {

    @Test
    void digits() {
        String out = StdoutCapture.run("123\n123\n 12 \n", () -> IsNumeric.main(new String[0]));
        assertEquals(Golden.read("isnumeric", "digits.txt"), out);
    }

    @Test
    void mixed() {
        String out = StdoutCapture.run("0123456789\n12a\n1 2\n", () -> IsNumeric.main(new String[0]));
        assertEquals(Golden.read("isnumeric", "mixed.txt"), out);
    }

    /** Expected output produced by the GnuCOBOL 3.1.2 build of is_numeric.cbl. */
    @Test
    void emptyInputIsBlankZeroFilledAndTrimmedToNothing() {
        String out = StdoutCapture.run("\n\n\n", () -> IsNumeric.main(new String[0]));
        assertEquals("(plain) Enter a value:            is not numeric.\n"
                + "(right justify, zero fill) Enter another value: 0000000000 is numeric!\n"
                + "(trim) Enter a third value:  is numeric!\n", out);
    }

    /** Expected output produced by the GnuCOBOL 3.1.2 build of is_numeric.cbl. */
    @Test
    void longInputIsTruncatedPerJustification() {
        String out = StdoutCapture.run("12345678901\n12345678901\n  123456789012  \n",
                () -> IsNumeric.main(new String[0]));
        assertEquals("(plain) Enter a value: 1234567890 is numeric!\n"
                + "(right justify, zero fill) Enter another value: 2345678901 is numeric!\n"
                + "(trim) Enter a third value: 12345678 is numeric!\n", out);
    }

    @Test
    void classTest() {
        assertTrue(IsNumeric.isNumeric("0123456789"));
        assertTrue(IsNumeric.isNumeric(""));
        assertFalse(IsNumeric.isNumeric("12 "));
        assertFalse(IsNumeric.isNumeric("-1"));
        assertFalse(IsNumeric.isNumeric("1.5"));
        assertEquals("\t1", IsNumeric.trim(" \t1  "));
        assertEquals("001 ", IsNumeric.replaceLeadingSpaces("  1 ", '0'));
    }
}

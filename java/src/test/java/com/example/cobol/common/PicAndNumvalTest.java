package com.example.cobol.common;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

/** Expected values were produced by DISPLAYing the same items with GnuCOBOL 3.1.2. */
class PicAndNumvalTest {
    @Test
    void comp2DisplayMatchesGnuCobol() {
        assertEquals("12345678", Pic.comp2(12345678));
        assertEquals("42", Pic.comp2(42));
        assertEquals("-3.5", Pic.comp2(-3.5));
        assertEquals("1E+20", Pic.comp2(1.0E20));
        assertEquals("1.234567890123457E+17", Pic.comp2(123456789012345678.0));
        assertEquals("9.999999999999999E-5", Pic.comp2(9.999999999999999E-5));
        assertEquals("12345.63", Pic.comp2(12345.63));
    }

    @Test
    void signedDisplayOfBinaryItems() {
        assertEquals("+00006", Pic.signed(6, 5));
        assertEquals("-00006", Pic.signed(-6, 5));
        assertEquals("+000000001", Pic.signed(1, 9));
    }

    @Test
    void numvalHandlesSignsAndInvalidInput() {
        assertEquals(new BigDecimal("-12.5"), Numval.numval(" 12.5- "));
        assertEquals(new BigDecimal("-3.25"), Numval.numval(" -3.25 "));
        assertEquals(new BigDecimal("0.5"), Numval.numval(".5"));
        assertEquals(BigDecimal.ZERO, Numval.numval("  -1,234.5 "));
        assertEquals(BigDecimal.ZERO, Numval.numval("abc"));
        assertEquals(new BigDecimal("-12"), Numval.numval("- 12"));
        assertEquals(new BigDecimal("-12"), Numval.numval("12 CR      "));
        assertEquals(new BigDecimal("-12"), Numval.numval("12CR "));
        assertEquals(new BigDecimal("12"), Numval.numval("12DB"));
        assertEquals(new BigDecimal("2"), Numval.numval("2 CR"));
        assertEquals(new BigDecimal("-12"), Numval.numval("12-"));
        assertEquals(BigDecimal.ZERO, Numval.numval("12cr"));
        assertEquals(BigDecimal.ZERO, Numval.numval("12db"));
    }

    @Test
    void acceptNumericClipsEntryToFieldSize() {
        assertEquals(42, Pic.acceptNumeric("42", 3));
        assertEquals(123, Pic.acceptNumeric("1234", 3));
        assertEquals(0, Pic.acceptNumeric("abc", 3));
    }
}

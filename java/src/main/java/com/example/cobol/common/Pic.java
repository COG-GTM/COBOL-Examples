package com.example.cobol.common;

import java.math.BigDecimal;
import java.math.MathContext;
import java.math.RoundingMode;

/** Helpers that reproduce how GnuCOBOL stores and DISPLAYs PIC clauses. */
public final class Pic {
    private Pic() {
    }

    /** PIC X(n): left justified, space padded, truncated on the right. */
    public static String x(String value, int length) {
        String v = value == null ? "" : value;
        if (v.length() >= length) {
            return v.substring(0, length);
        }
        return v + " ".repeat(length - v.length());
    }

    /** PIC X(n) JUSTIFIED RIGHT: right justified, truncated on the left. */
    public static String justifiedRight(String value, int length) {
        String v = value == null ? "" : value;
        if (v.length() >= length) {
            return v.substring(v.length() - length);
        }
        return " ".repeat(length - v.length()) + v;
    }

    /** Truncates to the number of digits a PIC 9(n) item can hold (high-order truncation). */
    public static long truncate(long value, int digits) {
        return Math.abs(value) % pow10(digits);
    }

    /** PIC 9(n) display: unsigned, zero filled. */
    public static String nine(long value, int digits) {
        String s = Long.toString(truncate(value, digits));
        return "0".repeat(digits - s.length()) + s;
    }

    /** PIC Z(n-1)9 display: leading zeros replaced by spaces. */
    public static String zeroSuppressed(long value, int digits) {
        String s = Long.toString(truncate(value, digits));
        return " ".repeat(digits - s.length()) + s;
    }

    /** DISPLAY of a signed numeric item (indexes, COMP-5): sign followed by zero-filled digits. */
    public static String signed(long value, int digits) {
        return (value < 0 ? "-" : "+") + nine(value, digits);
    }

    /** MOVE alphanumeric to PIC 9(n): right justified, zero filled, non-digits ignored. */
    public static long alphaToNumeric(String value, int digits) {
        String d = value.replaceAll("[^0-9]", "");
        if (d.isEmpty()) {
            return 0;
        }
        if (d.length() > digits) {
            d = d.substring(d.length() - digits);
        }
        return Long.parseLong(d);
    }

    /**
     * ACCEPT into an unsigned PIC 9(n) item: the entry is clipped to the field size (GnuCOBOL keeps
     * the leftmost n characters, so "1234" into 9(3) is 123), then numeric text is converted and
     * anything else yields zero.
     */
    public static long acceptNumeric(String input, int digits) {
        String entry = input.strip();
        if (entry.length() > digits) {
            entry = entry.substring(0, digits);
        }
        try {
            BigDecimal v = new BigDecimal(entry);
            return truncate(v.longValue(), digits);
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    /** DISPLAY of a COMP-2 (double) item, matching GnuCOBOL's 16 significant digit output. */
    public static String comp2(double value) {
        if (value == 0) {
            return "0";
        }
        BigDecimal rounded = new BigDecimal(value).round(new MathContext(16, RoundingMode.HALF_EVEN))
                .stripTrailingZeros();
        int exponent = rounded.precision() - rounded.scale() - 1;
        if (exponent < -4 || exponent >= 16) {
            String digits = rounded.unscaledValue().abs().toString();
            String mantissa = digits.length() == 1 ? digits : digits.charAt(0) + "." + digits.substring(1);
            return (rounded.signum() < 0 ? "-" : "") + mantissa + "E" + (exponent < 0 ? "-" : "+")
                    + Math.abs(exponent);
        }
        return rounded.toPlainString();
    }

    private static long pow10(int digits) {
        long p = 1;
        for (int i = 0; i < digits; i++) {
            p *= 10;
        }
        return p;
    }
}

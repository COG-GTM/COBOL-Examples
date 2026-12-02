package com.example.cobol.comptest;

/**
 * GnuCOBOL 3.1.2 rules for storing text into an unsigned integer {@code PIC 9(n)} DISPLAY item
 * (libcob {@code cob_accept} and {@code cob_move_alphanum_to_display}).
 */
public final class NumericMove {
    private NumericMove() {
    }

    /**
     * ACCEPT into PIC 9(n): the line is cut to n characters, then MOVEd as alphanumeric. An empty line
     * (or end of input) stores zero.
     */
    public static long accept(String line, int digits) {
        String text = line.length() > digits ? line.substring(0, digits) : line;
        return moveAlphanumeric(text, digits);
    }

    /**
     * MOVE alphanumeric to PIC 9(n): leading white space and one sign are skipped, digits are right
     * aligned on the decimal point (high-order digits truncated, decimals dropped), spaces and commas
     * are ignored, and any other character before the item is full makes the result zero.
     */
    public static long moveAlphanumeric(String source, int digits) {
        int i = 0;
        int n = source.length();
        while (i < n && isSpace(source.charAt(i))) {
            i++;
        }
        if (i < n && (source.charAt(i) == '+' || source.charAt(i) == '-')) {
            i++;
        }

        int count = 0;
        for (int p = i; p < n && source.charAt(p) != '.'; p++) {
            if (isDigit(source.charAt(p))) {
                count++;
            }
        }

        char[] target = "0".repeat(digits).toCharArray();
        int t = 0;
        if (count < digits) {
            t = digits - count;
        } else {
            while (count-- > digits) {
                while (!isDigit(source.charAt(i++))) {
                    // skip to the next high-order digit to drop
                }
            }
        }

        int decimalPoints = 0;
        for (; i < n && t < digits; i++) {
            char c = source.charAt(i);
            if (isDigit(c)) {
                target[t++] = c;
            } else if (c == '.') {
                if (decimalPoints++ > 0) {
                    return 0;
                }
            } else if (!(isSpace(c) || c == ',')) {
                return 0;
            }
        }
        return Long.parseLong(new String(target));
    }

    private static boolean isDigit(char c) {
        return c >= '0' && c <= '9';
    }

    /** C isspace() in the "C" locale. */
    private static boolean isSpace(char c) {
        return c == ' ' || (c >= '\t' && c <= '\r');
    }
}

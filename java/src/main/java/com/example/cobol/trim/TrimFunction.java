package com.example.cobol.trim;

/**
 * FUNCTION TRIM with its LEADING / TRAILING modifiers. Like GnuCOBOL, only spaces are removed
 * (String.strip() would also remove tabs and other whitespace).
 */
public final class TrimFunction {
    public enum Mode { BOTH, LEADING, TRAILING }

    private TrimFunction() {
    }

    /** FUNCTION TRIM(value). */
    public static String trim(String value) {
        return trim(value, Mode.BOTH);
    }

    /** FUNCTION TRIM(value LEADING|TRAILING). */
    public static String trim(String value, Mode mode) {
        int start = 0;
        int end = value.length();
        if (mode != Mode.TRAILING) {
            while (start < end && value.charAt(start) == ' ') {
                start++;
            }
        }
        if (mode != Mode.LEADING) {
            while (end > start && value.charAt(end - 1) == ' ') {
                end--;
            }
        }
        return value.substring(start, end);
    }
}

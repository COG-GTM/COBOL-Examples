package com.example.cobol.common;

/** ANSI escape sequences used as the System.out equivalent of COBOL screen-mode DISPLAY clauses. */
public final class Ansi {
    public static final String CLEAR_SCREEN = "\u001b[2J\u001b[H";
    public static final String ERASE_EOL = "\u001b[K";
    public static final String ERASE_LINE = "\u001b[2K";
    public static final String RESET = "\u001b[0m";
    public static final String BELL = "\u0007";

    /** COBOL colour numbers 0-7 (black, blue, green, cyan, red, magenta, brown, white) to ANSI 0-7. */
    private static final int[] COBOL_TO_ANSI = {0, 4, 2, 6, 1, 5, 3, 7};

    private Ansi() {
    }

    /** DISPLAY ... AT llcc / LINE l COLUMN c (1-based). */
    public static String at(int line, int column) {
        return "\u001b[" + line + ";" + column + "H";
    }

    /** DISPLAY ... AT llcc where the position is packed as a 4 digit number (e.g. 0505). */
    public static String at(int packedLineColumn) {
        return at(packedLineColumn / 100, packedLineColumn % 100);
    }

    public static String foreground(int cobolColor) {
        return "\u001b[" + (30 + COBOL_TO_ANSI[cobolColor & 7]) + "m";
    }

    public static String background(int cobolColor) {
        return "\u001b[" + (40 + COBOL_TO_ANSI[cobolColor & 7]) + "m";
    }
}

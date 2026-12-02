package com.example.cobol.isnumeric;

import com.example.cobol.common.Cobol;
import com.example.cobol.common.Pic;
import java.io.BufferedReader;
import java.io.PrintStream;

/** Port of is_numeric.cbl: three ways of testing alphanumeric user input with IS NUMERIC. */
public final class IsNumeric {
    private static final int INPUT_LENGTH = 10;

    private final BufferedReader in;
    private final PrintStream out;

    IsNumeric(BufferedReader in, PrintStream out) {
        this.in = in;
        this.out = out;
    }

    public static void main(String[] args) {
        new IsNumeric(Cobol.stdin(), System.out).run();
    }

    void run() {
        processPlain();
        processZeroFill();
        processTrim();
    }

    /** PIC X(10): trailing spaces make "123" fail the test. */
    void processPlain() {
        Cobol.displayNoAdvancing(out, "(plain) Enter a value: ");
        String wsUserInput = Pic.x(Cobol.accept(in), INPUT_LENGTH);
        report(wsUserInput);
    }

    /** PIC X(10) JUSTIFIED RIGHT, then INSPECT ... REPLACING LEADING SPACES BY '0'. */
    void processZeroFill() {
        Cobol.displayNoAdvancing(out, "(right justify, zero fill) Enter another value: ");
        String justified = Pic.justifiedRight(Cobol.accept(in), INPUT_LENGTH);
        report(replaceLeadingSpaces(justified, '0'));
    }

    /** FUNCTION TRIM before the test. */
    void processTrim() {
        Cobol.displayNoAdvancing(out, "(trim) Enter a third value: ");
        String wsUserInput = Pic.x(Cobol.accept(in), INPUT_LENGTH);
        report(trim(wsUserInput));
    }

    private void report(String value) {
        Cobol.display(out, value, isNumeric(value) ? " is numeric!" : " is not numeric.");
    }

    /**
     * Class condition IS NUMERIC on an alphanumeric item: every character is a digit 0-9. As in
     * GnuCOBOL, a zero-length value (TRIM of all spaces) passes.
     */
    public static boolean isNumeric(String value) {
        return value.chars().allMatch(c -> c >= '0' && c <= '9');
    }

    /** INSPECT ... REPLACING LEADING SPACES BY c. */
    static String replaceLeadingSpaces(String value, char c) {
        int i = 0;
        while (i < value.length() && value.charAt(i) == ' ') {
            i++;
        }
        return String.valueOf(c).repeat(i) + value.substring(i);
    }

    /** FUNCTION TRIM: removes leading and trailing spaces only (tabs are kept); all spaces gives "". */
    static String trim(String value) {
        int begin = 0;
        int end = value.length();
        while (begin < end && value.charAt(begin) == ' ') {
            begin++;
        }
        while (end > begin && value.charAt(end - 1) == ' ') {
            end--;
        }
        return value.substring(begin, end);
    }
}

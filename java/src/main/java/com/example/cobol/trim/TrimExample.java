package com.example.cobol.trim;

import static com.example.cobol.trim.TrimFunction.Mode.LEADING;
import static com.example.cobol.trim.TrimFunction.Mode.TRAILING;
import static com.example.cobol.trim.TrimFunction.trim;

import com.example.cobol.common.Cobol;
import com.example.cobol.common.Pic;
import java.io.PrintStream;

/** Port of trim/trim.cbl (program-id trim-function-test). */
public final class TrimExample {
    private static final int LENGTH = 30;
    private static final String STARS = "******************************";

    private TrimExample() {
    }

    public static void main(String[] args) {
        run(System.out);
    }

    static void run(PrintStream out) {
        // 01 ws-test-string-1 pic x(30) value "    hello world       ".
        String wsTestString1 = Pic.x("    hello world       ", LENGTH);
        // 01 ws-test-string-2 pic x(30).
        String wsTestString2;

        Cobol.display(out, "--", wsTestString1, "--");
        Cobol.display(out, "--", trim(wsTestString1), "--");
        Cobol.display(out, "--", trim(wsTestString1, LEADING), "--");
        Cobol.display(out, "--", trim(wsTestString1, TRAILING), "--");

        wsTestString2 = Pic.x(STARS, LENGTH);
        Cobol.display(out, wsTestString2);
        wsTestString2 = Pic.x(wsTestString1, LENGTH);
        Cobol.display(out, wsTestString2);

        wsTestString2 = Pic.x(STARS, LENGTH);
        Cobol.display(out, wsTestString2);
        wsTestString2 = Pic.x(trim(wsTestString1), LENGTH);
        Cobol.display(out, wsTestString2);

        wsTestString2 = Pic.x(STARS, LENGTH);
        Cobol.display(out, wsTestString2);
        wsTestString2 = Pic.x(trim(wsTestString1, LEADING), LENGTH);
        Cobol.display(out, wsTestString2);

        wsTestString2 = Pic.x(STARS, LENGTH);
        Cobol.display(out, wsTestString2);
        wsTestString2 = Pic.x(trim(wsTestString1, TRAILING), LENGTH);
        Cobol.display(out, wsTestString2);

        Cobol.display(out, "--", "    String literal    ", "--");
        Cobol.display(out, "--", trim("   String literal    "), "--");
        Cobol.display(out, "--", trim("     String literal   ", LEADING), "--");
        Cobol.display(out, "--", trim("   String literal    ", TRAILING), "--");
    }
}

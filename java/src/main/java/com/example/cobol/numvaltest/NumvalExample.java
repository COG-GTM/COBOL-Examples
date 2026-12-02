package com.example.cobol.numvaltest;

import com.example.cobol.common.Cobol;
import com.example.cobol.common.Numval;
import com.example.cobol.common.Pic;
import java.io.BufferedReader;
import java.io.PrintStream;
import java.math.BigDecimal;

/** Port of numval_test/numval_test.cbl (program-id numval-test). */
public final class NumvalExample {
    private NumvalExample() {
    }

    public static void main(String[] args) {
        run(Cobol.stdin(), System.out);
    }

    static void run(BufferedReader in, PrintStream out) {
        Cobol.displayNoAdvancing(out, "Enter first number: ");
        // 01 ws-x-val pic x(10).
        String wsXVal = Pic.x(Cobol.accept(in), 10);

        Cobol.displayNoAdvancing(out, "Enter second number: ");
        // 01 ws-9-val pic 9(10).
        long ws9Val = Pic.acceptNumeric(Cobol.accept(in), 10);

        // compute ws-total = function numval(ws-x-val) + ws-9-val  (ws-total is COMP-2)
        double wsTotal = total(wsXVal, ws9Val);

        Cobol.display(out, "Total: ", Pic.comp2(wsTotal));
    }

    /** NUMVAL of the alphanumeric field plus the numeric field, stored in a COMP-2 (double). */
    static double total(String xVal, long nineVal) {
        return toComp2(Numval.numval(xVal).add(BigDecimal.valueOf(nineVal)));
    }

    /** GnuCOBOL truncates toward zero when storing a decimal result in COMP-2 (0.1 -> 0.09999999999999999). */
    static double toComp2(BigDecimal value) {
        double d = value.doubleValue();
        if (new BigDecimal(d).abs().compareTo(value.abs()) > 0) {
            d = d > 0 ? Math.nextDown(d) : Math.nextUp(d);
        }
        return d;
    }
}

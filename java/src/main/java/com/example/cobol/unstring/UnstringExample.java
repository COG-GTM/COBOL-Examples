package com.example.cobol.unstring;

import static com.example.cobol.unstring.Unstring.Delimiter.all;
import static com.example.cobol.unstring.Unstring.Delimiter.of;

import com.example.cobol.common.Cobol;
import com.example.cobol.common.Pic;
import com.example.cobol.unstring.Unstring.Field;
import com.example.cobol.unstring.Unstring.Result;
import java.io.PrintStream;
import java.util.List;

/** Port of unstring/unstring.cbl (program-id unstring-example). */
public final class UnstringExample {
    private static final String RULE = "=================================================";
    private static final String DASHES = "-------------------------------------------";

    /** ws-single-dest-info / ws-multi-dest-info: pic x(5), delimiter pic x, count pic 9. */
    static final class DestInfo {
        String destStr = Pic.x("", 5);
        String delimiter = " ";
        int charCount;

        void receive(Field f) {
            destStr = Pic.x(f.text(), 5);
            delimiter = Pic.x(f.delimiter(), 1);
            charCount = (int) Pic.truncate(f.count(), 1);
        }
    }

    // 01 ws-source-str pic x(30).
    private String sourceStr = Pic.x("", 30);
    // 01 ws-dest-str: ws-part-1, ws-part-2 pic x(15).
    private String part1 = Pic.x("", 15);
    private String part2 = Pic.x("", 15);
    // 01 ws-delimiter pic x value '|'.
    private final String delimiter = "|";
    // 01 ws-single-stats.
    private int singleFieldsFilled;
    private final DestInfo single = new DestInfo();
    // 01 ws-multi-stats.
    private int multiFieldsFilled;
    private final DestInfo[] multi = {new DestInfo(), new DestInfo(), new DestInfo(),
        new DestInfo(), new DestInfo(), new DestInfo()};
    // 01 ws-pointer pic 9(5) comp.
    private int pointer;
    // 01 ws-dest-num pic 999 occurs 3 times.
    private final long[] destNum = new long[3];

    private final PrintStream out;

    UnstringExample(PrintStream out) {
        this.out = out;
    }

    public static void main(String[] args) {
        new UnstringExample(System.out).run();
    }

    void run() {
        sourceStr = Pic.x("Hello World", 30);
        example1();
        example2();
        example3();
        example4();
        example5();
        example6();
    }

    private void header(String title) {
        Cobol.display(out, " ");
        Cobol.display(out, RULE);
        Cobol.display(out, title);
        Cobol.display(out, " ");
    }

    /** EX 1: delimited by space into ws-part-1 ws-part-2. */
    private void example1() {
        header("EX 1 : SIMPLE UNSTRING");
        Cobol.display(out, "SOURCE STRING: ", sourceStr);

        Result r = Unstring.unstring(sourceStr, List.of(of(" ")), 2);
        intoParts(r);

        Cobol.display(out, "PART1: ", part1);
        Cobol.display(out, "PART2: ", part2);
    }

    /** EX 2: delimited by all spaces into ws-part-1 with pointer, performed twice. */
    private void example2() {
        pointer = 1;
        header("EX 2 : UNSTRING MULTIPLE TIMES INTO SAME DEST.");
        Cobol.display(out, "SOURCE STRING: ", sourceStr);

        for (int i = 0; i < 2; i++) {
            Result r = Unstring.unstring(sourceStr, List.of(all(" ")), pointer, 1);
            intoParts(r);
            pointer = r.pointer();
            Cobol.display(out, r.overflow() ? "ERROR: OVERFLOW" : "Successfully unstrung.");
            Cobol.display(out, "PART VALUE: ", part1);
            Cobol.display(out, "POINTER: ", Pic.nine(pointer, 5));
        }
    }

    /** EX 3: delimited by all spaces into ws-part-1 ws-part-2 with pointer. */
    private void example3() {
        header("EX 3 : UNSTRING INTO EXPLICIT FIELDS");
        pointer = 1;
        Cobol.display(out, "SOURCE STRING: ", sourceStr);

        Result r = Unstring.unstring(sourceStr, List.of(all(" ")), pointer, 2);
        intoParts(r);
        pointer = r.pointer();
        Cobol.display(out, r.overflow() ? "ERROR: OVERFLOW" : "Successfully unstrung.");

        Cobol.display(out, "PART1: ", part1);
        Cobol.display(out, "PART2: ", part2);
        Cobol.display(out, "POINTER: ", Pic.nine(pointer, 5));
    }

    /** EX 4: all "<" or ">" or "!" or ws-delimiter, one receiver, looped until pointer passes the end. */
    private void example4() {
        header("EX 4 : UNSTRING WITH MULTIPLE DELIMITERS ");
        pointer = 1;
        sourceStr = Pic.x("A<B<CD>E%FG!HIJ|KL!MN>OP#QR!ST", 30);
        Cobol.display(out, "SOURCE STRING: ", sourceStr);
        List<Unstring.Delimiter> delimiters = List.of(all("<"), of(">"), of("!"), of(delimiter));

        while (pointer <= sourceStr.length()) {
            Result r = Unstring.unstring(sourceStr, delimiters, pointer, 1);
            r.fields().forEach(single::receive);
            pointer = r.pointer();
            singleFieldsFilled = (int) Pic.truncate(singleFieldsFilled + r.tally(), 2);

            Cobol.display(out, " ");
            Cobol.display(out, "VALUE: ", single.destStr);
            Cobol.display(out, "DELIMITER: ", single.delimiter);
            Cobol.display(out, "CHAR COUNT:", Pic.nine(single.charCount, 1));
            Cobol.display(out, "CURRENT POINTER: ", Pic.nine(pointer, 5));
            Cobol.display(out, "TOTAL FIELDS FILLED: ", Pic.nine(singleFieldsFilled, 2));
            Cobol.display(out, DASHES);
        }
    }

    /** EX 5: all "<" or all ">" or "!" or ws-delimiter into six receivers. */
    private void example5() {
        header("EX 5 : UNSTRING WITH MULTIPLE DELIMITERS INTO MULTIPLE DESTINATIONS");
        sourceStr = Pic.x("A<B<CD>EFG!HIJ|KLMN>O", 30);
        Cobol.display(out, "SOURCE STRING: ", sourceStr);

        Result r = Unstring.unstring(sourceStr,
                List.of(all("<"), all(">"), of("!"), of(delimiter)), multi.length);
        for (int i = 0; i < r.fields().size(); i++) {
            multi[i].receive(r.fields().get(i));
        }
        multiFieldsFilled = (int) Pic.truncate(multiFieldsFilled + r.tally(), 2);

        for (int idx = 1; idx <= multi.length; idx++) {
            DestInfo d = multi[idx - 1];
            Cobol.display(out, " ");
            Cobol.display(out, "STRING NUMBER: ", Pic.signed(idx, 9));
            Cobol.display(out, "VALUE: ", d.destStr);
            Cobol.display(out, "DELIMITER: ", d.delimiter);
            Cobol.display(out, "CHAR COUNT:", Pic.nine(d.charCount, 1));
            Cobol.display(out, DASHES);
        }
        Cobol.display(out, "TOTALS: ");
        Cobol.display(out, "FIELDS FILLED: ", Pic.nine(multiFieldsFilled, 2));
    }

    /** EX 6: ws-source-num(2:) delimited by ',' or '.' into three pic 999 items. */
    private void example6() {
        header("EX 6 : UNSTRING FORMATTED NUMBER");
        // 01 ws-source-num pic $999,999.99.
        String sourceNum = dollarEdited(12345612);
        Cobol.display(out, "SOURCE VALUE: ", sourceNum);

        Result r = Unstring.unstring(sourceNum.substring(1), List.of(of(","), of(".")), destNum.length);
        for (int i = 0; i < r.fields().size(); i++) {
            destNum[i] = Pic.alphaToNumeric(r.fields().get(i).text(), 3);
        }

        Cobol.display(out, "PART 1: ", Pic.nine(destNum[0], 3));
        Cobol.display(out, "PART 2: ", Pic.nine(destNum[1], 3));
        Cobol.display(out, "PART 3: ", Pic.nine(destNum[2], 3));
        Cobol.display(out, " ");
    }

    private void intoParts(Result r) {
        List<Field> f = r.fields();
        if (f.size() > 0) {
            part1 = Pic.x(f.get(0).text(), 15);
        }
        if (f.size() > 1) {
            part2 = Pic.x(f.get(1).text(), 15);
        }
    }

    /** Edited PIC $999,999.99 for a value given in hundredths. */
    static String dollarEdited(long hundredths) {
        String digits = Pic.nine(hundredths, 8);
        return "$" + digits.substring(0, 3) + "," + digits.substring(3, 6) + "." + digits.substring(6);
    }
}

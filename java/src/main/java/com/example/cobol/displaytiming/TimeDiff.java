package com.example.cobol.displaytiming;

import com.example.cobol.common.Pic;

/**
 * One entry of ws-time-diff (PIC 99 hour, min, sec, milli). Only seconds and hundredths are ever
 * computed by the COBOL program; hour and minute stay zero.
 */
public record TimeDiff(int second, int hundredth) {

    /**
     * The compute-and-display-diff paragraph, including its unsigned PIC 999 / PIC 99 arithmetic:
     * minutes and hours are ignored, and a borrow from second 00 stores 1 (the absolute value of -1).
     */
    public static TimeDiff between(CobolTime start, CobolTime end) {
        long startSec = start.second();
        long endSec = end.second();
        long startMilli = start.hundredth();
        long endMilli = end.hundredth();

        if (startMilli > endMilli) {
            endMilli = Pic.truncate(endMilli + 100, 3);
            endSec = Pic.truncate(endSec - 1, 3);
        }
        int milli = (int) Pic.truncate(endMilli - startMilli, 2);

        if (startSec > endSec) {
            endSec = Pic.truncate(endSec + 60, 3);
        }
        int sec = (int) Pic.truncate(endSec - startSec, 2);
        return new TimeDiff(sec, milli);
    }

    /** The 8 character display form: 0000SSss. */
    public String display() {
        return "0000" + Pic.nine(second, 2) + Pic.nine(hundredth, 2);
    }
}

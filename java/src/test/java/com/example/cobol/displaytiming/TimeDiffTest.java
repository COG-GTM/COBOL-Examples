package com.example.cobol.displaytiming;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;

class TimeDiffTest {
    private static CobolTime time(String hhmmssss) {
        return new CobolTime(Integer.parseInt(hhmmssss.substring(0, 2)), Integer.parseInt(hhmmssss.substring(2, 4)),
                Integer.parseInt(hhmmssss.substring(4, 6)), Integer.parseInt(hhmmssss.substring(6, 8)));
    }

    private static String diff(String start, String end) {
        return TimeDiff.between(time(start), time(end)).display();
    }

    @Test
    void sameSecond() {
        assertEquals("00000042", diff("10000010", "10000052"));
    }

    @Test
    void borrowsHundredths() {
        assertEquals("00000170", diff("10000150", "10000320"));
    }

    @Test
    void wrapsAtTheMinute() {
        assertEquals("00000250", diff("10005830", "10010080"));
    }

    @Test
    void ignoresMinutesAndHours() {
        assertEquals("00000500", diff("10001000", "11301500"));
    }

    @Test
    void borrowFromSecondZeroKeepsCobolUnsignedArithmetic() {
        // 30.50 -> 00.20 of the next minute is 29.70 s, but SUBTRACT 1 from the unsigned PIC 999
        // second 000 stores 001, so the COBOL program shows 31.70.
        assertEquals("00003170", diff("10003050", "10010020"));
    }

    @Test
    void acceptFromTimeUsesHundredthsInTheClockZone() {
        Clock clock = Clock.fixed(Instant.parse("2024-05-01T07:08:09.987Z"), ZoneOffset.ofHours(2));
        assertEquals("09080998", CobolTime.of(clock.instant(), clock).display());
    }
}

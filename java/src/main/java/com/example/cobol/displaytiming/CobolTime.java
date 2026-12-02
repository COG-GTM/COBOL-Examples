package com.example.cobol.displaytiming;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalTime;
import java.util.Locale;

/** ACCEPT ... FROM TIME: HHMMSSss (hundredths of a second) in the clock's time zone. */
public record CobolTime(int hour, int minute, int second, int hundredth) {

    public static CobolTime of(Instant instant, Clock clock) {
        LocalTime time = LocalTime.ofInstant(instant, clock.getZone());
        return new CobolTime(time.getHour(), time.getMinute(), time.getSecond(), time.getNano() / 10_000_000);
    }

    /** The 8 character display form, e.g. 13450712. */
    public String display() {
        return String.format(Locale.ROOT, "%02d%02d%02d%02d", hour, minute, second, hundredth);
    }
}

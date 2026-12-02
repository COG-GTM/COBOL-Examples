package com.example.cobol.displaytiming;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.cobol.common.Ansi;
import com.example.cobol.support.AnsiScreen;
import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import org.junit.jupiter.api.Test;

class DisplayTimingTest {
    /** Per-run times (hundredths) taken from a GnuCOBOL run of display_timing.cbl in an 80x24 pty. */
    private static final int[] AT_RUNS = {134, 125, 326, 131, 188, 192, 153, 144, 151, 163};
    private static final int[] LINE_COLUMN_RUNS = {125, 124, 154, 121, 122, 123, 124, 125, 124, 130};

    /** The averages screen GnuCOBOL showed for AT_RUNS (the '_' is the ACCEPT prompt). */
    private static final String AT_AVERAGE_SCREEN = """
            _0000134
            00000125
            00000326
            00000131
            00000188
            00000192
            00000153
            00000144
            00000151
            00000163

            000000012507
            000000001050
            01.50
            """;
    private static final String LINE_COLUMN_AVERAGE_SCREEN = """
            _0000125
            00000124
            00000154
            00000121
            00000122
            00000123
            00000124
            00000125
            00000124
            00000130

            000000010272
            000000001027
            01.27
            """;

    /** Clock that returns a scripted sequence of instants. */
    private static final class ScriptedClock extends Clock {
        private final Deque<Instant> instants;

        ScriptedClock(List<Instant> instants) {
            this.instants = new ArrayDeque<>(instants);
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            throw new UnsupportedOperationException();
        }

        @Override
        public Instant instant() {
            return instants.removeFirst();
        }
    }

    private static List<Instant> runTimes(int[]... passes) {
        List<Instant> instants = new ArrayList<>();
        Instant start = Instant.parse("2024-05-01T13:59:55.70Z");
        for (int[] pass : passes) {
            for (int hundredths : pass) {
                Instant end = start.plusMillis(hundredths * 10L);
                instants.add(start);
                instants.add(end);
                start = end.plusMillis(30);
            }
        }
        return instants;
    }

    private record Result(DisplayTiming program, String output, List<String> screensAtAccept) {
    }

    private static Result run(int lines, int columns) {
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        PrintStream out = new PrintStream(buffer, false, StandardCharsets.ISO_8859_1);
        List<String> screens = new ArrayList<>();
        DisplayTiming program = new DisplayTiming(out, () -> {
            out.flush();
            screens.add(AnsiScreen.render(buffer.toString(StandardCharsets.ISO_8859_1), lines, columns));
            return "";
        }, new ScriptedClock(runTimes(AT_RUNS, LINE_COLUMN_RUNS)), lines, columns);
        program.run();
        return new Result(program, buffer.toString(StandardCharsets.ISO_8859_1), screens);
    }

    @Test
    void averageScreensMatchGnuCobolLayout() {
        Result result = run(24, 80);

        assertEquals(3, result.screensAtAccept().size());
        assertEquals("Press enter to start...\n", result.screensAtAccept().get(0));
        assertEquals(AT_AVERAGE_SCREEN, result.screensAtAccept().get(1));
        assertEquals(LINE_COLUMN_AVERAGE_SCREEN, result.screensAtAccept().get(2));
        assertEquals(List.of(new DisplayTiming.Average(12, 507, 1, 50), new DisplayTiming.Average(10, 272, 1, 27)),
                result.program().averages());
    }

    @Test
    void eachRunFillsTheAreaOneHundredTimesWithBothSyntaxes() {
        Result result = run(24, 80);
        String out = result.output();

        int cells = DisplayTiming.MAX_ROWS * DisplayTiming.MAX_COLS * DisplayTiming.TIMES_TO_REFRESH
                * DisplayTiming.MAX_TIMES_TO_RUN * 2;
        assertEquals(cells, out.chars().filter(c -> c == '@').count());
        assertTrue(out.contains(Ansi.at(20, 80) + "@"));

        List<DisplayTiming.Run> runs = result.program().runs();
        assertEquals(20, runs.size());
        assertEquals("13595570", runs.get(0).start().display());
        assertEquals("13595704", runs.get(0).end().display());
        for (int i = 0; i < 10; i++) {
            assertEquals(Duration.ofMillis(AT_RUNS[i] * 10L), runs.get(i).elapsed());
            assertEquals(Duration.ofMillis(LINE_COLUMN_RUNS[i] * 10L), runs.get(10 + i).elapsed());
        }
    }

    @Test
    void timesBelowTheScreenContinueAtTheCursorLikeGnuCobol() {
        DisplayTiming.Run first = run(24, 80).program().runs().get(0);
        String times = first.start().display() + first.end().display() + first.diff().display();

        // 24 lines: AT 2501/2601/2701 cannot move the cursor, so the times follow the last "@".
        assertTrue(run(24, 80).output().contains("@" + times));
        // 27 lines: each value is shown on its own line.
        String tall = run(27, 80).output();
        assertTrue(tall.contains(Ansi.at(25, 1) + first.start().display() + Ansi.at(26, 1) + first.end().display()
                + Ansi.at(27, 1) + first.diff().display()));
    }
}

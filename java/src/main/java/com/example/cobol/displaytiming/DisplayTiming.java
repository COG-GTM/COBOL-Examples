package com.example.cobol.displaytiming;

import com.example.cobol.common.Ansi;
import com.example.cobol.common.Cobol;
import com.example.cobol.common.Pic;
import com.example.cobol.common.ScreenSize;
import java.io.BufferedOutputStream;
import java.io.BufferedReader;
import java.io.FileDescriptor;
import java.io.FileOutputStream;
import java.io.PrintStream;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.function.Supplier;

/**
 * Port of display_timing/display_timing.cbl: times filling a 20x80 area with "@" 100 times, first
 * with DISPLAY ... AT llcc and then with DISPLAY ... LINE l COLUMN c, ten runs each, and shows each
 * run's time and the averages. Screen output is written to the given stream as ANSI sequences.
 */
public final class DisplayTiming {
    static final int MAX_ROWS = 20;
    static final int MAX_COLS = 80;
    static final int MAX_TIMES_TO_RUN = 10;
    static final int TIMES_TO_REFRESH = 100;

    /** One timed run: the TIME values displayed by the program plus the exact elapsed time. */
    public record Run(CobolTime start, CobolTime end, TimeDiff diff, Duration elapsed) {
    }

    /** The averages computed by compute-and-display-average. */
    public record Average(int totalSeconds, int totalHundredths, int seconds, int hundredths) {
    }

    private final PrintStream out;
    private final Supplier<String> keyboard;
    private final Clock clock;
    private final int screenLines;
    private final int screenColumns;
    private final List<Run> runs = new ArrayList<>();
    private final List<Average> averages = new ArrayList<>();

    public DisplayTiming(PrintStream out, Supplier<String> keyboard, Clock clock, int screenLines, int screenColumns) {
        this.out = out;
        this.keyboard = keyboard;
        this.clock = clock;
        this.screenLines = screenLines;
        this.screenColumns = screenColumns;
    }

    public static void main(String[] args) {
        ScreenSize size = ScreenSize.current();
        BufferedReader stdin = Cobol.stdin();
        // Like ncurses, write the screen only on refresh: no autoflush, buffer larger than one refresh.
        PrintStream screen = new PrintStream(new BufferedOutputStream(new FileOutputStream(FileDescriptor.out), 1 << 16),
                false);
        new DisplayTiming(screen, () -> Cobol.accept(stdin), Clock.systemDefaultZone(), size.lines(),
                size.columns()).run();
    }

    public void run() {
        Cobol.display(out, "Press enter to start...");
        keyboard.get();
        blankScreen();

        List<Run> displayAt = timeRuns(true);
        blankScreen();
        computeAndDisplayAverage(displayAt);
        blankScreen();

        List<Run> lineColumn = timeRuns(false);
        blankScreen();
        computeAndDisplayAverage(lineColumn);

        // goback: like ncurses endwin, leave the cursor on a cleared bottom line.
        out.print(Ansi.RESET + Ansi.at(screenLines, 1) + Ansi.ERASE_EOL);
        out.flush();
    }

    /** All timed runs, the ten DISPLAY ... AT runs followed by the ten LINE/COLUMN runs. */
    public List<Run> runs() {
        return List.copyOf(runs);
    }

    /** The two averages, for DISPLAY ... AT and for DISPLAY ... LINE/COLUMN. */
    public List<Average> averages() {
        return List.copyOf(averages);
    }

    private List<Run> timeRuns(boolean packedPosition) {
        List<Run> pass = new ArrayList<>();
        for (int timesToRun = 1; timesToRun <= MAX_TIMES_TO_RUN; timesToRun++) {
            Instant startInstant = clock.instant();
            CobolTime start = CobolTime.of(startInstant, clock);

            for (int refresh = 1; refresh <= TIMES_TO_REFRESH; refresh++) {
                for (int row = 1; row <= MAX_ROWS; row++) {
                    for (int col = 1; col <= MAX_COLS; col++) {
                        if (packedPosition) {
                            displayAt(row * 100 + col, "@"); // display "@" at ws-screen-position
                        } else {
                            displayAt(row, col, "@"); // display "@" line ws-row-idx column ws-col-idx
                        }
                    }
                }
                out.flush();
            }

            Instant endInstant = clock.instant();
            CobolTime end = CobolTime.of(endInstant, clock);
            Run run = new Run(start, end, TimeDiff.between(start, end), Duration.between(startInstant, endInstant));
            pass.add(run);
            runs.add(run);
            computeAndDisplayDiff(run);
        }
        return pass;
    }

    private void computeAndDisplayDiff(Run run) {
        displayAt(2501, run.start().display());
        displayAt(2601, run.end().display());
        displayAt(2701, run.diff().display());
        out.flush();
    }

    private void computeAndDisplayAverage(List<Run> pass) {
        long secTotal = 0;
        long milliTotal = 0;
        for (int i = 0; i < pass.size(); i++) {
            displayAt(i + 1, 1, pass.get(i).diff().display());
            secTotal = Pic.truncate(secTotal + pass.get(i).diff().second(), 3);
            milliTotal = Pic.truncate(milliTotal + pass.get(i).diff().hundredth(), 3);
        }
        displayAt(1201, "000000" + Pic.nine(secTotal, 3) + Pic.nine(milliTotal, 3));

        long secAvg = secTotal / MAX_TIMES_TO_RUN;
        long milliAvg = milliTotal / MAX_TIMES_TO_RUN;
        displayAt(1301, "000000" + Pic.nine(secAvg, 3) + Pic.nine(milliAvg, 3));
        displayAt(1401, Pic.nine(secAvg, 2) + "." + Pic.nine(milliAvg, 2));
        averages.add(new Average((int) secTotal, (int) milliTotal, (int) Pic.truncate(secAvg, 2),
                (int) Pic.truncate(milliAvg, 2)));

        acceptAtCursorHome();
    }

    /** ACCEPT ws-accept (PIC X, no position): GnuCOBOL shows the '_' prompt at line 1 column 1. */
    private void acceptAtCursorHome() {
        displayAt(1, 1, "_");
        displayAt(1, 1, "");
        out.flush();
        keyboard.get();
    }

    /** DISPLAY SPACES WITH BLANK SCREEN. */
    private void blankScreen() {
        out.print(Ansi.RESET + Ansi.CLEAR_SCREEN + " ");
        out.flush();
    }

    private void displayAt(int packedLineColumn, String text) {
        displayAt(packedLineColumn / 100, packedLineColumn % 100, text);
    }

    /**
     * DISPLAY ... AT / LINE COLUMN. As with GnuCOBOL, a position outside the screen (e.g. AT 2501 on
     * a 24 line terminal) does not move the cursor, so the text continues at the current position.
     */
    private void displayAt(int line, int column, String text) {
        if (line >= 1 && line <= screenLines && column >= 1 && column <= screenColumns) {
            out.print(Ansi.at(line, column));
        }
        out.print(text);
    }
}

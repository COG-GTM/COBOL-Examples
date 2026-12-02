package com.example.cobol.displaytest;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.cobol.common.Ansi;
import com.example.cobol.support.AnsiScreen;
import com.example.cobol.support.Golden;
import com.example.cobol.support.StdoutCapture;
import org.junit.jupiter.api.Test;

class DisplayTestTest {
    private static final String GOLDEN = "display_test_screen.txt";

    private static String output() {
        return StdoutCapture.run(() -> DisplayTest.main(new String[0]));
    }

    @Test
    void screenMatchesGolden() {
        assertEquals(Golden.snapshot("displaytest", GOLDEN, 0), AnsiScreen.render(output(), 24, 80));
    }

    @Test
    void screenAfterExitMatchesGolden() {
        // generate-golden.sh types Enter after the program has ended; the tty echoes it as CR LF
        // on the bottom line, which scrolls the screen up by one row.
        assertEquals(Golden.snapshot("displaytest", GOLDEN, 1), AnsiScreen.render(output() + "\r\n", 24, 80));
    }

    @Test
    void clausesMapToAnsiSequences() {
        String out = output();
        assertTrue(out.contains(Ansi.at(7, 5) + Ansi.ERASE_LINE + "hello world"), "WITH BLANK LINE");
        assertTrue(out.contains(Ansi.at(8, 5) + "hello world" + Ansi.ERASE_EOL), "WITH ERASE EOL");
        assertTrue(out.contains(Ansi.BELL), "WITH BELL");

        AnsiScreen screen = new AnsiScreen(24, 80).feed(out);
        assertEquals("33;46", screen.attributesAt(10, 5), "foreground 6 (brown) on background 3 (cyan)");
        assertEquals("", screen.attributesAt(9, 5));
    }
}

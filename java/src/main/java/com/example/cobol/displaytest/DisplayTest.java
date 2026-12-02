package com.example.cobol.displaytest;

import com.example.cobol.common.Ansi;
import java.io.PrintStream;

/**
 * Port of display_test/display-test.cbl: the screen-mode DISPLAY options (AT, LINE/COLUMN,
 * BLANK LINE, ERASE EOL, BELL, colours) written to System.out as ANSI escape sequences.
 */
public final class DisplayTest {
    static final String HELLO = "hello world";

    private DisplayTest() {
    }

    public static void main(String[] args) {
        run(System.out);
    }

    public static void run(PrintStream out) {
        StringBuilder screen = new StringBuilder();
        // The first screen-mode DISPLAY initialises the screen (ncurses initscr), which clears it.
        screen.append(Ansi.RESET).append(Ansi.CLEAR_SCREEN);

        // display "hello world" at 0505
        screen.append(Ansi.at(505)).append(HELLO);
        // display "hello world" line 06 column 05
        screen.append(Ansi.at(6, 5)).append(HELLO);
        // ... line 07 column 05 with blank line
        screen.append(Ansi.at(7, 5)).append(Ansi.ERASE_LINE).append(HELLO);
        // ... line 08 column 05 with erase eol
        screen.append(Ansi.at(8, 5)).append(HELLO).append(Ansi.ERASE_EOL);
        // ... line 09 column 05 with bell
        screen.append(Ansi.BELL).append(Ansi.at(9, 5)).append(HELLO);
        // ... background-color 03 foreground-color 06 at 1005
        screen.append(Ansi.at(1005)).append(Ansi.foreground(6)).append(Ansi.background(3)).append(HELLO)
                .append(Ansi.RESET);

        // goback: like ncurses endwin, leave the cursor on a cleared bottom line.
        screen.append(Ansi.at(999, 1)).append(Ansi.ERASE_EOL);
        out.print(screen);
        out.flush();
    }
}

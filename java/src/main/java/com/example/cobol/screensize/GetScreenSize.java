package com.example.cobol.screensize;

import com.example.cobol.common.Pic;
import com.googlecode.lanterna.TerminalSize;
import com.googlecode.lanterna.input.KeyStroke;
import com.googlecode.lanterna.input.KeyType;
import com.googlecode.lanterna.terminal.DefaultTerminalFactory;
import com.googlecode.lanterna.terminal.Terminal;
import java.io.IOException;

/**
 * Port of screen_size/get_screen_size.cbl. Screen mode (ncurses) is replaced by a Lanterna
 * {@link Terminal}; ACCEPT ... FROM LINES / COLUMNS and CALL "CBL_GET_SCR_SIZE" both read
 * {@link Terminal#getTerminalSize()}.
 */
public final class GetScreenSize {
    private static final int TIMES = 3;

    private final Terminal terminal;

    public GetScreenSize(Terminal terminal) {
        this.terminal = terminal;
    }

    public static void main(String[] args) throws IOException {
        try (Terminal terminal = new DefaultTerminalFactory().setForceTextTerminal(true).createTerminal()) {
            new GetScreenSize(terminal).run();
        }
    }

    /** ACCEPT ws-scr-lines-disp FROM LINES. */
    public int acceptFromLines() throws IOException {
        return terminal.getTerminalSize().getRows();
    }

    /** ACCEPT ws-scr-cols-disp FROM COLUMNS. */
    public int acceptFromColumns() throws IOException {
        return terminal.getTerminalSize().getColumns();
    }

    /** CALL "CBL_GET_SCR_SIZE" USING ws-scr-lines ws-scr-cols (both BINARY-CHAR UNSIGNED). */
    public ScreenDimensions cblGetScrSize() throws IOException {
        TerminalSize size = terminal.getTerminalSize();
        return new ScreenDimensions(size.getRows() & 0xFF, size.getColumns() & 0xFF);
    }

    public void run() throws IOException {
        blankScreen();
        displayAt(1, 1, "Using 'ACCEPT ... FROM LINES' and 'ACCEPT ... FROM COLUMNS' to get screen size:");
        for (int i = 0; i < TIMES; i++) {
            int lines = acceptFromLines();
            int cols = acceptFromColumns();
            displayScreenSize(lines, cols);
        }

        blankScreen();
        displayAt(1, 1, "Using 'CBL_GET_SCR_SIZE' to get screen size:");
        for (int i = 0; i < TIMES; i++) {
            ScreenDimensions size = cblGetScrSize();
            displayScreenSize(size.lines(), size.columns());
        }

        displayAt(9, 1, "Done.");
        // stop run: like ncurses endwin, leave the cursor on the bottom line.
        terminal.setCursorPosition(0, terminal.getTerminalSize().getRows() - 1);
        terminal.flush();
    }

    private void displayScreenSize(int lines, int cols) throws IOException {
        displayAt(2, 1, "-------------------------------------------------" + "------------");
        displayAt(3, 1, "Current screen size: ");
        displayAt(4, 1, "Columns: " + Pic.zeroSuppressed(cols, 3));
        displayAt(5, 1, "  Lines: " + Pic.zeroSuppressed(lines, 3));
        displayAt(7, 1, "Resize and press enter to continue");
        acceptOmitted();
    }

    /** DISPLAY SPACE BLANK SCREEN. */
    private void blankScreen() throws IOException {
        terminal.resetColorAndSGR();
        terminal.clearScreen();
        terminal.setCursorPosition(0, 0);
        terminal.flush();
    }

    private void displayAt(int line, int column, String text) throws IOException {
        terminal.setCursorPosition(column - 1, line - 1);
        terminal.putString(text);
        terminal.flush();
    }

    /** ACCEPT OMITTED: waits for Enter (or end of input); other keys are ignored. */
    private void acceptOmitted() throws IOException {
        while (true) {
            KeyStroke key = terminal.readInput();
            if (key == null || key.getKeyType() == KeyType.Enter || key.getKeyType() == KeyType.EOF) {
                return;
            }
        }
    }

    /** The two BINARY-CHAR UNSIGNED values returned by CBL_GET_SCR_SIZE. */
    public record ScreenDimensions(int lines, int columns) {
    }
}

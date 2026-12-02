package com.example.cobol.common;

import com.googlecode.lanterna.TerminalSize;
import com.googlecode.lanterna.terminal.DefaultTerminalFactory;
import com.googlecode.lanterna.terminal.Terminal;

/** Terminal dimensions (ACCEPT ... FROM LINES / COLUMNS, CBL_GET_SCR_SIZE). */
public record ScreenSize(int lines, int columns) {

    /** Queries the attached terminal through Lanterna; falls back to 24x80 when there is none. */
    public static ScreenSize current() {
        try (Terminal terminal = new DefaultTerminalFactory().setForceTextTerminal(true).createTerminal()) {
            TerminalSize size = terminal.getTerminalSize();
            return new ScreenSize(size.getRows(), size.getColumns());
        } catch (Exception e) {
            return new ScreenSize(24, 80);
        }
    }
}

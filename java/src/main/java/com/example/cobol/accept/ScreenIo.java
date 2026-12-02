package com.example.cobol.accept;

import com.example.cobol.common.Ansi;
import com.example.cobol.common.Cobol;
import com.example.cobol.common.ConsoleInput;
import com.example.cobol.common.Pic;
import java.io.BufferedReader;
import java.io.Console;
import java.io.IOException;
import java.io.PrintStream;
import java.io.UncheckedIOException;
import java.time.Duration;
import java.util.Locale;
import java.util.Optional;

/**
 * Line-mode and screen-mode console I/O for the ACCEPT examples.
 *
 * <p>Screen mode (GnuCOBOL's ncurses mode, entered by the first {@code DISPLAY/ACCEPT ... AT}) is
 * written as ANSI sequences: the screen is cleared on entry, {@code AT llcc} positions the cursor,
 * and on exit the cursor is left on the bottom line as ncurses {@code endwin()} does. Input is read
 * a line at a time; after each field ACCEPT the field is redrawn the way curses shows it (the typed
 * text, {@code *} for SECURE, nothing for NO-ECHO, upper case for UPPER), so the screen looks the
 * same whether or not the terminal echoed the keystrokes.
 */
final class ScreenIo {
    /** Row beyond any real terminal; terminals clamp it to the bottom line. */
    private static final int BOTTOM_LINE = 999;
    private static final int BACKSPACE = 0x08;
    private static final int DELETE = 0x7f;

    private final BufferedReader reader;
    private final ConsoleInput input;
    private final PrintStream out;
    private final boolean terminal;
    private boolean screenMode;

    ScreenIo(BufferedReader reader, Console console, PrintStream out) {
        this.reader = reader;
        this.input = new ConsoleInput(reader, console);
        this.out = out;
        this.terminal = console != null;
    }

    /** Reads System.in and writes System.out, using the system console for SECURE / NO-ECHO input. */
    static ScreenIo system() {
        Console console = Boolean.getBoolean(ConsoleInput.DISABLE_CONSOLE_PROPERTY) ? null : System.console();
        return new ScreenIo(Cobol.stdin(), console, System.out);
    }

    PrintStream out() {
        return out;
    }

    /** Line-mode ACCEPT (also ACCEPT FROM CONSOLE). */
    String acceptLine() {
        return input.readLine();
    }

    /** ACCEPT OMITTED: waits for a line and discards it. */
    void acceptOmitted() {
        input.readLine();
    }

    /** DISPLAY text AT line/column. */
    void displayAt(int line, int column, String text) {
        enterScreenMode();
        out.print(Ansi.at(line, column) + text);
        out.flush();
    }

    /** ACCEPT field AT line/column. */
    String accept(int line, int column, int size) {
        moveTo(line, column);
        return echo(line, column, size, input.readLine());
    }

    /** ACCEPT field TIMEOUT t AT line/column: spaces when no line is entered in time. */
    String acceptWithTimeout(int line, int column, int size, Duration timeout) {
        moveTo(line, column);
        return echo(line, column, size, input.readLine(timeout).orElse(""));
    }

    /**
     * ACCEPT field AUTO-SKIP AT line/column: input ends with Enter or as soon as the field is full.
     * On a terminal, input is read a character at a time while the field is active; otherwise, when
     * the field filled up and the input still holds the Enter that followed, that Enter is consumed.
     */
    String acceptAutoSkip(int line, int column, int size) {
        moveTo(line, column);
        StringBuilder value = new StringBuilder();
        Optional<TerminalMode> characterMode = terminal ? TerminalMode.characterMode() : Optional.empty();
        try {
            int c;
            while (value.length() < size && (c = reader.read()) >= 0) {
                if (c == '\n') {
                    break;
                }
                if (c == '\r') {
                    skipIfNext('\n');
                    break;
                }
                if (c == BACKSPACE || c == DELETE) {
                    if (value.length() > 0) {
                        value.setLength(value.offsetByCodePoints(value.length(), -1));
                    }
                    redrawField(line, column, size, value);
                    continue;
                }
                value.append((char) c);
            }
            if (characterMode.isEmpty() && value.length() == size && reader.ready()) {
                skipLineEnd();
            }
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        } finally {
            characterMode.ifPresent(TerminalMode::restore);
        }
        return echo(line, column, size, value.toString());
    }

    /** ACCEPT field NO-ECHO AT line/column: nothing is shown while typing. */
    String acceptNoEcho(int line, int column, int size) {
        moveTo(line, column);
        return Pic.x(input.readPassword(), size);
    }

    /** ACCEPT field SECURE AT line/column: an asterisk is shown for each character typed. */
    String acceptSecure(int line, int column, int size) {
        moveTo(line, column);
        String value = Pic.x(input.readPassword(), size);
        displayAt(line, column, "*".repeat(value.stripTrailing().length()));
        return value;
    }

    /** ACCEPT field UPPER AT line/column: input is converted to upper case. */
    String acceptUpper(int line, int column, int size) {
        moveTo(line, column);
        return echo(line, column, size, input.readLine().toUpperCase(Locale.ROOT));
    }

    /** Leaves screen mode (STOP RUN / GOBACK of the main program). */
    void close() {
        if (screenMode) {
            out.print(Ansi.at(BOTTOM_LINE, 1));
            screenMode = false;
        }
        out.flush();
    }

    private void enterScreenMode() {
        if (!screenMode) {
            out.print(Ansi.CLEAR_SCREEN);
            screenMode = true;
        }
    }

    private void moveTo(int line, int column) {
        displayAt(line, column, "");
    }

    private String echo(int line, int column, int size, String typed) {
        String value = Pic.x(typed, size);
        displayAt(line, column, value.stripTrailing());
        return value;
    }

    /** Clears the field (and any echoed control characters) and redraws the text typed so far. */
    private void redrawField(int line, int column, int size, CharSequence value) {
        out.print(Ansi.at(line, column) + " ".repeat(size + 2) + Ansi.at(line, column) + value);
        out.flush();
    }

    private void skipLineEnd() throws IOException {
        reader.mark(1);
        int c = reader.read();
        if (c == '\r') {
            skipIfNext('\n');
        } else if (c != '\n') {
            reader.reset();
        }
    }

    private void skipIfNext(char expected) throws IOException {
        reader.mark(1);
        if (reader.read() != expected) {
            reader.reset();
        }
    }
}

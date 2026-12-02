package com.example.cobol.common;

import java.io.BufferedReader;
import java.io.Console;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.time.Duration;
import java.util.Optional;

/**
 * Keyboard input for the screen-mode ACCEPT variants: plain lines (Scanner-style), lines with a
 * TIMEOUT, and secure / no-echo input via {@link Console#readPassword()} when a console is attached.
 */
public final class ConsoleInput {
    /** Set to true (e.g. by tests) to never use {@link System#console()}. */
    public static final String DISABLE_CONSOLE_PROPERTY = "cobol.console.disabled";

    private final BufferedReader reader;
    private final Console console;

    public ConsoleInput(BufferedReader reader, Console console) {
        this.reader = reader;
        this.console = console;
    }

    /** Reads from System.in, using the system console for passwords when one is available. */
    public static ConsoleInput system() {
        Console console = Boolean.getBoolean(DISABLE_CONSOLE_PROPERTY) ? null : System.console();
        return new ConsoleInput(Cobol.stdin(), console);
    }

    /** ACCEPT: one line, empty at end of input. */
    public String readLine() {
        return Cobol.accept(reader);
    }

    /** ACCEPT ... TIMEOUT n: the line typed before the timeout, or empty if none was completed. */
    public Optional<String> readLine(Duration timeout) {
        long deadline = System.nanoTime() + timeout.toNanos();
        try {
            while (!reader.ready()) {
                if (System.nanoTime() >= deadline) {
                    return Optional.empty();
                }
                Thread.sleep(20);
            }
            return Optional.of(readLine());
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return Optional.empty();
        }
    }

    /** ACCEPT ... SECURE / NO-ECHO: input is not echoed when a console is attached. */
    public String readPassword() {
        if (console != null) {
            char[] password = console.readPassword();
            return password == null ? "" : new String(password);
        }
        return readLine();
    }
}

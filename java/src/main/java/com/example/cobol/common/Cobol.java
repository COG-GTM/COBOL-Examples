package com.example.cobol.common;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.PrintStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;

/** Console helpers mirroring line-mode DISPLAY / ACCEPT. */
public final class Cobol {
    private Cobol() {
    }

    public static BufferedReader stdin() {
        return new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8));
    }

    /** DISPLAY item item ... : items are concatenated and a newline is written. */
    public static void display(PrintStream out, String... items) {
        out.print(String.join("", items) + "\n");
        out.flush();
    }

    /** DISPLAY ... WITH NO ADVANCING. */
    public static void displayNoAdvancing(PrintStream out, String text) {
        out.print(text);
        out.flush();
    }

    /** ACCEPT from the console: one line, or spaces (empty) at end of input. */
    public static String accept(BufferedReader in) {
        try {
            String line = in.readLine();
            return line == null ? "" : line;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /** FUNCTION TRIM: removes leading and trailing spaces. */
    public static String trim(String value) {
        return value.strip();
    }
}

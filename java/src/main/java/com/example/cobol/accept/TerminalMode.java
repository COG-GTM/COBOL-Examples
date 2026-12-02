package com.example.cobol.accept;

import java.io.File;
import java.io.IOException;

/**
 * Switches an attached Unix terminal between line-buffered (canonical) and character-at-a-time
 * input via {@code stty}, so AUTO-SKIP can end a field as soon as it is full, as curses does.
 * Does nothing when there is no terminal or {@code stty} is unavailable.
 */
final class TerminalMode {
    private static final File TTY = new File("/dev/tty");

    private TerminalMode() {
    }

    /** Character-at-a-time input; returns true if the terminal mode was changed. */
    static boolean characterMode() {
        return stty("-icanon", "min", "1");
    }

    /** Back to line-buffered input. */
    static void lineMode() {
        stty("icanon");
    }

    private static boolean stty(String... args) {
        if (!TTY.exists()) {
            return false;
        }
        String[] command = new String[args.length + 1];
        command[0] = "stty";
        System.arraycopy(args, 0, command, 1, args.length);
        try {
            Process p = new ProcessBuilder(command).redirectInput(TTY).redirectErrorStream(true)
                    .redirectOutput(ProcessBuilder.Redirect.DISCARD).start();
            return p.waitFor() == 0;
        } catch (IOException e) {
            return false;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        }
    }
}

package com.example.cobol.accept;

import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;

/**
 * Switches an attached Unix terminal between line-buffered (canonical) and character-at-a-time
 * input via {@code stty}, so AUTO-SKIP can end a field as soon as it is full, as curses does. The
 * previous settings are saved and restored (also on exit, e.g. Ctrl+C). Does nothing when there
 * is no terminal or no {@code stty} in /bin or /usr/bin.
 */
final class TerminalMode {
    private static final File TTY = new File("/dev/tty");
    private static final Optional<String> STTY = List.of("/bin/stty", "/usr/bin/stty").stream()
            .filter(p -> new File(p).canExecute()).findFirst();

    private final String saved;
    private final Thread restoreOnExit;

    private TerminalMode(String saved) {
        this.saved = saved;
        this.restoreOnExit = new Thread(() -> stty(saved));
    }

    /** Character-at-a-time input, or empty if the terminal mode could not be changed. */
    static Optional<TerminalMode> characterMode() {
        Optional<String> saved = stty("-g").map(String::strip).filter(s -> !s.isEmpty());
        if (saved.isEmpty() || stty("-icanon", "min", "1").isEmpty()) {
            return Optional.empty();
        }
        TerminalMode mode = new TerminalMode(saved.get());
        Runtime.getRuntime().addShutdownHook(mode.restoreOnExit);
        return Optional.of(mode);
    }

    /** Restores the settings saved by {@link #characterMode()}. */
    void restore() {
        stty(saved);
        try {
            Runtime.getRuntime().removeShutdownHook(restoreOnExit);
        } catch (IllegalStateException e) {
            // JVM already shutting down; the hook restores the terminal.
        }
    }

    /** Runs stty on the controlling terminal; its output if it succeeded. */
    private static Optional<String> stty(String... args) {
        if (STTY.isEmpty() || !TTY.exists()) {
            return Optional.empty();
        }
        String[] command = new String[args.length + 1];
        command[0] = STTY.get();
        System.arraycopy(args, 0, command, 1, args.length);
        try {
            Process p = new ProcessBuilder(command).redirectInput(TTY)
                    .redirectError(ProcessBuilder.Redirect.DISCARD).start();
            String out = new String(p.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
            return p.waitFor() == 0 ? Optional.of(out) : Optional.empty();
        } catch (IOException e) {
            return Optional.empty();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return Optional.empty();
        }
    }
}

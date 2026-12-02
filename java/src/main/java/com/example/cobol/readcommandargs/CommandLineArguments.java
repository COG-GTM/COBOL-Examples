package com.example.cobol.readcommandargs;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * The GnuCOBOL runtime's view of the command line: {@code ACCEPT ... FROM COMMAND-LINE},
 * {@code ACCEPT ... FROM ARGUMENT-NUMBER}, {@code DISPLAY ... UPON ARGUMENT-NUMBER} and
 * {@code ACCEPT ... FROM ARGUMENT-VALUE}.
 *
 * <p>Like libcob's {@code cob_argv}, index 0 is the program name and the user arguments start at
 * index 1. The "current argument" pointer starts at 1 and advances after each ARGUMENT-VALUE.
 */
public final class CommandLineArguments {
    private final List<String> argv = new ArrayList<>();
    private int current = 1;

    public CommandLineArguments(String programName, String... args) {
        argv.add(programName);
        argv.addAll(List.of(args));
    }

    /** ACCEPT FROM COMMAND-LINE: the arguments joined by single spaces (a space when there are none). */
    public String commandLine() {
        return count() == 0 ? " " : String.join(" ", argv.subList(1, argv.size()));
    }

    /** ACCEPT FROM ARGUMENT-NUMBER: the number of arguments, excluding the program name. */
    public int count() {
        return argv.size() - 1;
    }

    /**
     * DISPLAY n UPON ARGUMENT-NUMBER: selects the argument returned by the next ARGUMENT-VALUE.
     * Returns false (EC-IMP-DISPLAY in COBOL, pointer unchanged) when n is out of range.
     */
    public boolean selectArgument(int n) {
        if (n < 0 || n >= argv.size()) {
            return false;
        }
        current = n;
        return true;
    }

    /**
     * ACCEPT FROM ARGUMENT-VALUE: the current argument, then advances the pointer. Empty (EC-IMP-ACCEPT
     * in COBOL, receiving field unchanged) when there are no more arguments.
     */
    public Optional<String> nextValue() {
        if (current >= argv.size()) {
            return Optional.empty();
        }
        return Optional.of(argv.get(current++));
    }
}

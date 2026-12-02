package com.example.cobol.accept;

import com.example.cobol.common.Cobol;
import com.example.cobol.common.Pic;
import java.time.Duration;

/** Port of accept.cbl: the ACCEPT variants (plain, OMITTED, TIMEOUT, AUTO-SKIP, NO-ECHO, UPPER). */
public final class AcceptExample {
    private static final int INPUT_LENGTH = 16;

    private final ScreenIo io;
    private final Duration timeoutUnit;

    /**
     * @param timeoutUnit length of one TIMEOUT unit: see {@link #timeoutUnit(String)}
     */
    AcceptExample(ScreenIo io, Duration timeoutUnit) {
        this.io = io;
        this.timeoutUnit = timeoutUnit;
    }

    public static void main(String[] args) {
        new AcceptExample(ScreenIo.system(), timeoutUnit(System.getenv("COB_TIMEOUT_SCALE"))).run();
    }

    /** COB_TIMEOUT_SCALE: 0 (default) = 1000 ms, 1 = 100 ms, 2 = 10 ms, 3 = 1 ms per TIMEOUT unit. */
    static Duration timeoutUnit(String scale) {
        String s = scale == null ? "" : scale.strip();
        return switch (s) {
            case "1" -> Duration.ofMillis(100);
            case "2" -> Duration.ofMillis(10);
            case "3" -> Duration.ofMillis(1);
            default -> Duration.ofSeconds(1);
        };
    }

    void run() {
        Cobol.displayNoAdvancing(io.out(), "Simple accept. Enter a value: ");
        String wsInput = Pic.x(io.acceptLine(), INPUT_LENGTH);
        Cobol.display(io.out(), "You entered: ", wsInput);

        Cobol.display(io.out(), "Press any key to enter screen mode.");
        io.acceptOmitted();

        io.displayAt(1, 1, "Enter value or wait 3 seconds: ");
        wsInput = io.acceptWithTimeout(1, 32, INPUT_LENGTH, timeoutUnit.multipliedBy(3));
        io.displayAt(2, 1, "You entered: ");
        io.displayAt(2, 14, wsInput);

        io.displayAt(3, 1, "Enter 16 chars to auto skip: ");
        wsInput = io.acceptAutoSkip(3, 30, INPUT_LENGTH);
        io.displayAt(4, 1, "You entered: ");
        io.displayAt(4, 14, wsInput);

        io.displayAt(5, 1, "Enter a value (no echo): ");
        wsInput = io.acceptNoEcho(5, 26, INPUT_LENGTH);
        io.displayAt(6, 1, "You entered: ");
        io.displayAt(6, 14, wsInput);

        io.displayAt(7, 1, "Enter a value: ");
        wsInput = io.acceptUpper(7, 16, INPUT_LENGTH);
        io.displayAt(8, 1, "You entered: ");
        io.displayAt(8, 14, wsInput);

        io.close();
    }
}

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
     * @param timeoutUnit length of one TIMEOUT unit: 1 second by default, like GnuCOBOL's
     *     COB_TIMEOUT_SCALE default
     */
    AcceptExample(ScreenIo io, Duration timeoutUnit) {
        this.io = io;
        this.timeoutUnit = timeoutUnit;
    }

    public static void main(String[] args) {
        new AcceptExample(ScreenIo.system(), Duration.ofSeconds(1)).run();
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

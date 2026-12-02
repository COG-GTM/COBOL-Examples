package com.example.cobol.accept;

/** Port of accept-secure.cbl: ACCEPT ... SECURE shows asterisks while the password is typed. */
public final class AcceptSecure {
    private static final int PASSWORD_LENGTH = 16;

    private AcceptSecure() {
    }

    public static void main(String[] args) {
        run(ScreenIo.system());
    }

    static void run(ScreenIo io) {
        io.displayAt(1, 1, "Enter password: ");
        String wsPassword = io.acceptSecure(1, 17, PASSWORD_LENGTH);
        io.displayAt(2, 4, "You entered: ");
        io.displayAt(2, 17, wsPassword);
        io.close();
    }
}

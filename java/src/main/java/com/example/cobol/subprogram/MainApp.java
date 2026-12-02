package com.example.cobol.subprogram;

import com.example.cobol.common.Cobol;
import java.io.BufferedReader;
import java.io.PrintStream;

/** Port of sub_program/main_app.cbl ("main-app"). */
public final class MainApp {
    private final BufferedReader in;
    private final PrintStream out;
    private final PicX wsItem1 = new PicX(10);
    private final PicX wsItem2 = new PicX(10);
    private SubApp subApp;

    public MainApp(BufferedReader in, PrintStream out) {
        this.in = in;
        this.out = out;
    }

    public static void main(String[] args) {
        new MainApp(Cobol.stdin(), System.out).run();
    }

    /** One run unit: like STOP RUN, the end of a run unloads sub-app, so each run starts it fresh. */
    public void run() {
        subApp = null;
        Cobol.display(out, " ");
        Cobol.displayNoAdvancing(out, "Enter value for #1: ");
        wsItem1.set(Cobol.accept(in));
        Cobol.displayNoAdvancing(out, "Enter value for #2: ");
        wsItem2.set(Cobol.accept(in));

        displayMessage();

        Cobol.display(out, "Calling sub program by content:");
        callSubApp(wsItem1.copy(), wsItem2.copy());
        displayMessage();

        Cobol.display(out, "Second call of sub program should retain WS values.");
        Cobol.display(out, "Calling sub program by reference:");
        callSubApp(wsItem1, wsItem2);
        displayMessage();

        Cobol.display(out, "Cancelling sub program");
        cancelSubApp();
        Cobol.display(out, "Calling sub program. WS values should be reset:");
        callSubApp(wsItem1, wsItem2);
        displayMessage();
    }

    /** CALL "sub-app": the program is loaded (WORKING-STORAGE initialised) on first call only. */
    private void callSubApp(PicX item1, PicX item2) {
        if (subApp == null) {
            subApp = new SubApp(out);
        }
        subApp.call(item1, item2);
    }

    /** CANCEL "sub-app": the next CALL gets a fresh WORKING-STORAGE. */
    private void cancelSubApp() {
        subApp = null;
    }

    private void displayMessage() {
        Cobol.display(out, " ");
        Cobol.display(out, "-----------------------------------------------");
        Cobol.display(out, "Main app: ", wsItem1.get() + wsItem2.get());
    }
}

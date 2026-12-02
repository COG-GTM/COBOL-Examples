package com.example.cobol.mouse;

import com.googlecode.lanterna.SGR;
import com.googlecode.lanterna.TerminalPosition;
import com.googlecode.lanterna.TextColor;
import com.googlecode.lanterna.input.KeyStroke;
import com.googlecode.lanterna.input.KeyType;
import com.googlecode.lanterna.input.MouseAction;
import com.googlecode.lanterna.terminal.DefaultTerminalFactory;
import com.googlecode.lanterna.terminal.MouseCaptureMode;
import com.googlecode.lanterna.terminal.Terminal;
import java.io.IOException;

/**
 * Port of mouse/mouse_example.cbl, a small paint program. GnuCOBOL's ncurses mouse support
 * (COB_MOUSE_FLAGS, CURSOR IS, CRT STATUS) is replaced by Lanterna mouse capture: left button down
 * starts drawing, mouse moves while it is down paint the cell under the pointer, number keys pick
 * the colour, Esc exits and Q stops the run.
 */
public final class MouseExample {
    /** ACCEPT ... TIMEOUT AFTER 50 with COB_TIMEOUT_SCALE=3 (milliseconds). */
    static final long TIMEOUT_MILLIS = 50;
    static final int LEFT_BUTTON = 1;

    /** COBOL colours 0-7: black, blue, green, cyan, red, magenta, brown, white. */
    static final TextColor.ANSI[] COLORS = {
        TextColor.ANSI.BLACK, TextColor.ANSI.BLUE, TextColor.ANSI.GREEN, TextColor.ANSI.CYAN,
        TextColor.ANSI.RED, TextColor.ANSI.MAGENTA, TextColor.ANSI.YELLOW, TextColor.ANSI.WHITE,
    };

    static final String HELP = "Esc to exit. Number keys to change cursor draw color"
            + ". Left mouse down to draw current color.";

    private final Terminal terminal;
    private int drawColor;
    private boolean mouseClicked;
    private boolean exit;
    /** CURSOR IS ws-cursor-position: 1-based line/column of the last mouse event, null until one. */
    private TerminalPosition cursor;

    public MouseExample(Terminal terminal) {
        this.terminal = terminal;
    }

    public static void main(String[] args) throws IOException {
        try (Terminal terminal = new DefaultTerminalFactory().setForceTextTerminal(true)
                .setMouseCaptureMode(MouseCaptureMode.CLICK_RELEASE_DRAG_MOVE).createTerminal()) {
            terminal.enterPrivateMode();
            try {
                new MouseExample(terminal).run();
            } finally {
                terminal.exitPrivateMode();
            }
        }
    }

    public int drawColor() {
        return drawColor;
    }

    public void run() throws IOException {
        drawColor = 1;
        terminal.clearScreen(); // screen mode starts on a cleared screen
        displayAt(19, 1, "Current Draw color:");
        terminal.setForegroundColor(TextColor.ANSI.WHITE);
        terminal.enableSGR(SGR.BOLD);
        terminal.setBackgroundColor(TextColor.ANSI.BLUE);
        displayAt(20, 1, HELP);
        terminal.resetColorAndSGR();

        while (!exit) {
            paint(19, 21);

            KeyStroke key = acceptWithTimeout();
            if (key != null && key.getKeyType() == KeyType.Character) {
                char input = Character.toUpperCase(key.getCharacter());
                if (input == 'Q') {
                    return; // stop run
                }
                if (input >= '0' && input <= '9') {
                    drawColor = Math.min(input - '0', 7);
                }
            }

            handleCrtStatus(key);

            if (cursor != null && cursor.getRow() < 19 && cursor.getColumn() <= 80 && mouseClicked) {
                paint(cursor.getRow(), cursor.getColumn());
            }
        }
    }

    /** EVALUATE ws-crt-status: Esc, left button pressed / released; mouse events also set CURSOR. */
    private void handleCrtStatus(KeyStroke key) {
        if (key == null) {
            return;
        }
        if (key.getKeyType() == KeyType.Escape || key.getKeyType() == KeyType.EOF) {
            exit = true;
        } else if (key instanceof MouseAction mouse) {
            cursor = new TerminalPosition(mouse.getPosition().getColumn() + 1, mouse.getPosition().getRow() + 1);
            if (mouse.isMouseDown() && mouse.getButton() == LEFT_BUTTON) {
                mouseClicked = true;
            } else if (mouse.isMouseUp() && mouse.getButton() <= LEFT_BUTTON) {
                mouseClicked = false;
            }
        }
    }

    /** ACCEPT ws-kb-input WITH AUTO-SKIP NO-ECHO TIMEOUT AFTER 50: one key or mouse event, or null. */
    private KeyStroke acceptWithTimeout() throws IOException {
        long deadline = System.nanoTime() + TIMEOUT_MILLIS * 1_000_000;
        while (true) {
            KeyStroke key = terminal.pollInput();
            if (key != null || System.nanoTime() >= deadline) {
                return key;
            }
            try {
                Thread.sleep(5);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                exit = true;
                return null;
            }
        }
    }

    /** DISPLAY " " BACKGROUND-COLOR ws-draw-color AT line/column. */
    private void paint(int line, int column) throws IOException {
        terminal.setBackgroundColor(COLORS[drawColor]);
        displayAt(line, column, " ");
        terminal.resetColorAndSGR();
        terminal.flush();
    }

    private void displayAt(int line, int column, String text) throws IOException {
        terminal.setCursorPosition(column - 1, line - 1);
        terminal.putString(text);
    }
}

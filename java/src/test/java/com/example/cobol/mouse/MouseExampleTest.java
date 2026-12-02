package com.example.cobol.mouse;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTimeoutPreemptively;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.cobol.support.LanternaScreens;
import com.googlecode.lanterna.SGR;
import com.googlecode.lanterna.TerminalPosition;
import com.googlecode.lanterna.TerminalSize;
import com.googlecode.lanterna.TextCharacter;
import com.googlecode.lanterna.TextColor;
import com.googlecode.lanterna.input.KeyStroke;
import com.googlecode.lanterna.input.KeyType;
import com.googlecode.lanterna.input.MouseAction;
import com.googlecode.lanterna.input.MouseActionType;
import com.googlecode.lanterna.terminal.virtual.DefaultVirtualTerminal;
import java.time.Duration;
import org.junit.jupiter.api.Test;

class MouseExampleTest {
    private final DefaultVirtualTerminal terminal = new DefaultVirtualTerminal(new TerminalSize(80, 24));

    private void mouse(MouseActionType type, int button, int line, int column) {
        terminal.addInput(new MouseAction(type, button, new TerminalPosition(column - 1, line - 1)));
    }

    private void key(char c) {
        terminal.addInput(new KeyStroke(c, false, false));
    }

    private void escape() {
        terminal.addInput(new KeyStroke(KeyType.Escape));
    }

    private MouseExample run() {
        MouseExample program = new MouseExample(terminal);
        assertTimeoutPreemptively(Duration.ofSeconds(10), program::run);
        return program;
    }

    private TextColor background(int line, int column) {
        return terminal.getCharacter(column - 1, line - 1).getBackgroundColor();
    }

    @Test
    void drawsTheStatusLinesAndColorIndicator() {
        escape();
        run();

        String[] screen = LanternaScreens.text(terminal).split("\n");
        assertEquals("Current Draw color:", screen[18]);
        assertEquals(MouseExample.HELP.substring(0, 80), screen[19]);
        assertEquals(MouseExample.HELP.substring(80), screen[20]);
        TextCharacter help = terminal.getCharacter(0, 19);
        assertEquals(TextColor.ANSI.WHITE, help.getForegroundColor());
        assertEquals(TextColor.ANSI.BLUE, help.getBackgroundColor());
        assertTrue(help.getModifiers().contains(SGR.BOLD), "HIGHLIGHT");
        assertEquals(TextColor.ANSI.BLUE, background(19, 21), "initial draw color 1");
    }

    @Test
    void leftDragPaintsWithTheCurrentColor() {
        mouse(MouseActionType.CLICK_DOWN, 1, 2, 4);
        mouse(MouseActionType.DRAG, 1, 2, 5);
        mouse(MouseActionType.DRAG, 1, 3, 6);
        mouse(MouseActionType.CLICK_RELEASE, 1, 3, 6);
        mouse(MouseActionType.MOVE, 0, 3, 7);
        key('2');
        mouse(MouseActionType.CLICK_DOWN, 1, 5, 10);
        mouse(MouseActionType.DRAG, 1, 5, 11);
        mouse(MouseActionType.CLICK_RELEASE, 0, 5, 11); // terminals report releases as button 0
        mouse(MouseActionType.MOVE, 0, 5, 12);
        escape();
        MouseExample program = run();

        assertEquals(TextColor.ANSI.BLUE, background(2, 4));
        assertEquals(TextColor.ANSI.BLUE, background(2, 5));
        assertEquals(TextColor.ANSI.BLUE, background(3, 6));
        assertEquals(TextColor.ANSI.DEFAULT, background(3, 7), "move without button does not paint");
        assertEquals(TextColor.ANSI.GREEN, background(5, 10));
        assertEquals(TextColor.ANSI.GREEN, background(5, 11));
        assertEquals(TextColor.ANSI.DEFAULT, background(5, 12), "button 0 release stops painting");
        assertEquals(TextColor.ANSI.GREEN, background(19, 21), "indicator shows color 2");
        assertEquals(2, program.drawColor());
    }

    @Test
    void numberKeysAboveSevenSelectWhite() {
        key('9');
        mouse(MouseActionType.CLICK_DOWN, 1, 1, 1);
        escape();
        MouseExample program = run();

        assertEquals(7, program.drawColor());
        assertEquals(TextColor.ANSI.WHITE, background(1, 1));
        assertEquals(TextColor.ANSI.WHITE, background(19, 21));
    }

    @Test
    void onlyTheLeftButtonAboveLineNineteenDraws() {
        mouse(MouseActionType.CLICK_DOWN, 3, 4, 4);
        mouse(MouseActionType.DRAG, 3, 4, 5);
        mouse(MouseActionType.CLICK_RELEASE, 3, 4, 5);
        mouse(MouseActionType.CLICK_DOWN, 1, 19, 30);
        mouse(MouseActionType.DRAG, 1, 18, 30);
        escape();
        run();

        assertEquals(TextColor.ANSI.DEFAULT, background(4, 4), "right button");
        assertEquals(TextColor.ANSI.DEFAULT, background(4, 5), "right button drag");
        assertEquals(TextColor.ANSI.DEFAULT, background(19, 30), "status line is protected");
        assertEquals(TextColor.ANSI.BLUE, background(18, 30));
    }

    @Test
    void lowerCaseQStopsTheRunImmediately() {
        mouse(MouseActionType.CLICK_DOWN, 1, 2, 2);
        key('q');
        mouse(MouseActionType.CLICK_DOWN, 1, 3, 3);
        run();

        assertEquals(TextColor.ANSI.BLUE, background(2, 2));
        assertEquals(TextColor.ANSI.DEFAULT, background(3, 3), "events after Q are not processed");
    }
}

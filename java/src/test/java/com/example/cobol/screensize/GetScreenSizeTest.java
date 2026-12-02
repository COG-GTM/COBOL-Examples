package com.example.cobol.screensize;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.example.cobol.support.Golden;
import com.example.cobol.support.LanternaScreens;
import com.googlecode.lanterna.TerminalSize;
import com.googlecode.lanterna.input.KeyStroke;
import com.googlecode.lanterna.input.KeyType;
import com.googlecode.lanterna.terminal.virtual.DefaultVirtualTerminal;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

class GetScreenSizeTest {
    private static final String GOLDEN = "screen_size_80x24.txt";

    /** Virtual terminal that records the screen each time the program waits for a key. */
    private static class RecordingTerminal extends DefaultVirtualTerminal {
        final List<String> screensAtAccept = new ArrayList<>();

        RecordingTerminal(int columns, int rows, int enters) {
            super(new TerminalSize(columns, rows));
            for (int i = 0; i < enters; i++) {
                addInput(new KeyStroke(KeyType.Enter));
            }
        }

        @Override
        public synchronized KeyStroke readInput() {
            screensAtAccept.add(LanternaScreens.text(this));
            return super.readInput();
        }
    }

    @Test
    void screensMatchGolden() throws Exception {
        RecordingTerminal terminal = new RecordingTerminal(80, 24, 6);
        new GetScreenSize(terminal).run();

        // generate-golden.sh snapshots before the 1st and the 4th Enter, and after the program ends.
        assertEquals(6, terminal.screensAtAccept.size());
        assertEquals(Golden.snapshot("screensize", GOLDEN, 0), terminal.screensAtAccept.get(0));
        assertEquals(Golden.snapshot("screensize", GOLDEN, 1), terminal.screensAtAccept.get(3));
        assertEquals(Golden.snapshot("screensize", GOLDEN, 2), LanternaScreens.text(terminal));
    }

    @Test
    void sizeIsReadAgainAfterEachResize() throws Exception {
        RecordingTerminal terminal = new RecordingTerminal(80, 24, 0) {
            private int accepts;

            @Override
            public synchronized KeyStroke readInput() {
                super.screensAtAccept.add(LanternaScreens.text(this));
                accepts++;
                setTerminalSize(new TerminalSize(80 + accepts * 19, 24 + accepts * 9));
                return new KeyStroke(KeyType.Enter);
            }
        };
        new GetScreenSize(terminal).run();

        assertEquals(List.of(
                "Columns:  80\n  Lines:  24",
                "Columns:  99\n  Lines:  33",
                "Columns: 118\n  Lines:  42",
                "Columns: 137\n  Lines:  51",
                "Columns: 156\n  Lines:  60",
                "Columns: 175\n  Lines:  69"),
                terminal.screensAtAccept.stream().map(s -> s.split("\n", 6)[3] + "\n" + s.split("\n", 6)[4]).toList());
    }

    @Test
    void cblGetScrSizeReturnsUnsignedBytes() throws Exception {
        DefaultVirtualTerminal terminal = new DefaultVirtualTerminal(new TerminalSize(300, 50));
        GetScreenSize program = new GetScreenSize(terminal);

        assertEquals(new GetScreenSize.ScreenDimensions(50, 44), program.cblGetScrSize());
        assertEquals(300, program.acceptFromColumns());
        assertEquals(50, program.acceptFromLines());
    }
}

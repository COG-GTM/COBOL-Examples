package com.example.cobol.support;

import com.googlecode.lanterna.terminal.virtual.VirtualTerminal;
import java.util.ArrayList;
import java.util.List;

/** Renders a Lanterna virtual terminal as text, in the same form as the screen-mode goldens. */
public final class LanternaScreens {
    private LanternaScreens() {
    }

    public static String text(VirtualTerminal terminal) {
        int rows = terminal.getTerminalSize().getRows();
        int cols = terminal.getTerminalSize().getColumns();
        List<String> lines = new ArrayList<>();
        for (int r = 0; r < rows; r++) {
            StringBuilder sb = new StringBuilder();
            for (int c = 0; c < cols; c++) {
                sb.append(terminal.getCharacter(c, r).getCharacterString());
            }
            lines.add(sb.toString().stripTrailing());
        }
        while (!lines.isEmpty() && lines.get(lines.size() - 1).isEmpty()) {
            lines.remove(lines.size() - 1);
        }
        return String.join("\n", lines) + "\n";
    }
}

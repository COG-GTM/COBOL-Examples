package com.example.cobol.support;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * Minimal ANSI terminal emulator for tests: interprets cursor positioning (CSI r;c H), erase
 * (CSI 2J, CSI K, CSI 2K), SGR colours (CSI n m), BEL, CR and LF, and renders the screen as text in
 * the same form as scripts/ptyrun.py renders the GnuCOBOL screen-mode goldens.
 */
public final class AnsiScreen {
    private final int rows;
    private final int cols;
    private final char[][] cells;
    private final String[][] attrs;
    private int row;
    private int col;
    private String attr = "";

    public AnsiScreen(int rows, int cols) {
        this.rows = rows;
        this.cols = cols;
        this.cells = new char[rows][cols];
        this.attrs = new String[rows][cols];
        clear();
    }

    public static String render(String output, int rows, int cols) {
        AnsiScreen screen = new AnsiScreen(rows, cols);
        screen.feed(output);
        return screen.text();
    }

    public AnsiScreen feed(String s) {
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '\u001b' && i + 1 < s.length() && s.charAt(i + 1) == '[') {
                int j = i + 2;
                while (j < s.length() && !Character.isLetter(s.charAt(j))) {
                    j++;
                }
                csi(s.substring(i + 2, j), s.charAt(j));
                i = j;
            } else if (c == '\n') {
                lineFeed();
                col = 0;
            } else if (c == '\r') {
                col = 0;
            } else if (c >= ' ') {
                if (col >= cols) {
                    lineFeed();
                    col = 0;
                }
                cells[row][col] = c;
                attrs[row][col] = attr;
                col++;
            }
        }
        return this;
    }

    /** Screen text: one line per row, trailing blanks and trailing empty rows removed. */
    public String text() {
        List<String> lines = new ArrayList<>();
        for (char[] line : cells) {
            lines.add(new String(line).stripTrailing());
        }
        while (!lines.isEmpty() && lines.get(lines.size() - 1).isEmpty()) {
            lines.remove(lines.size() - 1);
        }
        return String.join("\n", lines) + "\n";
    }

    /** SGR parameters in effect when the cell at (1-based) line/column was written. */
    public String attributesAt(int line, int column) {
        return attrs[line - 1][column - 1];
    }

    private void csi(String params, char command) {
        String[] p = params.isEmpty() ? new String[0] : params.split(";");
        switch (command) {
            case 'H' -> {
                row = Math.min(rows - 1, p.length > 0 ? Integer.parseInt(p[0]) - 1 : 0);
                col = Math.min(cols - 1, p.length > 1 ? Integer.parseInt(p[1]) - 1 : 0);
            }
            case 'J' -> clear();
            case 'K' -> {
                int from = "2".equals(params) ? 0 : col;
                Arrays.fill(cells[row], from, cols, ' ');
            }
            case 'm' -> attr = "0".equals(params) || params.isEmpty() ? "" : attr.isEmpty() ? params : attr + ";" + params;
            default -> {
            }
        }
    }

    private void lineFeed() {
        if (row == rows - 1) {
            System.arraycopy(cells, 1, cells, 0, rows - 1);
            System.arraycopy(attrs, 1, attrs, 0, rows - 1);
            cells[rows - 1] = new char[cols];
            attrs[rows - 1] = new String[cols];
            Arrays.fill(cells[rows - 1], ' ');
        } else {
            row++;
        }
    }

    private void clear() {
        for (int r = 0; r < rows; r++) {
            Arrays.fill(cells[r], ' ');
            Arrays.fill(attrs[r], "");
        }
    }
}

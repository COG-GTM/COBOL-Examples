# Display test

`display-test.cbl` shows the screen-mode `DISPLAY` options: `AT llcc`, `LINE ... COLUMN ...`,
`WITH BLANK LINE`, `WITH ERASE EOL`, `WITH BELL` and `FOREGROUND-COLOR` / `BACKGROUND-COLOR`.


## Java equivalent

Class: `com.example.cobol.displaytest.DisplayTest` in
[`java/src/main/java/com/example/cobol/displaytest`](../java/src/main/java/com/example/cobol/displaytest).

```
cd java
mvn -q compile exec:java -Dexec.mainClass=com.example.cobol.displaytest.DisplayTest
```

The program writes ANSI escape sequences to `System.out` (helpers in `common/Ansi.java`):

| COBOL | Java |
|---|---|
| first screen-mode `DISPLAY` (ncurses `initscr`) | `Ansi.CLEAR_SCREEN` |
| `DISPLAY ... AT 0505` | `Ansi.at(505)` (packed `llcc`) |
| `DISPLAY ... LINE 06 COLUMN 05` | `Ansi.at(6, 5)` |
| `WITH BLANK LINE` | `Ansi.ERASE_LINE` before the text |
| `WITH ERASE EOL` | `Ansi.ERASE_EOL` after the text |
| `WITH BELL` | `Ansi.BELL` (`\u0007`) |
| `FOREGROUND-COLOR 06` / `BACKGROUND-COLOR 03` | `Ansi.foreground(6)` / `Ansi.background(3)` (COBOL colour numbers mapped to ANSI) |
| `GOBACK` (ncurses `endwin`) | cursor moved to a cleared bottom line |

Test: `DisplayTestTest` renders the output in an 80x24 ANSI screen (`support/AnsiScreen`) and
compares it with snapshot 0 (the live screen) of `golden/displaytest/display_test_screen.txt`, produced
by the GnuCOBOL program. Snapshot 1 is taken after exit and shows GnuCOBOL's terminal teardown, so it
is not compared.

Behaviour differences: GnuCOBOL/ncurses switches to the terminal's alternate screen, so the text
disappears when the program ends; the Java version writes to the normal screen and leaves the
text visible.

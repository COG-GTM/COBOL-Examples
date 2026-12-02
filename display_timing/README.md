# Display timing

`display_timing.cbl` compares the speed of the two screen positioning syntaxes. It fills a
20x80 area with `@` 100 times per run, ten runs with `DISPLAY ... AT llcc` and ten runs with
`DISPLAY ... LINE l COLUMN c`, and shows each run's time (`ACCEPT ... FROM TIME`) and the
average of each set of runs.


## Java equivalent

Classes in [`java/src/main/java/com/example/cobol/displaytiming`](../java/src/main/java/com/example/cobol/displaytiming):

* `DisplayTiming`: the program (main loop, `compute-and-display-diff`, `compute-and-display-average`).
* `CobolTime`: `ACCEPT ... FROM TIME` (`HHMMSSss`) read from an injected `java.time.Clock`.
* `TimeDiff`: the per-run difference, using the same unsigned `PIC 999` / `PIC 99` arithmetic.

```
cd java
mvn -q compile exec:java -Dexec.mainClass=com.example.cobol.displaytiming.DisplayTiming
```

| COBOL | Java |
|---|---|
| `DISPLAY "Press enter to start..."` / `ACCEPT ws-accept` | `Cobol.display` / `Cobol.accept` (line mode) |
| `DISPLAY SPACES WITH BLANK SCREEN` | `Ansi.CLEAR_SCREEN` |
| `DISPLAY "@" AT ws-screen-position` | `Ansi.at(row * 100 + col)` |
| `DISPLAY "@" LINE ws-row-idx COLUMN ws-col-idx` | `Ansi.at(row, col)` |
| `ACCEPT ws-start-time FROM TIME` | `Clock.instant()` converted to `CobolTime` in the clock's zone |
| `ws-time-diff OCCURS ... DEPENDING ON` | `List<DisplayTiming.Run>` (each run also records the exact `Duration`) |
| `COMPUTE ... / ws-max-times-to-run` | integer division (COBOL truncation) |
| `ACCEPT ws-accept` in screen mode | `_` prompt at line 1 column 1, then read a line |

Tests: there is no golden file (the output depends on the time). `DisplayTimingTest` uses a
scripted `Clock` and checks the averages screens against the layout GnuCOBOL produced for the
same run times; `TimeDiffTest` covers the difference arithmetic.

Behaviour notes (kept from the COBOL program):

* Only seconds and hundredths are compared; minutes and hours are ignored, and a borrow from
  second 00 stores 1 (unsigned `PIC 999`), so e.g. 30.50 -> 00.20 shows `31.70`.
* The averages of seconds and of hundredths are computed separately.
* `AT 2501` / `2601` / `2701` are below a 24 line screen. As in GnuCOBOL the cursor is then not
  moved and the values are written at the current position; on a screen with 27 or more lines
  they appear on lines 25-27. The Java program gets the screen size from `ScreenSize.current()`.

Differences: ncurses only sends changed cells to the terminal, so the COBOL timings mostly
measure CPU time; the Java version writes every `@` and flushes once per refresh of the area, so
its timings are not comparable with the COBOL ones. The Java version uses the normal screen
instead of the alternate screen.

# Mouse Example


This is a very simple example drawing program created to demonstrate the mouse functionality and how to use it.


**Example of running example program:**

![Image of paint program with hello world written](https://i.imgur.com/6zq1Kia.png)


## Java equivalent

Class: `com.example.cobol.mouse.MouseExample` in
[`java/src/main/java/com/example/cobol/mouse`](../java/src/main/java/com/example/cobol/mouse).

```
cd java
mvn -q compile exec:java -Dexec.mainClass=com.example.cobol.mouse.MouseExample
```

GnuCOBOL's ncurses mouse support is replaced by [Lanterna](https://github.com/mabe02/lanterna)
mouse capture. Lines 19-21 show the current colour and the help text; hold the left button and
move the mouse above line 19 to paint, press 0-7 to pick a colour (8 and 9 select 7), Esc to exit
and Q (either case) to stop.

| COBOL | Java |
|---|---|
| `COB_MOUSE_FLAGS` = auto handling + left down/up + mouse move | `DefaultTerminalFactory.setMouseCaptureMode(CLICK_RELEASE_DRAG_MOVE)` |
| `CURSOR IS ws-cursor-position` | position of the last `MouseAction` (1-based line/column) |
| `CRT STATUS IS ws-crt-status`: `COB-SCR-ESC`, `COB-SCR-LEFT-PRESSED`, `COB-SCR-LEFT-RELEASED` | `KeyType.Escape`, `MouseAction.isMouseDown()` / `isMouseUp()` for button 1 |
| `ACCEPT ws-kb-input ... TIMEOUT AFTER 50` (`COB_TIMEOUT_SCALE=3`: ms) | `terminal.pollInput()` for up to 50 ms |
| `UPPER` | `Character.toUpperCase` |
| `DISPLAY " " BACKGROUND-COLOR ws-draw-color AT ...` | `setBackgroundColor(COLORS[color])` + `putString(" ")` |
| `FOREGROUND-COLOR COB-COLOR-WHITE HIGHLIGHT BACKGROUND-COLOR COB-COLOR-BLUE` | `TextColor.ANSI.WHITE` + `SGR.BOLD` on `TextColor.ANSI.BLUE` |
| `STOP RUN` | return from `run()`; `main` leaves Lanterna's private (alternate) screen |

COBOL colours 0-7 map to `TextColor.ANSI` BLACK, BLUE, GREEN, CYAN, RED, MAGENTA, YELLOW (brown)
and WHITE.

Tests: there is no golden file (interactive). `MouseExampleTest` queues scripted key strokes and
`MouseAction`s on a Lanterna `DefaultVirtualTerminal` and checks the painted cells' colours, the
colour indicator, the help line, the line 19 limit, right button clicks and Q.

Behaviour differences: the cursor position is only taken from mouse events (GnuCOBOL can also
update it after a keyboard ACCEPT, which does not change what is painted), and end of input is
treated like Esc.

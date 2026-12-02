# Getting screen size example


Getting the number of lines and columns of the current display can be helpful when formatting 
the output to the screen. ```get_screen_size.cbl``` shows two different examples on how 
to do this. Note that the usage of both methods puts the program into "Screen Mode" which 
requires text locations specified for display statements or the use of the ```SCREEN SECTION.```



**Basic example of syntax**

```
    accept ws-num-lines from lines 
    accept ws-num-cols from columns 

    *> OR:

    call 'CBL_GET_SRC_SIZE' using ws-num-lines ws-num-cols
```



**Example of program output:**

```
Using 'ACCEPT ... FROM LINES' and 'ACCEPT ... FROM COLUMNS' to get screen size:
-------------------------------------------------------------
Current screen size:
Columns: 099
  Lines: 033

Resize and press enter to continue


Using 'CBL_GET_SCR_SIZE' to get screen size:
-------------------------------------------------------------
Current screen size:
Columns: 099
  Lines: 033

Resize and press enter to continue

Done.

```


## Java equivalent

Class: `com.example.cobol.screensize.GetScreenSize` in
[`java/src/main/java/com/example/cobol/screensize`](../java/src/main/java/com/example/cobol/screensize).

```
cd java
mvn -q compile exec:java -Dexec.mainClass=com.example.cobol.screensize.GetScreenSize
```

The ncurses screen mode is replaced by a [Lanterna](https://github.com/mabe02/lanterna)
`Terminal` (a `UnixTerminal` from `DefaultTerminalFactory` when run, a `DefaultVirtualTerminal`
in tests).

| COBOL | Java |
|---|---|
| `DISPLAY SPACE BLANK SCREEN` | `terminal.clearScreen()` |
| `DISPLAY ... AT llcc` | `terminal.setCursorPosition(col - 1, line - 1)` + `putString` |
| `ACCEPT ws-scr-lines-disp FROM LINES` / `FROM COLUMNS` | `terminal.getTerminalSize().getRows()` / `getColumns()` |
| `CALL "CBL_GET_SCR_SIZE" USING ws-scr-lines ws-scr-cols` | `cblGetScrSize()`: one `getTerminalSize()` call, values kept as unsigned bytes (`BINARY-CHAR UNSIGNED`) |
| `PIC ZZ9` | `Pic.zeroSuppressed(value, 3)` |
| `ACCEPT OMITTED` | `terminal.readInput()` until Enter (or end of input) |

The size is read again on every pass, so resizing the terminal between Enters changes the
displayed values, as in the COBOL program.

Test: `GetScreenSizeTest` runs the program on an 80x24 virtual terminal with six Enter key
strokes and compares the screen before the 1st and 4th Enter and after the program ends with
`golden/screensize/screen_size_80x24.txt` (produced by the GnuCOBOL program); it also checks
resizing and the unsigned byte values.

Behaviour differences: Lanterna gets the terminal size from the terminal itself (cursor position
report), so the terminal must answer `ESC[6n`, which every common terminal emulator does. The
Java version does not switch to the alternate screen, so the final screen stays visible after the
program ends.

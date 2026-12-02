# Java ports of the COBOL examples

A Maven project (Java 17, JUnit 5) for porting every example directory of this repository to Java,
one package per directory: `com.example.cobol.<topic>` (directory name without underscores, e.g.
`read_command_args/` -> `com.example.cobol.readcommandargs`, `redifines/` -> `com.example.cobol.redefines`).
Each port must keep the observable behaviour of the COBOL program (console output, files written,
screen layout) and have golden-output parity tests.

## Build and test

```
cd java
mvn test
```

Run a program with `mvn -q compile exec:java -Dexec.mainClass=<class> [-Dexec.args="..."]`.
SQL tests use Testcontainers (PostgreSQL 16) and must be annotated
`@Testcontainers(disabledWithoutDocker = true)`.

## What the scaffold provides

| Area | Location | Purpose |
|---|---|---|
| Dependencies | `pom.xml` | Jackson (JSON + XML), Lanterna 3.1, PostgreSQL JDBC, JUnit 5, Testcontainers |
| `Pic` | `common/Pic.java` | PIC X / X JUSTIFIED / 9 / Z / signed / COMP-2 display rules (verified against GnuCOBOL 3.1.2) |
| `Cobol` | `common/Cobol.java` | `display`, `displayNoAdvancing`, `accept`, `trim` |
| `Numval` | `common/Numval.java` | `FUNCTION NUMVAL` on `BigDecimal` |
| `Ansi` | `common/Ansi.java` | ANSI sequences for screen-mode `DISPLAY ... AT`, colours, erase, bell |
| `ConsoleInput` | `common/ConsoleInput.java` | line, timed (`TIMEOUT`) and secure (`Console.readPassword`) reads |
| `ScreenSize` | `common/ScreenSize.java` | terminal size via Lanterna |
| `StdoutCapture` | `test/.../support` | runs `main` with System.in replaced and System.out captured (ISO-8859-1, byte exact) |
| `Golden` | `test/.../support` | loads `src/test/resources/golden/<topic>/<file>`; `snapshot()` for multi-screen files; `repoDir()` for the COBOL directories |
| `AnsiScreen` | `test/.../support` | renders ANSI output to screen text, same format as the screen goldens |
| `LanternaScreens` | `test/.../support` | renders a Lanterna `VirtualTerminal` to screen text |

## Golden outputs

`src/test/resources/golden/<topic>/` holds the expected output of every example. Most files are
produced by running the original COBOL programs with GnuCOBOL 3.1.2:

```
pip install pyte
./scripts/generate-golden.sh   # from java/
```

The script lists the exact stdin, arguments and terminal size used for each file; parity tests
must feed the same input.

* Line-mode programs: stdout and any files written are compared byte for byte.
* Screen-mode programs (`accept`, `display_test`, `screen_size`): the COBOL program runs in an
  80x24 pseudo terminal (`scripts/ptyrun.py`) and the rendered screen is stored as text; several
  snapshots are separated by `=====` lines.
* `accept/accept_from_line_mode.txt`: the date, time and user name lines vary between runs and
  must be masked before comparing.

Goldens not produced by a COBOL run here:

* `jsongenerate/json_generate.txt`: needs GnuCOBOL built with libjson-c; taken from the output
  documented in `json_generate/README.md`.
* `sql/session.txt`: needs esqlOC + unixODBC; derived from `sql_example.cbl` for the stdin
  `1\n2\n3\nTester1\nY\nSt, No\nN\n9\n4\n` against `sql/create_test_db.sql`.
* `mouse`, `display_timing`: interactive / time dependent, no golden; cover them with unit tests
  (scripted Lanterna input, injected `Clock`).

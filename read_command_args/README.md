# Reading command line arguments

`read_cmd_line_args.cbl` reads the whole command line with `ACCEPT ... FROM COMMAND-LINE` and prints a special
message if it contains `--test` (case insensitive). `read_specific_cmd_line_args.cbl` reads the argument count with
`ACCEPT ... FROM ARGUMENT-NUMBER` and prints each argument using `DISPLAY ... UPON ARGUMENT-NUMBER` and
`ACCEPT ... FROM ARGUMENT-VALUE`.


## Java equivalent

Package `com.example.cobol.readcommandargs` in the [`java/`](../java) Maven project.

| COBOL program | Java class |
|---|---|
| `read_cmd_line_args.cbl` | `ReadCmdLineArgs` |
| `read_specific_cmd_line_args.cbl` | `ReadSpecificCmdLineArgs` |
| (runtime argument support) | `CommandLineArguments` |

**How to run** (from `java/`):

```
mvn -q compile
java -cp target/classes com.example.cobol.readcommandargs.ReadCmdLineArgs --TEST other
java -cp target/classes com.example.cobol.readcommandargs.ReadSpecificCmdLineArgs one "two words" three
```

Tests: `mvn test -Dtest=ReadCommandArgsTest` (golden files in `java/src/test/resources/golden/readcommandargs/`).

**COBOL to Java mapping**

| COBOL | Java |
|---|---|
| `ACCEPT ws-cmd-args FROM COMMAND-LINE` | `String.join(" ", args)`, or a single space when there are no arguments, into a `PIC X(256)` field (`Pic.x`) |
| `INSPECT FUNCTION LOWER-CASE(...) TALLYING ... FOR ALL "--test"` | non-overlapping occurrence count on `toLowerCase(Locale.ROOT)` |
| `ACCEPT ws-num-args FROM ARGUMENT-NUMBER` | `args.length` |
| `DISPLAY n UPON ARGUMENT-NUMBER` | `CommandLineArguments.selectArgument(n)` |
| `ACCEPT ws-arg FROM ARGUMENT-VALUE` | `CommandLineArguments.nextValue()`: returns the selected argument and advances, as GnuCOBOL's argument pointer does |
| `PERFORM VARYING ws-counter FROM 1 BY 1 UNTIL ws-counter > ws-num-args` | `for (int i = 1; i <= count; i++)` |

**Behaviour differences**

- GnuCOBOL counts the program name as argument 0; `CommandLineArguments` keeps the same numbering by storing
  the class's COBOL program name at index 0, so `selectArgument(0)` returns it.
- The quoting rules of the shell decide how arguments are split, exactly as for the COBOL executable.

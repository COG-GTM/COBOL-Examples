# Accept syntax examples

The ```ACCEPT``` statement assigns input from the user/environment/screen/etc to a variable. In its simpilest form, it is 
written as:

```accept ws-variable-name```


Please note that by adding certain screen related parameters to the basic structure above will move the application 
into "COBOL screen mode" if it isn't already. This screen mode uses either the pdcurses (Win) or 
ncurses (Mac/Linux) library to display the program output instead of STDOUT. When this mode is entered, 
screen x,y locations must be provided to screen output or it will all be defaulted to the 
upper left hand corner of the terminal output. This can be done by either passing the screen 
location in the output statements or using the ```screen section``` to define the screen's output. 
Those functionalities are covered in their related sub directories in this repo.



## Accept


```accept.cbl``` demonstrates a couple of examples of the different ```ACCEPT``` syntax options. Please
refer to the comments in the source code for explainations of each example.


**Example of program output:**

```
Simple accept. Enter a value: test
You entered: test
Press any key to enter screen mode.

Enter a value or wait 3 seconds:
You entered:
Enter 16 chars to auto skip: 1234567890123456
You entered: 1234567890123456
Enter a value (no echo):
You entered: test
Enter a value: TEST
You entered: TEST  
```



## Accept Secure

```accept-secure.cbl``` demonstrates using the ```SECURE``` keyword on an ```ACCEPT``` statement to hide 
the text input from being displayed on the screen. In the default case, the input will be displayed 
as asterisks. Note that the input will still be in plain text in memory so displaying the contents 
of the variable that was entered securely will display the original text that was inputted. 

**Example of program output:**

```
Enter password: ********
   You entered: password
```



## Accept From 

```accept_from.cbl``` demonstrates a bunch of different examples when using the ```FROM``` keyword 
in an ```ACCEPT``` statement. Please see the source code for an explaination of each example.


**Example of program output:** Called using: ```./accept_from "this is one cmd arg" these are individual```

```
 
ACCEPT... FROM... Example Program
---------------------------------
Pass command line parameters to demo that feature
 
accept from command-line: this is one cmd arg these are individual 
accept from argument-number: 000000004                
accept from argument-value: this is one cmd arg
accept from argument-value: these                    
accept from argument-value: are                      
accept from argument-value: individual               
Before environment setting set:
accept from environment:                          
accept from exception status: 000001537                
After environment setting set:
accept from environment: NOW SET!                 
accept from date: 220418                   
accept from date yyyymmdd: 20220418                 
accept from day: 22108                    
accept from day yyyyddd: 2022108                  
accept from time: 15462522                 
accept from day-of-week: 1                        
accept from user name: erik                     
Enter value: value
accept from console: value                    
Press enter to enter screen mode.

accept from lines: 000000020
accept from columns: 000000080
Using CBL_GET_SCR_SIZE instead:
Num lines:    20 
Num cols:     80

```





## Java equivalent

Package `com.example.cobol.accept` in the [`java/`](../java) Maven project.

| COBOL program | Java class |
|---|---|
| `accept.cbl` | `AcceptExample` |
| `accept-secure.cbl` | `AcceptSecure` |
| `accept_from.cbl` | `AcceptFrom` |

Supporting classes: `ScreenIo` (line-mode and screen-mode console I/O) and `TerminalMode` (character-at-a-time
input for `AUTO-SKIP`). `AcceptFrom` reuses `CommandLineArguments` from `com.example.cobol.readcommandargs`.

**How to run** (from `java/`, after `mvn -q package -DskipTests`; Lanterna must be on the classpath for `AcceptFrom`):

```
CP=target/classes:$(mvn -q dependency:build-classpath -Dmdep.outputFile=/dev/stdout)
java -cp "$CP" com.example.cobol.accept.AcceptExample
java -cp "$CP" com.example.cobol.accept.AcceptSecure
java -cp "$CP" com.example.cobol.accept.AcceptFrom "this is one cmd arg" these are individual
```

Tests: `mvn test -Dtest=AcceptTest` (golden files in `java/src/test/resources/golden/accept/`).

**COBOL to Java mapping**

| COBOL | Java |
|---|---|
| `ACCEPT ws-input` (line mode), `ACCEPT ... FROM CONSOLE` | `ConsoleInput.readLine()` (one line of `System.in`, Scanner-style) |
| `ACCEPT OMITTED` | read and discard one line |
| `DISPLAY ... AT llcc` / screen mode | ANSI sequences (`Ansi.CLEAR_SCREEN` on first use, `Ansi.at(line, col)`) |
| `ACCEPT ... TIMEOUT 3` | `ConsoleInput.readLine(Duration.ofSeconds(3))`; spaces if nothing is entered in time |
| `ACCEPT ... AUTO-SKIP` | reads characters until the field (16) is full or Enter; on a terminal input is switched to non-canonical mode with `stty` for the duration of the field |
| `ACCEPT ... NO-ECHO` / `SECURE` | `Console.readPassword()`; `SECURE` then redraws one `*` per character |
| `ACCEPT ... UPPER` | `String.toUpperCase(Locale.ROOT)` |
| `ACCEPT FROM COMMAND-LINE` | `args` joined with single spaces (a single space when there are none) |
| `ACCEPT FROM ARGUMENT-NUMBER` / `DISPLAY n UPON ARGUMENT-NUMBER` + `ACCEPT FROM ARGUMENT-VALUE` | `args.length` / `CommandLineArguments.selectArgument(n)` + `nextValue()` |
| `ACCEPT FROM ENVIRONMENT` / `SET ENVIRONMENT` | `System.getenv()` copied into a map that `SET ENVIRONMENT` writes to |
| `ACCEPT FROM EXCEPTION STATUS` | `EC-IMP-ACCEPT` (0x0601 = 1537) after reading an unset variable, else 0 |
| `ACCEPT FROM DATE / DATE YYYYMMDD / DAY / DAY YYYYDDD / TIME / DAY-OF-WEEK` | `LocalDateTime.now(clock)` formatted as `yyMMdd`, `yyyyMMdd`, `yyDDD`, `yyyyDDD`, `HHmmss` + hundredths, ISO day of week (1 = Monday) |
| `ACCEPT FROM USER NAME` | `System.getProperty("user.name")` |
| `ACCEPT FROM LINES / COLUMNS`, `CBL_GET_SCR_SIZE` | `ScreenSize.current()` (Lanterna) |
| `PIC X(n)` / `PIC 9(n)` fields | `Pic.x(value, n)` / `Pic.nine(value, n)` |

**Behaviour differences**

- Java cannot change its own process environment, so `SET ENVIRONMENT` only affects later `ACCEPT FROM
  ENVIRONMENT` calls in the same program, not child processes.
- Screen mode is plain ANSI output rather than ncurses: there is no alternate screen, and on exit the cursor is
  moved to the bottom line instead of restoring the terminal. Field input is line-buffered by the terminal
  (except `AUTO-SKIP`), so editing keys behave as in a normal shell prompt, and the field is redrawn after Enter.
- `NO-ECHO` / `SECURE` only suppress echo when a console is attached (`System.console() != null`); with
  redirected stdin the input is simply read.
- The clock and `ScreenSize` are injectable so tests are deterministic; the date/time goldens are compared
  with a fixed clock.

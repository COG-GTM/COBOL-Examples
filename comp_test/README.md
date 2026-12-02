# COMP test

`comp_test.cbl` shows how a `PIC 999 COMP` (binary) item is displayed and moved: it computes `12 * 2`, displays
the value directly, after moving it to a `PIC 999` display item and to a zero-suppressed `PIC ZZ9` item, then
accepts a value from the user into the display item and moves it back to the COMP item.


## Java equivalent

Package `com.example.cobol.comptest` in the [`java/`](../java) Maven project.

| COBOL program | Java class |
|---|---|
| `comp_test.cbl` | `CompTest` |
| (`ACCEPT` into a numeric field) | `NumericMove` |

**How to run** (from `java/`):

```
mvn -q compile
echo 42 | java -cp target/classes com.example.cobol.comptest.CompTest
```

Tests: `mvn test -Dtest=CompTestTest` (golden file `java/src/test/resources/golden/comptest/comp_test.txt`).

**COBOL to Java mapping**

| COBOL | Java |
|---|---|
| `PIC 999 COMP` | `short` (2-byte binary), kept in 0..999 (`value % 1000`, as GnuCOBOL truncates binary items to their PICTURE without `binary-truncate: no`) |
| `COMPUTE ws-comp-val = ws-comp-val * 2` | `comp(wsCompVal * 2L)` |
| `DISPLAY` of a `COMP` item / `PIC 999` item | `Pic.nine(value, 3)` (`024`) |
| `PIC ZZ9` | `Pic.zeroSuppressed(value, 3)` (` 24`) |
| `ACCEPT ws-input` into `PIC 999` | `NumericMove.accept(line, 3)`: GnuCOBOL's alphanumeric-to-numeric move (entry clipped to the field size, leading spaces and one sign skipped, digits right-aligned, decimals dropped, invalid input gives zero) |
| `MOVE ws-input TO ws-comp-val` | `Long.parseLong` of the display digits, truncated back into the `short` |

**Behaviour differences**

- None observed for the documented inputs. The scaffold's `Pic.acceptNumeric` is a simpler `BigDecimal`-based
  conversion; `NumericMove` follows `libcob/move.c` more closely for unusual input such as embedded spaces or
  commas, which is why this port uses it.

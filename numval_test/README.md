# NUMVAL Example

`numval_test.cbl` reads a number into a `PIC X(10)` field and another into a `PIC 9(10)` field. It
converts the first with `FUNCTION NUMVAL`, adds the two into a `COMP-2` (floating point) item and
displays the total.

```
Enter first number: 12.5
Enter second number: 30
Total: 42.5
```

## Java equivalent

Ported in `java/src/main/java/com/example/cobol/numvaltest/NumvalExample.java`.

Run it from `java/`:

```
mvn -q compile exec:java -Dexec.mainClass=com.example.cobol.numvaltest.NumvalExample
```

| COBOL | Java |
|---|---|
| `accept ws-x-val` (`pic x(10)`) | `Pic.x(Cobol.accept(in), 10)` |
| `accept ws-9-val` (`pic 9(10)`) | `Pic.acceptNumeric(line, 10)` |
| `function numval(ws-x-val)` | `Numval.numval(xVal)`, which returns a `BigDecimal` (invalid text gives zero) |
| `compute ws-total = ... + ws-9-val` (`comp-2`) | `BigDecimal.add(...)`, then `toComp2`, which rounds toward zero like GnuCOBOL (`0.1` is shown as `0.09999999999999999`) |
| `display ws-total` | `Pic.comp2(total)` (GnuCOBOL's 16-significant-digit format) |

Differences: none for the tested inputs. Both fields keep only the first 10 characters typed, as
in COBOL. Decimal input to the `PIC 9(10)` field follows `Pic.acceptNumeric`, which drops the
fraction.

`NumvalExampleTest` compares the output with the goldens in
`java/src/test/resources/golden/numvaltest/`, using the stdin from `java/scripts/generate-golden.sh`.

# IS NUMERIC test

`is_numeric.cbl` accepts a value into a `PIC X(10)` field, then shows the result of the `IS NUMERIC` class test on
the raw input, on the input right-justified into a `JUSTIFIED RIGHT` field, after replacing the leading spaces of
that field with zeros (`INSPECT ... REPLACING LEADING SPACES BY ZEROS`), and on `FUNCTION TRIM` of the input.


## Java equivalent

Package `com.example.cobol.isnumeric` in the [`java/`](../java) Maven project.

| COBOL program | Java class |
|---|---|
| `is_numeric.cbl` | `IsNumeric` |

**How to run** (from `java/`):

```
mvn -q compile
echo 123 | java -cp target/classes com.example.cobol.isnumeric.IsNumeric
```

Tests: `mvn test -Dtest=IsNumericTest` (golden files in `java/src/test/resources/golden/isnumeric/`).

**COBOL to Java mapping**

| COBOL | Java |
|---|---|
| `PIC X(10)` / `ACCEPT` | `Pic.x(Cobol.accept(in), 10)` |
| `x IS NUMERIC` on an alphanumeric item | `IsNumeric.isNumeric`: every character is `0`-`9` |
| `PIC X(10) JUSTIFIED RIGHT` + `MOVE` | `Pic.justifiedRight(input, 10)` |
| `INSPECT ... REPLACING LEADING SPACES BY ZEROS` | `IsNumeric.replaceLeadingSpaces(value, '0')` |
| `FUNCTION TRIM(x)` | `IsNumeric.trim`: strips leading and trailing spaces only (not tabs, unlike `String.strip()`) |

**Behaviour differences**

- None observed for the documented inputs. Numeric validation is character based, as in COBOL, rather than
  `BigDecimal` parsing, so values such as `-1` or `1.5` are not numeric here either.

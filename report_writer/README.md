# Report Writer example

`report_test.cbl` reads `input.txt` (student id, name, major, number of courses) and uses the
`REPORT SECTION` (`INITIATE` / `GENERATE` / `TERMINATE`) to write `report.txt`: a report heading
with the page number, then one detail line per record.

```
cobc -x report_test.cbl && ./report_test
```

The read loop runs `GENERATE` once more after `AT END`, so the last record appears twice in the
report (7 input lines give 8 detail lines).


## Java equivalent

Package `com.example.cobol.reportwriter` in [`java/`](../java):

| Class | Role |
|---|---|
| `ReportWriterExample` | Port of `report_test.cbl` (`main`; reads `input.txt`, writes `report.txt` in the working directory) |
| `CustomerOrderReport` | Formatter for `rd r-test-report`: `initiate()`, `generate(record)`, `terminate()` |
| `StudentRecord` | `f-test-record` (`record`) with `parse()` |

Run (from this directory, so `input.txt` is found):

```
cd java && mvn -q compile && cd ../report_writer && java -cp ../java/target/classes com.example.cobol.reportwriter.ReportWriterExample
```

Tests (`ReportWriterExampleTest`):

* `input.txt` from this directory: stdout and `report.txt` compared with `java/src/test/resources/golden/reportwriter/`.
* Page overflow: 40 records (41 detail lines) compared with the output of GnuCOBOL 3.1.2, stored in
  `java/src/test/resources/com/example/cobol/reportwriter/overflow/`.
* Empty input: one detail line built from the initial record area.

**COBOL to Java mapping**

| COBOL | Java |
|---|---|
| `page limit 66`, `heading 1`, `first detail 6`, `last detail 42`, `footing 52` | Constants in `CustomerOrderReport` |
| `type report heading` lines 1-2, `page-counter` as `pic zz9` | `reportHeading()`, `Pic.zeroSuppressed(pageCounter, 3)` |
| `type detail line plus 1`, `column n pic ... source ...` | `generate()` places each field at its column on the next line (first detail on line 6) |
| Page overflow past `last detail` | Current page written, `page-counter` + 1, details restart at line 6 |
| `terminate` | Writes the rest of the current page (blank lines up to line 66) |
| Record area kept after `at end` | `record` variable keeps the last parsed `StudentRecord` |

**Behaviour differences:** none in output. The formatter copies two GnuCOBOL 3.1.2 behaviours:
lines are written without trailing spaces, and on a page break the last line of a page also counts
as line 1 of the next page, so every page after the first is 65 lines in the file. The report
heading is printed only on page 1 (it is a `report heading`, not a `page heading`). The `footing 52`
clause has no effect because the report has no footing groups.

# MERGE and SORT example

`merge_sort_test.cbl` writes two line sequential customer files (`test-file-1.txt`, `test-file-2.txt`),
merges them on ascending customer id into `merge-output.txt`, then sorts that file on descending
contract id into `sorted-contract-id.txt`. Each result file is displayed. All files are created in
the current directory.

```
cobc -x merge_sort_test.cbl && ./merge_sort_test
```


## Java equivalent

Package `com.example.cobol.mergesort` in [`java/`](../java):

| Class | Role |
|---|---|
| `MergeSortExample` | Port of `merge_sort_test.cbl` (`main`, files in the working directory) |
| `CustomerRecord` | The 135-byte customer record (`record`), with `toRecord()` / `parse()` |
| `LineSequentialFile` | Reads and writes `organization is line sequential` files |

Run: `cd java && mvn -q compile exec:java -Dexec.mainClass=com.example.cobol.mergesort.MergeSortExample`
(writes the four `.txt` files into `java/`).

Test: `MergeSortExampleTest` runs the program in a temp directory and compares stdout and all four
files with `java/src/test/resources/golden/mergesort/`.

**COBOL to Java mapping**

| COBOL | Java |
|---|---|
| `fd` / `sd` record (`pic 9(5)`, `pic x(50)`...) | `CustomerRecord` fields, fixed width through `Pic.nine` / `Pic.x` |
| `write` to a line sequential file | One line per record, trailing spaces removed, `\n` terminated |
| `read` from a line sequential file | Line padded with spaces back to 135 characters |
| `merge ... on ascending key f-customer-id using f1 f2 giving out` | `merge(BY_CUSTOMER_ID, f1, f2)` + `LineSequentialFile.write` |
| `sort ... on descending key f-customer-contract-id using in giving out` | `sort(BY_CONTRACT_ID_DESC, in)` + `LineSequentialFile.write` |
| Sort work file `work-temp.txt` | Not needed (in-memory `List.sort`); like GnuCOBOL, no `work-temp.txt` is left in the directory |

**Behaviour differences:** none in output. The input files of the example are not in key order.
GnuCOBOL's `MERGE` does not check that, and its output is fully ordered by the key. The Java port
does the same by combining all input records and running a stable sort, instead of a strict k-way
merge of pre-sorted inputs.

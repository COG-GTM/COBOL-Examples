# From COBOL to React

How the React app reproduces the GnuCOBOL programs in this repository, and how a port is checked
against the original. For commands and the step-by-step porting recipe, see
[../README.md](../README.md).

## What a page is

Every example folder at the repository root has one page at `#/examples/<folder-name>`, described
by its entry in `src/examples/registry.ts`. A page has two parts:

- **Try it**: the interactive port, or a "not ported yet" notice.
- **Original source**: the `.cbl`, `.sql` or `.txt` files listed in the example's `sources`, loaded
  verbatim from the repository root (files a program writes at run time are
  not shown), with a link to the file on GitHub. Pages never carry a copy of the source:
  the dev server reloads an edited `.cbl` file at once, and a deployed site picks it up when it is
  rebuilt and redeployed.

## How COBOL features map

Ports follow these rules:

| In the COBOL program | On the React page |
| --- | --- |
| `DISPLAY` lines | `<Console lines={...} />`, one string per line, exactly as GnuCOBOL prints it |
| `ACCEPT` from the console | A labelled input. The console shows the prompt followed by the typed value, then the program's output |
| Literals and `VALUE` clauses worth varying | Inputs that default to the program's original value |
| `PIC X(n)`, `PIC 9(n)` and other fixed-width fields | Helpers in `src/cobol/` that pad, truncate and zero-fill the way the field would |
| Program logic | Pure functions in `src/examples/<name>/logic.ts` that return the console lines |
| Input files | The example's checked-in `.txt` files, read as text, plus editable copies where useful. Files the program writes for itself (`merge_sort`'s inputs) are not in the repository, so the port builds them in `logic.ts` |
| Screen section, positioning, colors | Rendered in the browser at the same line and column |
| Embedded SQL | A small in-browser table seeded from the example's `.sql` file, so no database is needed |

Behavior that only exists in a terminal or runtime (the real screen size, command-line arguments,
the mouse) becomes an input or a control on the page, labelled as a stand-in for the real thing.

## How a port is checked

1. **Against GnuCOBOL.** Compile the original with `cobc -x <file>.cbl` (fixed format; do not pass
   `-free`), run it from its example folder (programs such as `report_test` open their input file
   relative to the working directory), and pin its real output in `logic.test.ts`, including any
   file it writes (`report_test` prints status lines and writes the paged report to `report.txt`). Keep the captured output next to
   the test when it is long (for example `gnucobol-output.txt`). Where output depends on the clock
   (`display_timing`'s timings, dates and times from `ACCEPT FROM`), pin the program's format and
   arithmetic with fixed clock readings fed to the port instead of a live run verbatim. Programs split over several files
   compile together, as their `Tectonics` header shows (`cobc -x main_app.cbl sub.cbl` for
   `sub_program`). `json_generate` and `xml_generate` need a GnuCOBOL built with json-c and
   libxml2 respectively (see their READMEs). Embedded SQL needs the esqlOC precompiler and an ODBC database, so follow
   [sql/README.md](../../sql/README.md) and run it against the database seeded from
   `create_test_db.sql`, so the fixture shows which rows each cursor returns. On PostgreSQL, create
   `cobol_db_example` yourself, remove the script's `CREATE DATABASE` and `\c` lines (PostgreSQL has
   no `CREATE DATABASE IF NOT EXISTS`, and `\c` works only in psql), and run the rest connected to
   that database. The program connects with the defaults in its
   `ws-db-connection-string` (PostgreSQL on `localhost:5432`, user `postgres`), so match them only
   in a disposable PostgreSQL instance that holds nothing else, on a machine no one else can log in
   to (for example a container bound to `localhost` on your own laptop), and remove it afterward: the password is public and `postgres` is a superuser. If you edit the connection string instead, never commit it,
   and never build or serve the site (`npm run dev` included) from that checkout with a real
   password in it: the app bundles and shows the source.
2. **Edge cases.** Test the inputs where COBOL differs from JavaScript: truncation into short
   fields, signs, non-numeric input, values that overflow a `PIC`.
3. **Rendering.** `index.test.tsx` renders the page and checks that editing an input updates the
   console.
4. **In the browser.** Open the page with `npm run dev`, try the defaults and a few edits, and
   compare with the compiled program.

When a port cannot match GnuCOBOL exactly, the page's pull request names the input and both outputs.

## Adding or changing an example

- **New COBOL example:** add its folder at the repository root, then add an entry to
  `src/examples/registry.ts` whose `sources` lists every file to show. It gets a source-only page
  right away. Adding a file to an existing example also means adding it to that entry's `sources`.
  A `.cbl` file directly inside the example's folder loads automatically; a `.txt` or `.sql` data
  file, or a file in a subfolder, must also be listed in `src/lib/sources.ts` and in the
  dev-server allowlist in `vite.config.ts`.
- **Port it:** add `src/examples/<folder-name>/` as described in [../README.md](../README.md).
  Nothing else needs registering.
- **Shared COBOL behavior:** put it in `src/cobol/` with tests, so other ports reuse the same rules.

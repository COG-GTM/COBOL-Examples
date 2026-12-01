# COBOL Examples 
This is a collection of example and test COBOL programs I've written. I'm currently in the process of updating 
each folder with a README.md file and more comments so that the examples are easier to follow along with.


All program were written using [GnuCOBOL](https://gnucobol.sourceforge.io/) in Linux.  



## Angular rewrite

[`angular-app/`](angular-app) is a modern Angular (TypeScript) web app that re-implements every
example in the browser. It preserves what each program demonstrates rather than transpiling the
COBOL line by line. The COBOL sources stay in place for comparison, and every page links to the
programs it replaces.

It uses standalone components, signals, reactive forms and lazy-loaded routes (no NgModules).

### Running it

Requires Node.js `^22.22.3`, `^24.15.0` or `>=26.0.0` (Angular CLI 22).

```bash
cd angular-app
npm install
npx ng serve      # http://localhost:4200
npx ng build      # production build to angular-app/dist
npx ng test       # unit tests (Vitest)
```

### COBOL program to Angular route

| COBOL program | Angular route | Browser equivalent |
| --- | --- | --- |
| `display_test/display-test.cbl` | `/display-test` | `DISPLAY ... AT` / `LINE`/`COLUMN`, colors and `WITH BELL` on a 24x80 CSS grid |
| `display_timing/display_timing.cbl` | `/display-timing` | Times whole-screen vs per-cell DOM updates (script time, excluding paint) with `performance.now()` |
| `mouse/mouse_example.cbl` | `/mouse` | Pointer-event drawing grid; keys `0`-`7` pick colors, `Esc` stops |
| `screen_size/get_screen_size.cbl` | `/screen-size` | Live viewport size in pixels and monospace lines/columns |
| `accept/accept.cbl`, `accept/accept-secure.cbl`, `accept/accept_from.cbl` | `/accept` | Reactive-form `ACCEPT` variants (timeout, auto-skip, secure, upper) and `ACCEPT FROM` date/time |
| `read_command_args/read_cmd_line_args.cbl`, `read_command_args/read_specific_cmd_line_args.cbl` | `/read-command-args` | `?args=` query string as the command line, including `--test` detection |
| `is_numeric/is_numeric.cbl` | `/is-numeric` | `IS NUMERIC` on plain, zero-filled and trimmed input |
| `numval_test/numval_test.cbl` | `/numval` | `FUNCTION NUMVAL` parsing and totals |
| `comp_test/comp_test.cbl` | `/comp` | `COMP` bytes vs `PIC 999` vs `PIC ZZ9` |
| `trim/trim.cbl` | `/trim` | `TRIM`, `TRIM LEADING`, `TRIM TRAILING` |
| `unstring/unstring.cbl` | `/unstring` | The six `UNSTRING` examples plus an interactive playground |
| `search/search.cbl` | `/search` | `SEARCH ALL` (binary) and `SEARCH` (sequential) |
| `merge_sort/merge_sort_test.cbl` | `/merge-sort` | Same customer records, `MERGE` on customer id and `SORT` by contract id descending |
| `report_writer/report_test.cbl` (+ `input.txt`) | `/report-writer` | Paginated report table and the fixed-column text layout |
| `json_generate/json_generate.cbl` | `/json-generate` | `JSON GENERATE` with `NAME OF` overrides |
| `xml_generate/xml_generate.cbl` | `/xml-generate` | `XML GENERATE` with declaration, attributes and `SUPPRESS WHEN SPACES` |
| `sql/sql_example.cbl` (+ `generated_sql_ex.cbl`, `create_test_db.sql`) | `/sql` | Not ported: a note that it needs a PostgreSQL backend (no database layer is faked) |
| `redifines/redefines.cbl` | `/redefines` | Discriminated union plus one `ArrayBuffer` read as text and as a float64 (`COMP-2`) |
| `sub_program/main_app.cbl`, `sub_program/sub.cbl` | `/sub-program` | Component-scoped service (one run unit per visit) for `CALL BY CONTENT`/`BY REFERENCE`, persistent `WORKING-STORAGE`, `CANCEL` |

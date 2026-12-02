# COBOL Examples 
This is a collection of example and test COBOL programs I've written. I'm currently in the process of updating 
each folder with a README.md file and more comments so that the examples are easier to follow along with.


All program were written using [GnuCOBOL](https://gnucobol.sourceforge.io/) in Linux.

## Try the examples in your browser

The [`react-app/`](react-app/) folder is a React app that gives every example below a page in the browser,
next to its original COBOL source. On ported examples, inputs replace the program's `ACCEPT`s and the
output it would `DISPLAY` is reproduced live. No COBOL compiler is needed to use it.

```sh
cd react-app
npm install
npm run dev
```

Then open the address Vite prints (http://localhost:5173 unless that port is busy). The home page lists every example by category; examples marked
**Interactive** have a working port, and the rest show their original source until their port lands.
Each example has its own address, for example `#/examples/trim` after it.

Requires Node.js `^22.12.0`, `^24.0.0` or `>=26.0.0`.

### Examples

| Category | Example | What it shows | Page |
| --- | --- | --- | --- |
| Strings & numbers | [TRIM](trim/) | Remove leading and/or trailing spaces with FUNCTION TRIM. | `#/examples/trim` |
| Strings & numbers | [UNSTRING](unstring/) | Split a string on delimiters with POINTER, DELIMITER IN, COUNT IN and TALLYING. | `#/examples/unstring` |
| Strings & numbers | [IS NUMERIC](is_numeric/) | Class test on plain, right-justified zero-filled and trimmed input. | `#/examples/is_numeric` |
| Strings & numbers | [NUMVAL](numval_test/) | Convert alphanumeric text to a number with FUNCTION NUMVAL. | `#/examples/numval_test` |
| Strings & numbers | [COMP conversion](comp_test/) | Move values between COMP, PIC 999 and edited PIC ZZ9 fields. | `#/examples/comp_test` |
| Records & data | [REDEFINES](redifines/) | Alternate views of the same storage. | `#/examples/redifines` |
| Records & data | [JSON GENERATE](json_generate/) | Serialize a COBOL record to JSON with renamed fields. | `#/examples/json_generate` |
| Records & data | [XML GENERATE](xml_generate/) | Serialize a COBOL record to XML with attributes and SUPPRESS WHEN SPACES. | `#/examples/xml_generate` |
| Records & data | [SEARCH / SEARCH ALL](search/) | Binary search on a keyed table and sequential search on an unkeyed one. | `#/examples/search` |
| Files, sorting & reports | [MERGE & SORT](merge_sort/) | Merge two customer files on id, then sort by contract id descending. | `#/examples/merge_sort` |
| Files, sorting & reports | [Report Writer](report_writer/) | Generate a paged report from a line sequential input file. | `#/examples/report_writer` |
| Program structure & runtime | [Sub-programs](sub_program/) | CALL BY CONTENT vs. BY REFERENCE, WORKING-STORAGE vs. LOCAL-STORAGE, and CANCEL. | `#/examples/sub_program` |
| Program structure & runtime | [ACCEPT](accept/) | Console and screen-mode ACCEPT options, and ACCEPT ... FROM runtime values. | `#/examples/accept` |
| Program structure & runtime | [Command-line arguments](read_command_args/) | Read the full command line or individual arguments. | `#/examples/read_command_args` |
| Screen I/O | [Positioned DISPLAY](display_test/) | DISPLAY at line/column with blank line, erase EOL, bell and colors. | `#/examples/display_test` |
| Screen I/O | [Screen size](screen_size/) | Terminal dimensions with ACCEPT FROM LINES/COLUMNS and CBL_GET_SCR_SIZE. | `#/examples/screen_size` |
| Screen I/O | [Mouse drawing](mouse/) | Draw with the left mouse button and pick colors with number keys. | `#/examples/mouse` |
| Screen I/O | [DISPLAY timing](display_timing/) | Time 100 full-screen redraws using AT vs. LINE/COLUMN positioning. | `#/examples/display_timing` |
| Embedded SQL | [Embedded SQL](sql/) | Query an accounts table with cursors: all rows, disabled rows, and a search on name, phone or address. | `#/examples/sql` |

### Share or host it

```sh
cd react-app
npm install        # once per checkout
npm run build      # static site in react-app/dist
npm run preview    # serve dist/ locally; open the address it prints
```

`dist/` uses relative asset paths and hash routes (`#/examples/<name>`), so it works from any static
host or sub-path (GitHub Pages, S3, an internal file server) without server-side rewrites. Open a
sub-path with its trailing slash (`/demos/cobol/`, not `/demos/cobol`), or have the host redirect to
it: without the slash, the browser looks for the assets one folder up.

### More

- [react-app/README.md](react-app/README.md): commands, project layout and how to port an example.
- [react-app/docs/cobol-to-react.md](react-app/docs/cobol-to-react.md): how COBOL behavior maps to
  the React pages and how ports are checked against GnuCOBOL.
- Pull requests that touch `react-app/` or any example source run lint, tests and a production build
  in CI ([workflow](.github/workflows/react-app.yml)).

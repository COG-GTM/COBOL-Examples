# COBOL Examples: Python FastAPI port

A FastAPI app with one page per example in this repository. A ported example's page runs the Python port and links to the original COBOL source, so you can compare the two. The index at `/` lists every example and marks the ones that aren't ported yet; their pages show only the source links. The groups are ported in separate pull requests, so what you can run depends on which of them have merged.

## Run it

You need Python 3.12 or newer, [uv](https://docs.astral.sh/uv/getting-started/installation/) and, when you run from a git checkout, `git` on your `PATH`. Nothing else: no GnuCOBOL and no database server.

```sh
cd fastapi-app
uv sync                            # creates .venv from uv.lock
uv run uvicorn app.main:app --reload
```

Then open http://127.0.0.1:8000.

- Each ported example's form takes the same input the COBOL program reads from the terminal or the command line. Input is used exactly as typed: leading and trailing spaces are kept, and an empty field counts as empty input.
- The **Original source** links on each page show the `.cbl` files (and READMEs) from this repository as last committed, so local edits don't show. In a checkout (or a folder inside one), an uncommitted file returns 404 and a missing or failing `git` returns 503; outside a git checkout the pages show the files on disk.
- FastAPI also serves its generated API docs at `/docs`.

## Test it

```sh
uv run pytest                 # tests; ported examples compare against GnuCOBOL output in tests/fixtures/
uv run ruff check .           # lint
uv run ruff format --check .  # formatting
```

CI runs the same three commands (`.github/workflows/fastapi-app.yml`) on every pull request that touches `fastapi-app/` or the COBOL sources.

To refresh a fixture, build the original program with GnuCOBOL 3.1.2 as its folder's README describes, run it from that folder (some programs, like `report_writer/`, read input files from the working directory), and save its output under `fastapi-app/tests/fixtures/<group>/`. Most examples build with `cobc -x <file>.cbl` (the sources are fixed-format, so don't pass `-free`). The exceptions: `sub_program/` links its subprograms into the main program, `json_generate/` and `xml_generate/` need a GnuCOBOL built with JSON and XML support, `report_writer/` writes `report.txt` instead of printing, and `sql/` needs esqlOC and PostgreSQL, so its fixtures come from running the queries against `create_test_db.sql`.

## Host it

The app is a single ASGI process with no state on disk, so any Python host works. It reads the COBOL sources from the repository (the committed copy when it's a git checkout), so deploy the whole repository, not just `fastapi-app/`:

```sh
cd fastapi-app
uv sync --no-dev --locked
uv run --no-dev uvicorn app.main:app --host 127.0.0.1 --port 8000 --proxy-headers
```

Run a reverse proxy on the same machine to handle TLS, answer only for the app's own hostname (reject any other `Host`) and pass that `Host` header through, set `X-Forwarded-Proto: https`, replace `X-Forwarded-For` with the client's address, and forward to `127.0.0.1:8000`, so clients never reach the app over plain HTTP. Have the proxy rate-limit requests, since each source page runs `git show`. If the proxy runs on another host, bind to a private interface instead, add `--forwarded-allow-ips <proxy IP>` so links keep the `https` scheme, and firewall port 8000. There is no login. It is a demo: the source pages show committed files with connection-string passwords masked, but never commit real credentials, and don't deploy a copy without git history that holds them.

## How the examples map

| Group | Examples | COBOL sources |
| --- | --- | --- |
| Strings & numbers | TRIM, UNSTRING, IS NUMERIC, NUMVAL, COMP fields, DISPLAY | `trim/`, `unstring/`, `is_numeric/`, `numval_test/`, `comp_test/`, `display_test/` |
| Records & tables | REDEFINES, SEARCH and SEARCH ALL, JSON GENERATE, XML GENERATE | `redifines/`, `search/`, `json_generate/`, `xml_generate/` |
| Files | MERGE and SORT, Report Writer | `merge_sort/`, `report_writer/` |
| Runtime | Command-line arguments, ACCEPT FROM, Sub programs, DISPLAY timing | `read_command_args/`, `accept/accept_from.cbl`, `sub_program/`, `display_timing/` |
| Screen I/O | ACCEPT, ACCEPT SECURE, Screen size, Mouse | `accept/`, `screen_size/`, `mouse/` |
| SQL | Embedded SQL | `sql/` (the port is planned on SQLite instead of PostgreSQL) |

Contributors: [`AGENTS.md`](AGENTS.md) describes the layout and how to port an example.

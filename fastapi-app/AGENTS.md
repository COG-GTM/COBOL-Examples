# FastAPI port of the COBOL examples

Python 3.12 + FastAPI app that ports the GnuCOBOL programs in this repository to Python, with server-rendered Jinja2 pages. Managed with [uv](https://docs.astral.sh/uv/).

## Commands (run in `fastapi-app/`)

- Install: `uv sync`
- Serve: `uv run uvicorn app.main:app --reload` (http://127.0.0.1:8000); in a git checkout the source pages need `git` on `PATH` (503 without it)
- Test: `uv run pytest` (the git-backed source tests need `git` on `PATH` and are skipped without it)
- Lint and format: `uv run ruff check .` and `uv run ruff format --check .`

## Layout

- `app/main.py`: the app, the examples index, the placeholder page and the source viewer.
- `app/catalog/`: the examples index, one file per group; each example lists its original sources (paths from the repo root). The viewer shows the committed (git `HEAD`) copy, so local edits never reach the page, and falls back to the file on disk outside a git checkout; connection-string passwords are masked either way.
- `app/examples/<group>.py`: the group's `router` and the Python port of each program.
- `app/templates/examples/<group>/`: the group's pages, extending `base.html`; include `_sources.html` to link the original COBOL.
- `app/forms.py`: `CobolForm`, the way to read form input (see below).
- `tests/test_<group>.py` and `tests/fixtures/<group>/`: tests pinned to real `cobc -x` output saved as fixtures (`fixture("<group>/name.txt")` in `tests/conftest.py`).

## Porting an example

Groups: `strings`, `records`, `files`, `runtime`, `screen`, `sql`. Each group owns only its own files above, so groups can be ported in parallel and merged in any order:

1. Write the port in `app/examples/<group>.py` and register its page on that file's `router` at `/examples/<slug>`. Group routers are included before the generic placeholder route, so the port's page replaces it.
2. Add its template under `app/templates/examples/<group>/`.
3. Set `ported=True` on the example in `app/catalog/<group>.py`.
4. Pin the output to real GnuCOBOL 3.1.2 output in `tests/fixtures/<group>/`, built as the example folder's README describes and run from that folder. Most build with `cobc -x <file>.cbl` (fixed format, no `-free`); `sub_program/` must also compile and link its subprograms, `json_generate/` and `xml_generate/` need JSON and XML support, `report_writer/` writes `report.txt`, and `sql/` needs esqlOC preprocessing, `-locsql` and PostgreSQL.

## Input fidelity

COBOL `PIC X` input keeps its spaces and an empty field is valid. FastAPI's `Form()` parameters turn an empty field into "missing" (a 422 for a required field, the default otherwise), so read form input with a `form: CobolForm` parameter (from `app.forms`): values arrive exactly as typed, `""` stays `""`, and an omitted field is absent. Never trim input in shared code. `CobolForm` caps the body at 64 KiB (413) and the form at 100 fields (400), and refuses file uploads (400). Query parameters (`Query()`) already keep `""` and spaces.

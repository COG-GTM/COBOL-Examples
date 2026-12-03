"""Port of sql/sql_example.cbl: an account browser over three SQL cursors.

The original connects to PostgreSQL through esqlOC/ODBC. This port runs the same
three cursor queries against an in-memory SQLite database seeded from
``sql/create_test_db.sql``, with PostgreSQL ``LIKE`` semantics (case sensitive,
``\\`` escapes) so the results match the original.
"""

import json
import re
import sqlite3
from collections.abc import Iterator
from dataclasses import dataclass, field

from fastapi import APIRouter, Request
from fastapi.responses import HTMLResponse

from app import catalog
from app.forms import MAX_FORM_BYTES, CobolForm
from app.templating import templates

router = APIRouter()

SEED_SCRIPT = "sql/create_test_db.sql"
# The page replays every input on each request; this bounds that work.
MAX_INPUTS = 200
# A typed line is kept to the input box's maxlength; the next post must still fit
# under the form cap with the history and one such line (up to 9 bytes a char).
MAX_LINE = 256
HISTORY_BUDGET = MAX_FORM_BYTES - 4096

_COLUMNS = "ID, FIRST_NAME, LAST_NAME, PHONE, ADDRESS, IS_ENABLED, CREATE_DT, MOD_DT"
ACCOUNT_ALL_CUR = f"SELECT {_COLUMNS} FROM ACCOUNTS ORDER BY ID"
ACCOUNT_DISABLED_CUR = f"SELECT {_COLUMNS} FROM ACCOUNTS WHERE IS_ENABLED = 'N' ORDER BY ID"
ACCOUNT_QUERY_CUR = (
    f"SELECT {_COLUMNS} FROM ACCOUNTS WHERE "
    "FIRST_NAME LIKE :v ESCAPE '\\' OR LAST_NAME LIKE :v ESCAPE '\\' "
    "OR PHONE LIKE :v ESCAPE '\\' OR ADDRESS LIKE :v ESCAPE '\\' ORDER BY ID"
)

MENU = (
    " \n"
    "1) Display all accounts\n"
    "2) Display disabled accounts\n"
    "3) Query accounts\n"
    "4) Exit\n"
    "Selection: "
)
TABLE_HEADER = (
    " \n"
    "ACCOUNTS:\n"
    " \n"
    " ID   | First    | Last     | Phone      | Address                | Enabled \n"
    "------|----------|----------|------------|------------------------|---------\n"
)


def sqlite_seed_script(postgres_sql: str) -> str:
    """Translate the PostgreSQL seed script to SQLite.

    ``CREATE DATABASE`` and the psql ``\\c`` meta-command have no SQLite
    equivalent (the connection is the database); ``serial`` becomes an
    ``INTEGER`` rowid key and ``now()`` becomes ``CURRENT_TIMESTAMP``.
    """
    lines = [
        line
        for line in postgres_sql.splitlines()
        if not re.match(r"\s*(CREATE DATABASE\b|\\c\b)", line, re.IGNORECASE)
    ]
    parts = re.split(r"('(?:[^']|'')*')", "\n".join(lines))
    for i in range(0, len(parts), 2):
        code = re.sub(r"\bserial\b", "integer", parts[i], flags=re.IGNORECASE)
        parts[i] = re.sub(r"\bnow\(\)", "CURRENT_TIMESTAMP", code, flags=re.IGNORECASE)
    return "".join(parts)


_ONE, _ANY = object(), object()


def postgres_like(pattern: str | None, value: str | None, escape: str = "\\") -> bool | None:
    """``value LIKE pattern ESCAPE escape`` as PostgreSQL evaluates it: case sensitive.

    Greedy wildcard matching with one backtrack point, so a pattern of many
    ``%`` stays O(len(pattern) * len(value)).
    """
    if pattern is None or value is None:
        return None
    tokens: list[object] = []
    chars = iter(pattern)
    for c in chars:
        if c == escape:
            tokens.append(next(chars, ""))
        else:
            tokens.append({"%": _ANY, "_": _ONE}.get(c, c))
    p = v = 0
    star, mark = -1, 0
    while v < len(value):
        if p < len(tokens) and (tokens[p] is _ONE or tokens[p] == value[v]):
            p, v = p + 1, v + 1
        elif p < len(tokens) and tokens[p] is _ANY:
            star, mark, p = p, v, p + 1
        elif star >= 0:
            mark += 1
            p, v = star + 1, mark
        else:
            return False
    while p < len(tokens) and tokens[p] is _ANY:
        p += 1
    return p == len(tokens)


def connect() -> sqlite3.Connection:
    conn = sqlite3.connect(":memory:")
    # SQLite's own LIKE ignores ASCII case unless built with case_sensitive_like.
    conn.create_function("like", 2, postgres_like, deterministic=True)
    conn.create_function("like", 3, postgres_like, deterministic=True)
    conn.executescript(sqlite_seed_script(catalog.read_source(SEED_SCRIPT)))
    return conn


def pic_x(value: object, size: int) -> str:
    """MOVE to PIC X(size): GnuCOBOL counts bytes, so UTF-8 text is cut and padded by byte.

    A character split by the cut is dropped (the original passes the stray byte on).
    """
    text = str(value).encode()[:size].decode(errors="ignore")
    return text + " " * (size - len(text.encode()))


def pic_9(value: int, size: int) -> str:
    return str(abs(int(value)) % 10**size).zfill(size)


def display_comp5_s9_4(value: int) -> str:
    # A 2-byte COMP-5 field holds up to 32767, so DISPLAY shows a sign and 5 digits.
    return ("-" if value < 0 else "+") + str(abs(value)).zfill(5)


def account_line(row: tuple) -> str:
    account_id, first, last, phone, address, enabled = row[:6]
    return " | ".join(
        (
            pic_9(account_id, 5),
            pic_x(first, 8),
            pic_x(last, 8),
            pic_x(phone, 10),
            pic_x(address, 22),
            pic_x(enabled, 1),
        )
    )


def accounts_table(rows: list[tuple]) -> str:
    return TABLE_HEADER + "".join(account_line(row) + "\n" for row in rows[:100])


def search_value(search_string: str) -> tuple[str, int]:
    """``string '%' function trim(ws-search-string) '%'`` into PIC X(50), and its length."""
    trimmed = search_string.strip(" ")
    text = pic_x("%" + trimmed + "%", 50)
    return text, len(text.rstrip(" ").encode())


@dataclass
class Step:
    """One piece of the program's terminal session: output text or an input line."""

    kind: str  # "out" or "in"
    text: str


@dataclass
class Session:
    steps: list[Step] = field(default_factory=list)
    prompt: str | None = None  # what the next ACCEPT is waiting for, None once it stopped

    @property
    def output(self) -> str:
        """What the program writes to stdout (no input echo)."""
        return "".join(s.text for s in self.steps if s.kind == "out")

    @property
    def transcript(self) -> str:
        """The terminal view: output with each typed line echoed after its prompt."""
        return "".join(s.text if s.kind == "out" else s.text + "\n" for s in self.steps)


class _NeedInput(Exception):
    def __init__(self, prompt: str):
        self.prompt = prompt


def run(inputs: list[str]) -> Session:
    """Run the program on the given input lines, stopping at the first ACCEPT without one."""
    session = Session()
    lines: Iterator[str] = iter(inputs)

    def out(text: str) -> None:
        session.steps.append(Step("out", text))

    def accept(size: int, prompt: str) -> str:
        line = next(lines, None)
        if line is None:
            raise _NeedInput(prompt)
        session.steps.append(Step("in", line))
        return pic_x(line, size)

    conn = connect()
    try:
        _main(conn, out, accept)
    except _NeedInput as need:
        session.prompt = need.prompt
    finally:
        conn.close()
    return session


def _main(conn: sqlite3.Connection, out, accept) -> None:
    out(" \nCOBOL SQL DB Example Program\n----------------------------\n \n")
    while True:
        out(MENU)
        choice = accept(1, "Selection")
        if choice == "1":
            out(accounts_table(conn.execute(ACCOUNT_ALL_CUR).fetchall()))
        elif choice == "2":
            out(accounts_table(conn.execute(ACCOUNT_DISABLED_CUR).fetchall()))
        elif choice == "3":
            _query_accounts(conn, out, accept)
        elif choice == "4":
            break
        else:
            out("Please make a selection between 1-4\n")
    out("Disconnected.\n \n")


def _query_accounts(conn: sqlite3.Connection, out, accept) -> None:
    again = True
    while again:
        out(" \nEnter search value: ")
        text, length = search_value(accept(48, "Search value"))
        out(f"Search value: {text}\nLength: {display_comp5_s9_4(length)}\n")
        rows = conn.execute(ACCOUNT_QUERY_CUR, {"v": text.encode()[:length].decode()}).fetchall()
        out(accounts_table(rows))
        out(" \nSearch again? (Y/[N]) ")
        again = accept(1, "Search again").upper() == "Y"


def form_encoded_size(text: str) -> int:
    """Bytes a browser sends for ``text`` in an urlencoded form (WHATWG keeps ``*-._``)."""
    return sum(
        1 if c.isascii() and (c.isalnum() or c in "*-._ ") else 3 * len(c.encode()) for c in text
    )


def _history_too_big(history: list[str]) -> bool:
    return form_encoded_size(json.dumps(history)) > HISTORY_BUDGET


def _page(request: Request, inputs: list[str], limit_reached: bool = False):
    return templates.TemplateResponse(
        request,
        "examples/sql/sql_example.html",
        {
            "example": catalog.find("sql-example"),
            "session": run(inputs),
            "history": json.dumps(inputs),
            "limit_reached": limit_reached,
            "max_line": MAX_LINE,
        },
    )


@router.get("/examples/sql-example", response_class=HTMLResponse)
def sql_example(request: Request):
    return _page(request, [])


def _is_utf8_text(value: object) -> bool:
    # JSON can carry lone surrogates ("\\ud800"), which have no UTF-8 bytes.
    return isinstance(value, str) and not re.search("[\\ud800-\\udfff]", value)


@router.post("/examples/sql-example", response_class=HTMLResponse)
def sql_example_input(request: Request, form: CobolForm):
    try:
        history = json.loads(form.get("history", "[]"))
    except ValueError:
        history = []
    if not isinstance(history, list) or not all(_is_utf8_text(h) for h in history):
        history = []
    history = history[:MAX_INPUTS]
    line = form.get("line")
    if line is not None and len(history) < MAX_INPUTS:
        history.append(line.replace("\r", "").split("\n")[0][:MAX_LINE])
    limit_reached = len(history) >= MAX_INPUTS or _history_too_big(history)
    return _page(request, history, limit_reached=limit_reached)

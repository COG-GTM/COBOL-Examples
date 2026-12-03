import json
import re
from html import unescape

import pytest

from app.examples.sql import run, search_value, sqlite_seed_script
from tests.conftest import fixture

# Inputs fed to the real program (esqlOC + cobc -x + PostgreSQL seeded from
# sql/create_test_db.sql); each fixture is its stdout. PostgreSQL has no
# CREATE DATABASE IF NOT EXISTS: run `createdb cobol_db_example`, then the seed
# without its CREATE DATABASE and \c lines.
CASES = {
    "menu": ["1", "2", "4"],
    "search_empty": ["3", "", "n", "4"],
    "search_spaces": ["3", "     ", "N", "4"],
    "search_case": ["3", "tester", "y", "john", "Y", "JOHN", "yes", "John", "x", "4"],
    "search_wild": ["3", "_", "y", "%", "y", "St_ ", "y", "1555555", "y", "Tester1_", "n", "4"],
    "search_escape": ["3", "\\", "y", "Fake\\ St", "y", "\\%", "y", "a\\_b", "n", "4"],
    "search_long": ["3", "x" * 60, "n", "3", " " * 47 + "Nowhere", "n", "4"],
    "search_inner": ["3", "Fake St", "n", "3", "  Rock St, Nowhere  ", " y", "4"],
    "bad_menu": ["", " 1", "12", "5", "a", "1x", "4"],
    "search_utf8": ["3", "café", "n", "3", "é" * 30, "n", "é", "4"],
}
SESSION = ["1", "3", "Tester1", "y", "  Nowhere  ", "N", "5", "", "4"]


@pytest.mark.parametrize("name", CASES)
def test_output_matches_cobc(name):
    session = run(CASES[name])
    assert session.output == fixture(f"sql/{name}.txt")
    assert session.prompt is None


def test_transcript_matches_a_terminal_session():
    assert run(SESSION).transcript == fixture("sql/session_transcript.txt")


def test_run_stops_at_the_next_accept():
    assert run([]).prompt == "Selection"
    assert run([]).output.endswith("4) Exit\nSelection: ")
    assert run(["3"]).prompt == "Search value"
    assert run(["3", "Bob"]).prompt == "Search again"
    assert run(["3", "Bob", "y"]).prompt == "Search value"
    assert run(["3", "Bob", ""]).prompt == "Selection"


def test_search_value_is_trimmed_wrapped_and_measured():
    assert search_value("  Tester1  ".ljust(48)) == ("%Tester1%".ljust(50), 9)
    assert search_value(" " * 48) == ("%%".ljust(50), 2)
    assert search_value("x" * 48) == ("%" + "x" * 48 + "%", 50)
    assert search_value("café".ljust(43)) == ("%café%".ljust(49), 7)


def test_seed_script_loads_every_account():
    import sqlite3

    from app import catalog

    conn = sqlite3.connect(":memory:")
    conn.executescript(sqlite_seed_script(catalog.read_source("sql/create_test_db.sql")))
    rows = conn.execute("SELECT id, first_name, is_enabled, create_dt FROM accounts").fetchall()
    assert [r[:3] for r in rows[:2]] == [(1, "John", "Y"), (2, "Mike", "Y")]
    assert len(rows) == 11
    assert all(r[3] for r in rows)


def _terminal(html: str) -> str:
    return unescape(re.search(r'<pre class="output terminal"[^>]*>(.*?)</pre>', html, re.S)[1])


def _history(html: str) -> str:
    return unescape(re.search(r'name="history" value="([^"]*)"', html)[1])


def test_page_starts_at_the_menu(client):
    response = client.get("/examples/sql-example")
    assert response.status_code == 200
    assert _terminal(response.text) == run([]).transcript
    assert json.loads(_history(response.text)) == []
    assert "not been ported yet" not in response.text
    assert "/examples/sql-example/source?file=0" in response.text


def test_page_walks_a_full_session(client):
    history = "[]"
    for line in SESSION:
        response = client.post("/examples/sql-example", data={"history": history, "line": line})
        assert response.status_code == 200
        if line != SESSION[-1]:
            history = _history(response.text)
    assert _terminal(response.text) == fixture("sql/session_transcript.txt")
    assert "The program has ended." in response.text
    assert 'name="line"' not in response.text


def test_page_keeps_empty_and_spaced_input(client):
    history = json.dumps(["3"])
    response = client.post("/examples/sql-example", data={"history": history, "line": "   "})
    assert json.loads(_history(response.text)) == ["3", "   "]
    assert "Search value: %%" in _terminal(response.text)
    response = client.post("/examples/sql-example", data={"history": "[]", "line": ""})
    assert "Please make a selection between 1-4" in _terminal(response.text)


def test_page_ignores_a_tampered_history(client):
    response = client.post("/examples/sql-example", data={"history": "{bad", "line": "2"})
    assert response.status_code == 200
    assert json.loads(_history(response.text)) == ["2"]


def test_page_ignores_a_history_with_lone_surrogates(client):
    response = client.post(
        "/examples/sql-example", data={"history": '["3", "\\ud800"]', "line": "2"}
    )
    assert response.status_code == 200
    assert json.loads(_history(response.text)) == ["2"]


def test_page_caps_the_replayed_history(client):
    from app.examples.sql import MAX_INPUTS

    history = json.dumps(["1"] * (MAX_INPUTS + 50))
    response = client.post("/examples/sql-example", data={"history": history, "line": "2"})
    assert response.status_code == 200
    assert _terminal(response.text) == run(["1"] * MAX_INPUTS).transcript
    assert "input limit" in response.text
    assert 'name="line"' not in response.text


@pytest.mark.parametrize("char", ["\x01", "~"])
def test_page_stops_before_the_history_outgrows_the_form_cap(client, char):
    from app.examples.sql import MAX_LINE, form_encoded_size
    from app.forms import MAX_FORM_BYTES

    line = char * MAX_LINE
    history = "[]"
    for _ in range(100):
        response = client.post("/examples/sql-example", data={"history": history, "line": line})
        assert response.status_code == 200
        if 'name="line"' not in response.text:
            break
        history = _history(response.text)
        assert len(json.loads(history)[-1]) == MAX_LINE
        next_post = f"history={history}&line={'\uffff' * MAX_LINE}"
        assert form_encoded_size(next_post) <= MAX_FORM_BYTES
    assert "input limit" in response.text


def test_pages_never_show_the_connection_password(client):
    from app import catalog

    pages = [client.get("/examples/sql-example").text]
    sources = catalog.find("sql-example").sources
    responses = [client.get(f"/examples/sql-example/source?file={i}") for i in range(len(sources))]
    assert all(r.status_code == 200 for r in responses)
    pages += [r.text for r in responses]
    assert all("PWD=password" not in html for html in pages)
    assert sum("PWD=****" in html for html in pages) == 2


@pytest.mark.parametrize(
    ("text", "sent"),
    [("aZ09*-._", "aZ09*-._"), (" ", "+"), ("~", "%7E"), ('"', "%22"), ("é", "%C3%A9")],
)
def test_form_encoded_size_matches_what_browsers_send(text, sent):
    from app.examples.sql import form_encoded_size

    assert form_encoded_size(text) == len(sent)
    assert form_encoded_size("😀") == len("%F0%9F%98%80")


def test_like_is_case_sensitive_and_honors_escapes():
    from app.examples.sql import connect

    conn = connect()
    one = lambda sql: conn.execute(sql).fetchone()[0]  # noqa: E731
    assert one("SELECT 'a' LIKE 'A'") == 0
    assert one("SELECT 'John' LIKE 'J_hn%'") == 1
    assert one("SELECT 'a%b' LIKE 'a\\%b' ESCAPE '\\'") == 1
    assert one("SELECT 'axb' LIKE 'a\\%b' ESCAPE '\\'") == 0
    assert one("SELECT NULL LIKE 'a'") is None


def test_like_matches_a_regex_reference_and_never_backtracks_badly():
    import itertools
    import time

    from app.examples.sql import postgres_like

    def reference(pattern, value):
        regex = "".join({"%": ".*", "_": "."}.get(c) or re.escape(c) for c in pattern)
        return re.fullmatch(regex, value, re.DOTALL) is not None

    for n in range(5):
        for pattern in map("".join, itertools.product("a%_", repeat=n)):
            for value in ["", "a", "b", "ab", "aa", "aba", "baab"]:
                assert postgres_like(pattern, value) == reference(pattern, value), (pattern, value)
    start = time.perf_counter()
    assert not postgres_like("%a" * 24 + "%b", "a" * 50)
    assert time.perf_counter() - start < 0.1


def test_seed_translation_keeps_quoted_values():
    import sqlite3

    script = sqlite_seed_script(
        "CREATE TABLE t (\n\tid serial not null,\n\tx varchar,\n\ty varchar,\n"
        "\tz timestamp, primary key (id));\n"
        "INSERT INTO t (x, y, z) VALUES ('1 Serial St', 'it''s now()', now());"
    )
    conn = sqlite3.connect(":memory:")
    conn.executescript(script)
    row = conn.execute("SELECT id, x, y, z FROM t").fetchone()
    assert row[:3] == (1, "1 Serial St", "it's now()")
    assert re.fullmatch(r"\d{4}-\d\d-\d\d \d\d:\d\d:\d\d", row[3])

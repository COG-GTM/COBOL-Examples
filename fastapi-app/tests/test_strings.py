import html
import re
from dataclasses import replace

import pytest

from app.examples import strings
from tests.conftest import FIXTURES, fixture


def output(response) -> str:
    assert response.status_code == 200
    text = response.text.split('<pre class="output" data-testid="output">', 1)[1]
    return html.unescape(text.split("</pre>", 1)[0])


def terminal(name: str) -> str:
    """A fixture as raw cobc output bytes, shown as a terminal shows them."""
    return (FIXTURES / "strings" / f"{name}.txt").read_bytes().decode("utf-8", errors="replace")


def screen(response) -> str:
    assert response.status_code == 200
    text = response.text.split('data-testid="screen"', 1)[1].split(">", 1)[1]
    text = re.sub(r"<[^>]+>", "", text.split("</pre>", 1)[0])
    return html.unescape(text)


def test_trim_matches_cobc(client):
    assert output(client.get("/examples/trim")) == fixture("strings/trim.txt")


@pytest.mark.parametrize(
    ("value", "name"),
    [
        ("  COBOL  rocks ", "trim-custom-1"),
        ("", "trim-custom-2"),
        ("abcdefghijklmnopqrstuvwxyz0123", "trim-custom-3"),
    ],
)
def test_trim_with_another_value_matches_cobc(client, value, name):
    response = client.post("/examples/trim", data={"value": value})
    assert output(response) == fixture(f"strings/{name}.txt")


def test_unstring_matches_cobc(client):
    assert output(client.get("/examples/unstring")) == fixture("strings/unstring.txt")


@pytest.mark.parametrize(
    ("simple", "single", "multi", "name"),
    [
        ("  one  two three", "a<<b>>c!d|e  ", "<x>y!z|w<<<", "unstring-custom-1"),
        ("", "", "", "unstring-custom-2"),
        ("single", "123456789012345|>", "abc", "unstring-custom-3"),
    ],
)
def test_unstring_with_other_sources_matches_cobc(client, simple, single, multi, name):
    data = {"simple": simple, "single": single, "multi": multi}
    assert output(client.post("/examples/unstring", data=data)) == fixture(f"strings/{name}.txt")


def test_is_numeric_runs_the_default_input(client):
    assert output(client.get("/examples/is-numeric")) == fixture("strings/is-numeric-readme.txt")


@pytest.mark.parametrize(
    ("lines", "name"),
    [
        (("123", "123", "123"), "readme"),
        (("  42", "4 2", "  42  "), "spaces"),
        (("12345678901234", "12345678901234", " 0012345678x"), "overflow"),
        (("", "", ""), "blank"),
        (("-12", "abc", "12 34"), "signs"),
    ],
)
def test_is_numeric_matches_cobc(client, lines, name):
    data = dict(zip(("plain", "justified", "trimmed"), lines, strict=True))
    response = client.post("/examples/is-numeric", data=data)
    assert output(response) == fixture(f"strings/is-numeric-{name}.txt")


def test_numval_runs_the_default_input(client):
    assert output(client.get("/examples/numval")) == fixture("strings/numval-readme.txt")


@pytest.mark.parametrize(
    ("first", "second", "name"),
    [
        ("12.5", "7", "readme"),
        ("5CR", "0", "credit"),
        ("5cr", "1", "lower-credit"),
        ("12345678CR", "0", "trailing-credit"),
        ("1-2", "3.9", "sign-inside"),
        ("1,000", "5", "comma"),
        ("99999.99999", "9999999999", "largest"),
        ("-0.1", "0", "tenth"),
        (".00001", "0", "tiny"),
        ("", "", "blank"),
        ("abc", "12a", "junk"),
        ("  12.75- ", "1,2", "trailing-sign"),
        ("9999999999", "9999999999", "big"),
    ],
)
def test_numval_matches_cobc(client, first, second, name):
    response = client.post("/examples/numval", data={"first": first, "second": second})
    assert output(response) == fixture(f"strings/numval-{name}.txt")


def test_comp_runs_the_default_input(client):
    assert output(client.get("/examples/comp-test")) == fixture("strings/comp-readme.txt")


@pytest.mark.parametrize(
    ("line", "name"),
    [
        ("5", "readme"),
        ("1234", "overflow"),
        ("-7", "negative"),
        ("a1", "junk"),
        ("", "blank"),
        ("12.9", "fraction"),
        ("1,2", "comma"),
        (" 4 2", "spaced"),
    ],
)
def test_comp_matches_cobc(client, line, name):
    response = client.post("/examples/comp-test", data={"input": line})
    assert output(response) == fixture(f"strings/comp-{name}.txt")


def test_display_draws_the_screen_cobc_draws(client):
    response = client.get("/examples/display-test")
    lines = [line.rstrip() for line in screen(response).split("\n")][: strings.SCREEN_LINES]
    assert "\n".join(lines) + "\n" == fixture("strings/display-test.txt")
    assert "WITH BELL rang the terminal bell." in response.text


def test_display_colors_match_cobc(client):
    # cobc's last DISPLAY: foreground 6 (curses yellow, ESC[33m) on background 3 (cyan, ESC[46m).
    row = fixture("strings/display-test-ansi.txt").split("\n")[9]
    assert "\x1b[33m\x1b[46mhello world" in row
    html_text = client.get("/examples/display-test").text
    assert '<span style="color: #c19c00; background: #3a96dd;">hello world</span>' in html_text


def test_display_steps_through_the_statements(client):
    empty = screen(client.get("/examples/display-test?step=0"))
    assert empty.strip() == ""
    first = screen(client.get("/examples/display-test?step=1")).split("\n")
    assert first[4].rstrip() == "    hello world"
    assert all(line.strip() == "" for i, line in enumerate(first) if i != 4)
    before_exit = client.get("/examples/display-test?step=6")
    assert strings.EXIT_MESSAGE not in before_exit.text
    assert "WITH BELL" in before_exit.text
    assert "WITH BELL rang" not in client.get("/examples/display-test?step=4").text


def screen_text(monkeypatch, statements) -> list[str]:
    monkeypatch.setattr(strings, "DISPLAY_STATEMENTS", tuple(statements))
    rows = strings.run_display(len(statements))
    return ["".join(span.text for span in row) for row in rows]


def test_display_blank_line_and_erase_eol_clear_the_row(monkeypatch):
    blank_line, erase_eol = strings.DISPLAY_STATEMENTS[2:4]
    prefill = [strings.DisplayStatement("", 7, 20), strings.DisplayStatement("", 8, 10)]
    cleared = screen_text(monkeypatch, [*prefill, blank_line, erase_eol])
    assert cleared[6] == "    hello world".ljust(80)
    assert cleared[7] == "    hello world".ljust(80)
    plain = [replace(blank_line, blank_line=False), replace(erase_eol, erase_eol=False)]
    kept = screen_text(monkeypatch, [*prefill, *plain])
    assert kept[6].rstrip() == "    hello world    hello world"
    assert kept[7].rstrip() == "    hello worldworld"


def test_every_strings_example_is_ported(client):
    for slug in ("trim", "unstring", "is-numeric", "numval", "comp-test", "display-test"):
        response = client.get(f"/examples/{slug}")
        assert response.status_code == 200
        assert "not been ported yet" not in response.text
        assert f"/examples/{slug}/source?file=0" in response.text


def test_form_input_keeps_spaces_and_empty_fields(client):
    response = client.post(
        "/examples/is-numeric", data={"plain": "", "justified": " ", "trimmed": "  7"}
    )
    assert 'name="plain" value=""' in response.text
    assert 'name="trimmed" value="  7"' in response.text


@pytest.mark.parametrize(("line", "expected"), [("1\u00b2", "001"), ("\u00b2", "000")])
def test_only_ascii_digits_are_digits(line, expected):
    assert strings.accept_unsigned(line, 3) == expected
    assert strings.numval("\u00b2".ljust(10)) == 0


def test_display_comp_2_drops_one_exponent_zero():
    assert strings.display_comp_2(1.2345678901234567e17) == "1.234567890123457E+17"
    assert strings.display_comp_2(1e-6) == "1E-6"
    assert strings.display_comp_2(0.0) == "0"


@pytest.mark.parametrize(
    ("value", "name"),
    [("  José  Ñandú ", "trim-utf8-1"), ("ñandú ñandú ñandú ñandú ñandú", "trim-utf8-2")],
)
def test_trim_counts_utf8_bytes_like_cobc(client, value, name):
    assert output(client.post("/examples/trim", data={"value": value})) == terminal(name)


@pytest.mark.parametrize(
    ("simple", "single", "multi", "name"),
    [
        ("José Ñandú", "á<<é>í!ó|ú", "ñ<ü>ç!ß|ø<<", "unstring-utf8-1"),
        ("Ñandú", "ñandúñandúñandú|x", "José", "unstring-utf8-2"),
    ],
)
def test_unstring_counts_utf8_bytes_like_cobc(client, simple, single, multi, name):
    data = {"simple": simple, "single": single, "multi": multi}
    assert output(client.post("/examples/unstring", data=data)) == terminal(name)


@pytest.mark.parametrize(
    ("lines", "name"),
    [
        (["José", "Ñandú", " Ñandú "], "is-numeric-utf8"),
        (["ñandúñandú", "ñandúñandú", "１２３"], "is-numeric-utf8-long"),
    ],
)
def test_is_numeric_counts_utf8_bytes_like_cobc(client, lines, name):
    data = dict(zip(["plain", "justified", "trimmed"], lines, strict=True))
    assert output(client.post("/examples/is-numeric", data=data)) == terminal(name)


@pytest.mark.parametrize(
    ("first", "second", "name"),
    [
        ("Ñandú", "12", "numval-utf8"),
        ("5é", "é5", "numval-utf8-digits"),
        ("123456789é", "123456789é", "numval-utf8-cut"),
    ],
)
def test_numval_counts_utf8_bytes_like_cobc(client, first, second, name):
    data = {"first": first, "second": second}
    assert output(client.post("/examples/numval", data=data)) == terminal(name)


@pytest.mark.parametrize(
    ("line", "name"),
    [("é5", "comp-utf8"), ("5é", "comp-utf8-after"), ("１", "comp-utf8-fullwidth")],
)
def test_comp_counts_utf8_bytes_like_cobc(client, line, name):
    assert output(client.post("/examples/comp-test", data={"input": line})) == terminal(name)

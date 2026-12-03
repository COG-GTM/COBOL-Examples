import re

import pytest

from app.examples.screen import (
    CANVAS_LINES,
    MOUSE_COLUMNS,
    MOUSE_LINES,
    Paint,
    accept_console,
    accept_screen,
    accept_secure_screen,
    screen_size_screen,
    typed_into_field,
)
from tests.conftest import FIXTURES, fixture

ANSI_TO_COBOL = {0: 0, 1: 4, 2: 2, 3: 6, 4: 1, 5: 5, 6: 3, 7: 7}


def captured(name: str) -> str:
    """A ``tmux capture-pane`` fixture without its trailing blank lines."""
    rows = [row.rstrip() for row in fixture(f"screen/{name}").split("\n")]
    while rows and not rows[-1]:
        rows.pop()
    return "\n".join(rows)


def ansi_cells(text: str, lines: int, columns: int):
    """Parse ``tmux capture-pane -e`` output into (char, background, foreground, bold)
    cells, with curses colors numbered as COBOL numbers them. Attributes carry over from
    one line to the next."""
    cells = []
    bg, fg, bold = 0, 7, False
    for row_text in text.split("\n")[:lines]:
        row = []
        for token in re.split(r"(\x1b\[[0-9;]*m)", row_text):
            if token.startswith("\x1b["):
                for code in map(int, token[2:-1].split(";") or [0]):
                    if code == 0:
                        bg, fg, bold = 0, 7, False
                    elif code == 1:
                        bold = True
                    elif 30 <= code <= 37:
                        fg = ANSI_TO_COBOL[code - 30]
                    elif 40 <= code <= 47:
                        bg = ANSI_TO_COBOL[code - 40]
            else:
                row.extend((char, bg, fg, bold) for char in token)
        row.extend((" ", bg, fg, bold) for _ in range(columns - len(row)))
        cells.append(row[:columns])
    return cells


def model_cells(screen):
    return [
        [
            (
                char,
                0 if style.background is None else style.background,
                7 if style.foreground is None else style.foreground,
                style.highlight,
            )
            for char, style in row
        ]
        for row in screen.cells
    ]


def assert_same_colors(screen, fixture_name):
    expected = ansi_cells(fixture(f"screen/{fixture_name}"), MOUSE_LINES, MOUSE_COLUMNS)
    actual = model_cells(screen)
    for line, (want, got) in enumerate(zip(expected, actual, strict=True), start=1):
        # A trailing blank after a reset reads as default colors, so compare backgrounds of
        # visible cells and of painted ones.
        for column, (w, g) in enumerate(zip(want, got, strict=True), start=1):
            assert (w[0], w[1]) == (g[0], g[1]), (line, column, w, g)
            if w[0] != " ":
                assert w == g, (line, column, w, g)


# accept.cbl


@pytest.mark.parametrize(
    ("typed", "name"),
    [
        ("test", "accept_console.txt"),
        ("", "accept_console_empty.txt"),
        ("   leading spaces and more than sixteen", "accept_console_long.txt"),
    ],
)
def test_accept_console_matches_cobc(typed, name):
    assert "\n".join(accept_console(typed)) + "\n" == fixture(f"screen/{name}")


@pytest.mark.parametrize(
    ("timeout", "auto_skip", "no_echo", "upper", "name"),
    [
        ("", "1234567890123456", "test", "Test me", "accept_screen.txt"),
        (
            "  hi there",
            "short",
            "abcdefghijklmnopqrstuvwxyz",
            "mIxEd-case_9 é",
            "accept_screen_edges.txt",
        ),
        ("aéb", "12345678901234ü", "ñx", "aéb", "accept_screen_bytes.txt"),
    ],
)
def test_accept_screen_matches_cobc(timeout, auto_skip, no_echo, upper, name):
    assert accept_screen(timeout, auto_skip, no_echo, upper).text() == captured(name)


def test_accept_console_cuts_the_field_at_sixteen_bytes():
    """The real output is raw bytes; a character split at byte 16 shows as U+FFFD."""
    lines = (FIXTURES / "screen/accept_console_multibyte.bin").read_bytes().splitlines()
    expected = [line.decode("utf-8", errors="replace") for line in lines]
    assert accept_console("é" * 9)[1] == expected[0]
    assert accept_console("a" + "é" * 8)[1] == expected[1]


def test_typing_past_a_field_overwrites_its_last_position():
    assert typed_into_field("abcdefghijklmnopqrstuvwxyz") == "abcdefghijklmnoz"
    assert typed_into_field("é") == " " * 16


def test_accept_page_runs_the_program(client):
    page = client.get("/examples/accept")
    assert page.status_code == 200
    assert "not been ported yet" not in page.text

    response = client.post(
        "/examples/accept",
        data={
            "simple": "  two",
            "timeout": "",
            "auto_skip": "abc",
            "no_echo": "secret",
            "upper": "Up",
        },
    )
    assert response.status_code == 200
    assert "Simple accept. Enter a value:   two\n" in response.text
    assert "You entered:   two" + " " * 11 + "\n" in response.text
    assert "Enter a value: UP" in response.text
    assert "You entered: secret" in response.text
    assert "end of program, please press a key to exit" in response.text


def test_accept_page_keeps_empty_fields(client):
    response = client.post("/examples/accept", data={"simple": ""})
    assert response.status_code == 200
    assert "You entered:                 \n" in response.text


def test_accept_page_rejects_more_than_sixteen_auto_skip_positions(client):
    response = client.post(
        "/examples/accept", data={"simple": "keep me", "auto_skip": "a" * 15 + "é"}
    )
    assert response.status_code == 422
    assert "type at most 16" in response.text
    assert 'value="keep me"' in response.text
    assert 'data-testid="terminal"' not in response.text


def test_accept_page_rejects_control_characters_in_screen_fields(client):
    response = client.post("/examples/accept", data={"upper": "a\tb"})
    assert response.status_code == 422
    assert "Control characters" in response.text


# accept-secure.cbl


@pytest.mark.parametrize(
    ("password", "name"),
    [
        ("password", "accept_secure.txt"),
        ("", "accept_secure_empty.txt"),
        ("  pass word abcdefghijklmn", "accept_secure_overflow.txt"),
        ("aébcdefghijklmnopq", "accept_secure_bytes.txt"),
    ],
)
def test_accept_secure_matches_cobc(password, name):
    assert accept_secure_screen(password).text() == captured(name)


def test_accept_secure_page_runs_the_program(client):
    assert "Enter password:" in client.get("/examples/accept-secure").text
    response = client.post("/examples/accept-secure", data={"password": "password"})
    assert response.status_code == 200
    assert "Enter password: ******** " in response.text
    assert "\n   You entered: password" in response.text
    assert 'value="password"' not in response.text


# get_screen_size.cbl


@pytest.mark.parametrize(
    ("sizes", "name"),
    [
        ([(24, 80)], "screen_size_80x24_read1.txt"),
        ([(24, 80)] * 4, "screen_size_80x24_read4.txt"),
        ([(24, 80)] * 7, "screen_size_80x24_read7.txt"),
        ([(10, 40)], "screen_size_40x10_read1.txt"),
        ([(10, 40)] * 7, "screen_size_40x10_read7.txt"),
    ],
)
def test_screen_size_matches_cobc(sizes, name):
    assert screen_size_screen(sizes).text() == captured(name)


RESIZES = [(24, 80), (24, 50), (30, 100), (30, 300), (20, 60), (11, 45), (40, 120)]


@pytest.mark.parametrize("step", range(1, 8))
def test_screen_size_with_resizes_matches_cobc(step):
    screen = screen_size_screen(RESIZES[:step])
    assert screen.text() == captured(f"screen_size_resized_read{step}.txt")
    assert (screen.lines, screen.columns) == RESIZES[step - 1]


def test_screen_size_page_steps_through_the_reads(client):
    start = client.get("/examples/screen-size")
    assert start.status_code == 200
    assert "Run the program" in start.text

    first = client.get("/examples/screen-size", params={"columns": "80", "lines": "24"})
    assert "Columns:  80" in first.text
    assert "Terminal (80 × 24)" in first.text
    assert 'name="sizes" value="80x24"' in first.text
    assert 'name="columns" value="80"' in first.text
    assert 'name="lines" value="24"' in first.text

    params = {"sizes": "80x24,50x24,100x30", "columns": "300", "lines": "30"}
    call = client.get("/examples/screen-size", params=params)
    assert "Using &#39;CBL_GET_SCR_SIZE&#39; to get screen size:" in call.text
    assert "Columns:  44" in call.text

    done = client.get(
        "/examples/screen-size",
        params={"sizes": "80x24,80x24,80x24,80x24,80x24,80x24", "columns": "80", "lines": "24"},
    )
    assert "Done." in done.text
    assert "Run it again" in done.text


@pytest.mark.parametrize(
    "params",
    [
        {"columns": "39", "lines": "24"},
        {"columns": "80", "lines": "301"},
        {"columns": "abc", "lines": "24"},
        {"columns": "²", "lines": "24"},
        {"columns": "9" * 5000, "lines": "24"},
        {"sizes": "80x24,nope", "columns": "80", "lines": "24"},
        {"sizes": "80x24,8²x24", "columns": "80", "lines": "24"},
    ],
)
def test_screen_size_page_rejects_bad_sizes(client, params):
    response = client.get("/examples/screen-size", params=params)
    assert response.status_code == 422
    assert 'role="alert"' in response.text


def test_screen_size_page_keeps_the_run_after_a_bad_resize(client):
    response = client.get(
        "/examples/screen-size", params={"sizes": "80x24,50x24", "columns": "30", "lines": "24"}
    )
    assert response.status_code == 422
    assert "Columns must be between 40 and 300." in response.text
    assert 'name="sizes" value="80x24,50x24"' in response.text
    assert "Terminal (50 × 24)" in response.text
    assert 'name="columns" value="30"' in response.text


def test_screen_size_page_keeps_a_blank_dimension_blank(client):
    response = client.get("/examples/screen-size", params={"columns": "", "lines": "24"})
    assert response.status_code == 422
    assert 'name="columns" value=""' in response.text



def test_screen_size_page_rejects_an_overlong_history(client):
    response = client.get("/examples/screen-size", params={"sizes": "80x24," * 10_000})
    assert response.status_code == 422
    assert "can't be replayed" in response.text

# mouse_example.cbl


def drawn_paint() -> Paint:
    """The keys and clicks sent to the real program for ``mouse_drawn.ansi``."""
    paint = Paint()
    paint.click(5, 10)
    paint.key("3")
    paint.click(6, 12)
    paint.key("9")
    paint.click(7, 14)
    paint.click(19, 5)
    paint.key("0")
    paint.click(18, 80)
    paint.key("x")
    return paint


def test_mouse_start_screen_matches_cobc():
    assert_same_colors(Paint().screen(), "mouse_start.ansi")


def test_mouse_drawing_matches_cobc():
    paint = drawn_paint()
    assert_same_colors(paint.screen(), "mouse_drawn.ansi")
    assert paint.color == 0
    assert not paint.stopped


def test_mouse_quits_on_q_or_escape():
    paint = Paint()
    paint.key("q")
    assert paint.stopped
    paint = Paint()
    paint.escape()
    assert paint.stopped


def test_mouse_page_paints_and_changes_color(client):
    page = client.get("/examples/mouse")
    assert page.status_code == 200
    assert page.text.count('name="cell"') == CANVAS_LINES * MOUSE_COLUMNS

    blank = Paint().encode()
    keyed = client.post("/examples/mouse", data={"canvas": blank, "color": "1", "key": "4"})
    assert 'name="color" value="4"' in keyed.text

    clicked = client.post("/examples/mouse", data={"canvas": blank, "color": "4", "cell": "2-3"})
    painted = Paint()
    painted.color = 4
    painted.click(2, 3)
    assert f'name="canvas" value="{painted.encode()}"' in clicked.text
    assert 'value="2-3" aria-label="Line 2, column 3" class="bg-4"' in clicked.text


def test_mouse_page_ends_on_escape(client):
    response = client.post(
        "/examples/mouse", data={"canvas": Paint().encode(), "color": "1", "escape": "1"}
    )
    assert 'data-testid="stopped"' in response.text
    assert 'name="cell"' not in response.text


@pytest.mark.parametrize("cell", ["x", "²-3", "1-" + "9" * 5000])
def test_mouse_page_rejects_a_bad_cell(client, cell):
    response = client.post(
        "/examples/mouse", data={"canvas": Paint().encode(), "color": "1", "cell": cell}
    )
    assert response.status_code == 422


def test_mouse_page_puts_the_key_controls_first(client):
    text = client.get("/examples/mouse").text
    assert text.index('name="press"') < text.index('name="cell"')


def test_mouse_page_rejects_a_bad_canvas(client):
    response = client.post("/examples/mouse", data={"canvas": "x", "color": "1", "key": "1"})
    assert response.status_code == 422

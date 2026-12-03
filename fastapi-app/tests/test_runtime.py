import html
import re
from datetime import datetime

import pytest

from app import catalog
from app.examples import runtime
from app.examples.runtime import Terminal
from tests.conftest import fixture

GIVEN = ["this is one cmd arg", "these", "are", "individual"]

# The start/end times display_timing_harness.cbl replays instead of ACCEPT ... FROM TIME.
HARNESS_TIMES = [
    ("10000000", "10000005"),
    ("10000095", "10000110"),
    ("10005950", "10010020"),
    ("10005990", "10010005"),
    ("12345678", "12345699"),
    ("10000050", "10000020"),
    ("23595999", "00000001"),
    ("10003000", "10003100"),
    ("10001010", "10001240"),
    ("10002080", "10002079"),
    ("09150000", "09150142"),
    ("09150142", "09150300"),
    ("09150300", "09150399"),
    ("09150399", "09150401"),
    ("09155999", "09160001"),
    ("09160001", "09160150"),
    ("09160150", "09160250"),
    ("09160250", "09160450"),
    ("09160450", "09160451"),
    ("09160451", "09160951"),
]


def screen_rows(rows: list[str]) -> str:
    """A screen as ``tmux capture-pane`` prints it: trailing spaces dropped."""
    return "".join(row.rstrip() + "\n" for row in rows)


def pre(page: str, testid: str) -> str:
    match = re.search(rf'<pre class="output" data-testid="{testid}">(.*?)</pre>', page, re.S)
    assert match, f"no {testid} output"
    return html.unescape(match.group(1))


def test_command_lines_split_like_a_shell():
    split = runtime.split_command_line
    assert split("  'this is one' \"two  words\" plain ") == ["this is one", "two  words", "plain"]
    assert split('a "" b') == ["a", "", "b"]
    assert split(r"two\ words") == ["two words"]
    assert split("   ") == []
    with pytest.raises(ValueError):
        split('"unclosed')
    assert len(split("a " * 2048)) == 2048
    with pytest.raises(ValueError):
        split("a" * 4097)


def test_read_cmd_line_args_matches_cobc():
    assert runtime.read_cmd_line_args([]) == fixture("runtime/read_cmd_line_args.txt")
    assert runtime.read_cmd_line_args(["hello", "--TEST", "world"]) == fixture(
        "runtime/read_cmd_line_args_test.txt"
    )


def test_test_flag_past_column_256_is_not_seen():
    assert "You entered" not in runtime.read_cmd_line_args(["x" * 256, "--test"])
    assert "You entered" in runtime.read_cmd_line_args(["a--TESTb"])


def test_read_specific_cmd_line_args_matches_cobc():
    args = ["one", "two words", "three", "x" * 120]
    assert runtime.read_specific_cmd_line_args(args) == fixture(
        "runtime/read_specific_cmd_line_args.txt"
    )
    assert runtime.read_specific_cmd_line_args([]) == ""


def test_accept_from_matches_cobc():
    now = datetime(2024, 2, 29, 13, 5, 9, 400_000)
    terminal = Terminal(GIVEN, "typed", "ubuntu")
    assert runtime.accept_from(terminal, now) == fixture("runtime/accept_from.txt")

    late = datetime(2025, 12, 31, 23, 59, 58, 820_000)
    assert runtime.accept_from(Terminal([], "", "ubuntu"), late) == fixture(
        "runtime/accept_from_no_args.txt"
    )


def test_accept_from_screen_matches_cobc():
    screen = runtime.accept_from_screen(Terminal(GIVEN, "typed", "ubuntu"))
    assert len(screen) == 24 and all(len(row) == 80 for row in screen)
    assert screen_rows(screen) == fixture("runtime/accept_from_screen.txt") + "\n" * 17

    small = runtime.accept_from_screen(Terminal([], "", "u", lines=7, columns=42))
    assert screen_rows(small) == fixture("runtime/accept_from_screen_small.txt")


def test_frozen_clock_keeps_the_running_hundredths():
    now = datetime(2026, 1, 1, 8, 0, 0, 120_000)
    frozen = runtime.parse_clock("2024/02/29 13:05:09", now)
    assert frozen == datetime(2024, 2, 29, 13, 5, 9, 120_000)


def test_sub_program_matches_cobc():
    assert runtime.sub_program("hello", "world") == fixture("runtime/sub_program.txt")
    assert runtime.sub_program("abcdefghijklmnop", "") == fixture(
        "runtime/sub_program_truncated.txt"
    )
    assert runtime.sub_program("  hi", "x  ") == fixture("runtime/sub_program_spaces.txt")


def test_display_timing_matches_the_cobc_harness():
    passes = runtime.display_timing(HARNESS_TIMES)
    assert [p["syntax"] for p in passes] == list(runtime.SYNTAXES)
    for number, timing in enumerate(passes, start=1):
        expected = fixture(f"runtime/display_timing_screen_{number}.txt")
        assert screen_rows(timing["screen"]) == expected + "\n" * 10


def test_display_timing_measures_ten_runs_per_pass():
    times = runtime.measure_pass()
    assert len(times) == runtime.RUNS
    assert all(re.fullmatch(r"\d{8}", t) for pair in times for t in pair)


def test_command_args_page_runs_the_typed_command_line(client):
    page = client.get("/examples/read-command-args").text
    assert "You entered the &#39;--test&#39; cmd arg!" in page

    response = client.post("/examples/read-command-args", data={"args": "hello --TEST world"})
    assert response.status_code == 200
    assert pre(response.text, "full") == fixture("runtime/read_cmd_line_args_test.txt")
    assert pre(response.text, "each") == "".join(
        runtime.pic_x(a, 99) + "\n" for a in ["hello", "--TEST", "world"]
    )


def test_command_args_page_accepts_an_empty_command_line(client):
    response = client.post("/examples/read-command-args", data={"args": ""})
    assert response.status_code == 200
    assert pre(response.text, "full") == fixture("runtime/read_cmd_line_args.txt")


def test_command_args_page_reports_an_unclosed_quote(client):
    response = client.post("/examples/read-command-args", data={"args": '"oops'})
    assert response.status_code == 422
    assert "No closing quotation" in response.text
    long = client.post("/examples/read-command-args", data={"args": "a" * 4097})
    assert long.status_code == 422
    assert 'data-testid="full"' not in response.text


def test_accept_from_page_uses_the_frozen_clock(client):
    data = {
        "args": '"this is one cmd arg" these are individual',
        "console": "typed",
        "user": "ubuntu",
        "lines": "24",
        "columns": "80",
        "clock": "2024/02/29 13:05:09",
    }
    page = client.post("/examples/accept-from", data=data).text
    hundredths = re.compile(r"(accept from time: 130509)\d\d")
    assert hundredths.sub(r"\g<1>40", pre(page, "output")) == fixture("runtime/accept_from.txt")
    screen = pre(page, "screen").split("\n")
    assert screen_rows(screen) == fixture("runtime/accept_from_screen.txt") + "\n" * 17


def test_accept_from_page_keeps_an_empty_console_value(client):
    data = {"args": "", "console": "", "user": "", "lines": "7", "columns": "42", "clock": ""}
    response = client.post("/examples/accept-from", data=data)
    assert response.status_code == 200
    output = pre(response.text, "output")
    assert "Enter value: \naccept from console: " + " " * 50 + "\n" in output
    assert "accept from user name: " + " " * 50 + "\n" in output


@pytest.mark.parametrize(
    ("field", "value", "message"),
    [
        ("lines", "6", "Lines must be a whole number from 7 to 255."),
        ("columns", "256", "Columns must be a whole number from 42 to 255."),
        ("columns", "", "Columns must be a whole number from 42 to 255."),
        ("clock", "2024-02-29", "COB_CURRENT_DATE must look like"),
    ],
)
def test_accept_from_page_rejects_bad_input(client, field, value, message):
    data = {"args": "a", "console": "", "user": "u", "lines": "24", "columns": "80", "clock": ""}
    response = client.post("/examples/accept-from", data={**data, field: value})
    assert response.status_code == 422
    assert message in response.text
    assert 'data-testid="output"' not in response.text


def test_sub_program_page_runs_the_typed_values(client):
    assert pre(client.get("/examples/sub-program").text, "output") == fixture(
        "runtime/sub_program.txt"
    )
    response = client.post("/examples/sub-program", data={"first": "  hi", "second": "x  "})
    assert pre(response.text, "output") == fixture("runtime/sub_program_spaces.txt")
    response = client.post(
        "/examples/sub-program", data={"first": "abcdefghijklmnop", "second": ""}
    )
    assert pre(response.text, "output") == fixture("runtime/sub_program_truncated.txt")


def test_display_timing_page_replays_times(client):
    text = "\n".join(f"{start} {end}" for start, end in HARNESS_TIMES)
    page = client.post("/examples/display-timing", data={"times": text}).text
    for number in (1, 2):
        screen = pre(page, f"screen-{number}").split("\n")
        expected = fixture(f"runtime/display_timing_screen_{number}.txt")
        assert screen_rows(screen) == expected + "\n" * 10
    assert "<code>00005999</code>" in page


def test_display_timing_page_measures_by_default(client):
    page = client.get("/examples/display-timing").text
    assert "Measured just now" in page
    assert re.search(r"\d\d\.\d\d", pre(page, "screen-1"))


@pytest.mark.parametrize(
    "times",
    [
        "1000 2000",
        "\n".join(["10000000 10000001"] * 19 + ["10006000 10006100"]),
        "\n".join(["10000000 10000001 10000002"] + ["10000000 10000001"] * 18 + ["10000000"]),
        "\n".join(["24000000 00000001"] + ["10000000 10000001"] * 19),
    ],
)
def test_display_timing_page_rejects_bad_times(client, times):
    response = client.post("/examples/display-timing", data={"times": times})
    assert response.status_code == 422
    assert "Enter 20 lines of two clock times" in response.text


def test_display_timing_page_rejects_oversized_replays(client):
    times = "\n".join(["10000000 10000001"] * 20) + " " * 2000
    response = client.post("/examples/display-timing", data={"times": times})
    assert response.status_code == 422
    assert "Replay times must be at most 2000 characters." in response.text


def test_accept_from_defaults_to_a_demo_user(client):
    page = client.get("/examples/accept-from").text
    assert "accept from user name: guest" in pre(page, "output")


def test_runtime_examples_are_ported(client):
    for slug in ("read-command-args", "accept-from", "sub-program", "display-timing"):
        assert catalog.find(slug).ported
        page = client.get(f"/examples/{slug}").text
        assert "not been ported yet" not in page
        assert f"/examples/{slug}/source?file=0" in page

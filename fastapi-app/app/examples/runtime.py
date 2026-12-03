"""Ports of the runtime examples: command-line arguments, ACCEPT FROM, sub programs and
DISPLAY timing."""

import re
import shlex
import string
from dataclasses import dataclass
from datetime import datetime

from fastapi import APIRouter, Request
from fastapi.responses import HTMLResponse

from app import catalog
from app.forms import CobolForm
from app.templating import templates

router = APIRouter()

_LOWER = str.maketrans(string.ascii_uppercase, string.ascii_lowercase)


def pic_x(value: str, width: int) -> str:
    """MOVE into a ``PIC X(width)`` field: truncated or padded with spaces."""
    return value[:width].ljust(width)


def accepted_line(typed: str) -> str:
    """What one console ACCEPT reads from typed input: the text up to the first line break."""
    return re.split(r"\r\n|\r|\n", typed, maxsplit=1)[0]


MAX_COMMAND_LINE = 4096


def split_command_line(command_line: str) -> list[str]:
    """Split a typed command line into arguments the way a POSIX shell would.

    Raises ``ValueError`` for an unclosed quote or a line over ``MAX_COMMAND_LINE`` characters.
    """
    if len(command_line) > MAX_COMMAND_LINE:
        raise ValueError(f"longer than {MAX_COMMAND_LINE} characters")
    return shlex.split(command_line)


def _page(request: Request, slug: str, context: dict, status_code: int = 200):
    return templates.TemplateResponse(
        request,
        f"examples/runtime/{slug.replace('-', '_')}.html",
        {"example": catalog.find(slug), **context},
        status_code=status_code,
    )


def _args_or_error(command_line: str) -> tuple[list[str], str | None]:
    try:
        return split_command_line(command_line), None
    except ValueError as error:
        return [], f"Could not parse the command line: {error}."


# read_command_args/read_cmd_line_args.cbl and read_specific_cmd_line_args.cbl


def read_cmd_line_args(args: list[str]) -> str:
    command_line = pic_x(" ".join(args), 256)
    out = " \nPass arg '--test' for special message\n"
    out += f"Full command line args: {command_line}\n"
    if "--test" in command_line.translate(_LOWER):
        out += "You entered the '--test' cmd arg!\n"
    return out + " \n"


def read_specific_cmd_line_args(args: list[str]) -> str:
    return "".join(pic_x(arg, 99) + "\n" for arg in args)


def _command_args_page(request: Request, command_line: str):
    args, error = _args_or_error(command_line)
    return _page(
        request,
        "read-command-args",
        {
            "command_line": command_line,
            "args": args,
            "error": error,
            "full": None if error else read_cmd_line_args(args),
            "each": None if error else read_specific_cmd_line_args(args),
        },
        422 if error else 200,
    )


@router.get("/examples/read-command-args", response_class=HTMLResponse)
def command_args_page(request: Request):
    return _command_args_page(request, "hello --TEST world")


@router.post("/examples/read-command-args", response_class=HTMLResponse)
def command_args_run(request: Request, form: CobolForm):
    return _command_args_page(request, form.get("args", ""))


# accept/accept_from.cbl


@dataclass(frozen=True)
class Terminal:
    args: list[str]
    console: str
    user: str
    lines: int = 24
    columns: int = 80


MIN_LINES, MIN_COLUMNS, MAX_SIZE = 7, 42, 255


def accept_from(terminal: Terminal, now: datetime) -> str:
    """The line-mode output of ``accept_from.cbl``, up to the switch into screen mode."""

    def accepted(label: str, value: str) -> str:
        return f"accept from {label}: {pic_x(value, 50)}\n"

    out = " \nACCEPT... FROM... Example Program\n"
    out += "---------------------------------\n"
    out += "Pass command line parameters to demo that feature\n \n"
    out += accepted("command-line", " ".join(terminal.args))
    argument_number = f"{len(terminal.args):09d}"
    out += accepted("argument-number", argument_number)
    # MOVE of the alphanumeric count into PIC 9(3) keeps its last three digits.
    for arg in terminal.args[: int(argument_number[-3:])]:
        out += accepted("argument-value", arg)

    out += "Before environment setting set:\n"
    out += accepted("environment", "")
    # Reading the unset variable raised EC-IMP-ACCEPT (0x0601).
    out += accepted("exception status", "000001537")
    out += "After environment setting set:\n"
    out += accepted("environment", "NOW SET!")

    out += accepted("date", now.strftime("%y%m%d"))
    out += accepted("date yyyymmdd", now.strftime("%Y%m%d"))
    out += accepted("day", now.strftime("%y%j"))
    out += accepted("day yyyyddd", now.strftime("%Y%j"))
    out += accepted("time", now.strftime("%H%M%S") + f"{now.microsecond // 10_000:02d}")
    out += accepted("day-of-week", str(now.isoweekday()))
    out += accepted("user name", terminal.user)

    console = accepted_line(terminal.console)
    out += f"Enter value: {console}\n"
    out += accepted("console", console)
    return out + "Press enter to enter screen mode.\n"


def accept_from_screen(terminal: Terminal) -> list[str]:
    """The screen-mode part: every row of the terminal, ``columns`` characters wide."""
    rows = [
        "",
        f"accept from lines: {pic_x(f'{terminal.lines:09d}', 50)}",
        f"accept from columns: {pic_x(f'{terminal.columns:09d}', 50)}",
        "Using CBL_GET_SCR_SIZE instead: ",
        f"Num lines:   {terminal.lines:03d}",
        f"Num cols:    {terminal.columns:03d}",
        "end of program, please press a key to exit",
    ]
    rows += [""] * (terminal.lines - len(rows))
    return [pic_x(row, terminal.columns) for row in rows[: terminal.lines]]


def parse_clock(value: str, now: datetime) -> datetime:
    """A ``COB_CURRENT_DATE`` value ("YYYY/MM/DD HH:MM:SS"); hundredths keep running as in
    libcob."""
    frozen = datetime.strptime(value, "%Y/%m/%d %H:%M:%S")
    return frozen.replace(microsecond=now.microsecond)


def _size(value: str, name: str, low: int) -> int:
    if not value.isascii() or not value.isdigit() or not low <= int(value) <= MAX_SIZE:
        raise ValueError(f"{name} must be a whole number from {low} to {MAX_SIZE}.")
    return int(value)


def _accept_from_page(request: Request, values: dict[str, str]):
    errors = []
    args, error = _args_or_error(values["args"])
    if error:
        errors.append(error)
    sizes = {}
    for name, low in (("lines", MIN_LINES), ("columns", MIN_COLUMNS)):
        try:
            sizes[name] = _size(values[name], name.capitalize(), low)
        except ValueError as size_error:
            errors.append(str(size_error))
    now = datetime.now()
    if values["clock"]:
        try:
            now = parse_clock(values["clock"], now)
        except ValueError:
            errors.append("COB_CURRENT_DATE must look like 2024/02/29 13:05:09.")

    output = screen = None
    if not errors:
        terminal = Terminal(args, values["console"], values["user"], **sizes)
        output = accept_from(terminal, now)
        screen = accept_from_screen(terminal)
    return _page(
        request,
        "accept-from",
        {**values, "args_list": args, "errors": errors, "output": output, "screen": screen},
        422 if errors else 200,
    )


def _accept_from_defaults() -> dict[str, str]:
    return {
        "args": '"this is one cmd arg" these are individual',
        "console": "value",
        "user": "guest",
        "lines": "24",
        "columns": "80",
        "clock": "",
    }


@router.get("/examples/accept-from", response_class=HTMLResponse)
def accept_from_page(request: Request):
    return _accept_from_page(request, _accept_from_defaults())


@router.post("/examples/accept-from", response_class=HTMLResponse)
def accept_from_run(request: Request, form: CobolForm):
    values = {key: form.get(key, "") for key in _accept_from_defaults()}
    return _accept_from_page(request, values)


# sub_program/main_app.cbl and sub_program/sub.cbl


class SubApp:
    """``sub-app``: its WORKING-STORAGE lives until CANCEL, its LOCAL-STORAGE only per call."""

    def __init__(self) -> None:
        self.working_storage = [pic_x("", 10), pic_x("", 10)]

    def call(self, linkage: list[str]) -> str:
        local_storage = [pic_x("", 10), pic_x("", 10)]
        out = f"In sub program: {linkage[0]} {linkage[1]}\n \n"
        out += _storage("working-storage", "start", "ws", self.working_storage)
        out += _storage("local-storage", "start", "ls", local_storage)
        out += "Moving linkage section values to ws and ls vars..\n"
        self.working_storage = list(linkage)
        local_storage = list(linkage)
        out += "setting input variables to new value...\n"
        linkage[:] = [pic_x("replace1", 10), pic_x("replace2", 10)]
        out += " \n"
        out += _storage("working-storage", "end", "ws", self.working_storage)
        out += _storage("local-storage", "end", "ls", local_storage)
        return out + f"Exit sub program: {linkage[0]} {linkage[1]}\n"


def _storage(section: str, moment: str, prefix: str, items: list[str]) -> str:
    return (
        f"{section} values at {moment}:\n"
        f"{prefix}-test-item-1: {items[0]}\n{prefix}-test-item-2: {items[1]}\n \n"
    )


def _display_message(items: list[str]) -> str:
    return f" \n-----------------------------------------------\nMain app: {items[0]}{items[1]}\n"


def sub_program(first: str, second: str) -> str:
    """The output of ``main_app.cbl`` calling ``sub.cbl``, typed values echoed as on a
    terminal."""
    first, second = accepted_line(first), accepted_line(second)
    items = [pic_x(first, 10), pic_x(second, 10)]
    sub_app = SubApp()
    out = f" \nEnter value for #1: {first}\nEnter value for #2: {second}\n"
    out += _display_message(items)

    out += "Calling sub program by content:\n"
    out += sub_app.call(list(items))
    out += _display_message(items)

    out += "Second call of sub program should retain WS values.\n"
    out += "Calling sub program by reference:\n"
    out += sub_app.call(items)
    out += _display_message(items)

    out += "Cancelling sub program\n"
    sub_app = SubApp()
    out += "Calling sub program. WS values should be reset:\n"
    out += sub_app.call(items)
    return out + _display_message(items)


def _sub_program_page(request: Request, first: str, second: str):
    return _page(
        request,
        "sub-program",
        {"first": first, "second": second, "output": sub_program(first, second)},
    )


@router.get("/examples/sub-program", response_class=HTMLResponse)
def sub_program_page(request: Request):
    return _sub_program_page(request, "hello", "world")


@router.post("/examples/sub-program", response_class=HTMLResponse)
def sub_program_run(request: Request, form: CobolForm):
    return _sub_program_page(request, form.get("first", ""), form.get("second", ""))


# display_timing/display_timing.cbl

ROWS, COLUMNS, RUNS, REFRESHES = 20, 80, 10, 100
SCREEN_LINES = 24
SYNTAXES = (
    'display "@" at ws-screen-position',
    'display "@" line ws-row-idx column ws-col-idx',
)
MAX_TIMES_TEXT = 2000
_TIME = re.compile(r"([01][0-9]|2[0-3])[0-5][0-9][0-5][0-9][0-9]{2}")


@dataclass(frozen=True)
class Run:
    start: str
    end: str
    seconds: int
    hundredths: int

    @property
    def diff(self) -> str:
        """``ws-time-diff``: hours and minutes are never set, so they stay zero."""
        return f"0000{self.seconds:02d}{self.hundredths:02d}"


def time_diff(start: str, end: str) -> Run:
    """``compute-and-display-diff`` for two ``ACCEPT ... FROM TIME`` values (hhmmssnn).

    Minutes and hours are ignored, and the unsigned PIC 999 fields drop the sign of a
    negative result, as in the original.
    """
    start_sec, start_hundredths = int(start[4:6]), int(start[6:8])
    end_sec, end_hundredths = int(end[4:6]), int(end[6:8])
    if start_hundredths > end_hundredths:
        end_hundredths += 100
        end_sec = abs(end_sec - 1)
    hundredths = abs(end_hundredths - start_hundredths) % 100
    if start_sec > end_sec:
        end_sec += 60
    seconds = abs(end_sec - start_sec) % 100
    return Run(start, end, seconds, hundredths)


def average_screen(runs: list[Run]) -> list[str]:
    """The 24-row screen ``compute-and-display-average`` leaves while it waits for a key.

    The waiting ACCEPT shows its one-character field (``_``) at row 1, column 1.
    """
    total_seconds = sum(run.seconds for run in runs) % 1000
    total_hundredths = sum(run.hundredths for run in runs) % 1000
    average_seconds, average_hundredths = total_seconds // RUNS, total_hundredths // RUNS
    rows = [run.diff for run in runs] + [""] * (RUNS - len(runs))
    rows += [
        "",
        f"000000{total_seconds:03d}{total_hundredths:03d}",
        f"000000{average_seconds:03d}{average_hundredths:03d}",
        f"{average_seconds % 100:02d}.{average_hundredths % 100:02d}",
    ]
    rows += [""] * (SCREEN_LINES - len(rows))
    rows[0] = "_" + rows[0][1:]
    return [pic_x(row, COLUMNS) for row in rows]


def accept_from_time() -> str:
    now = datetime.now()
    return now.strftime("%H%M%S") + f"{now.microsecond // 10_000:02d}"


def measure_pass() -> list[tuple[str, str]]:
    """Time ten runs of painting a 20x80 screen of ``@`` 100 times."""
    screen = [[" "] * COLUMNS for _ in range(ROWS)]
    times = []
    for _ in range(RUNS):
        start = accept_from_time()
        for _ in range(REFRESHES):
            for row in screen:
                for column in range(COLUMNS):
                    row[column] = "@"
        times.append((start, accept_from_time()))
    return times


def parse_times(text: str) -> list[tuple[str, str]]:
    """20 ``start end`` pairs of hhmmssnn times, one per run, 10 for each pass."""
    if len(text) > MAX_TIMES_TEXT:
        raise ValueError(f"Replay times must be at most {MAX_TIMES_TEXT} characters.")
    rows = [line.split() for line in text.splitlines() if line.strip()]
    if len(rows) != RUNS * len(SYNTAXES) or not all(
        len(row) == 2 and all(_TIME.fullmatch(t) for t in row) for row in rows
    ):
        raise ValueError(
            f"Enter {RUNS * len(SYNTAXES)} lines of two clock times (hhmmssnn), "
            "start and end, or leave the box empty to measure."
        )
    return [(start, end) for start, end in rows]


def display_timing(times: list[tuple[str, str]]) -> list[dict]:
    passes = []
    for index, syntax in enumerate(SYNTAXES):
        runs = [time_diff(start, end) for start, end in times[index * RUNS : (index + 1) * RUNS]]
        passes.append({"syntax": syntax, "runs": runs, "screen": average_screen(runs)})
    return passes


def _display_timing_page(request: Request, times_text: str):
    error = None
    if times_text.strip():
        try:
            times = parse_times(times_text)
        except ValueError as parse_error:
            error = str(parse_error)
            times = []
    else:
        times = [pair for _ in SYNTAXES for pair in measure_pass()]
    return _page(
        request,
        "display-timing",
        {
            "times": times_text,
            "error": error,
            "measured": not times_text.strip(),
            "passes": [] if error else display_timing(times),
        },
        422 if error else 200,
    )


@router.get("/examples/display-timing", response_class=HTMLResponse)
def display_timing_page(request: Request):
    return _display_timing_page(request, "")


@router.post("/examples/display-timing", response_class=HTMLResponse)
def display_timing_run(request: Request, form: CobolForm):
    return _display_timing_page(request, form.get("times", ""))

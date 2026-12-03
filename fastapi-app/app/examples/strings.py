"""Strings & numbers: trim, unstring, is_numeric, numval_test, comp_test, display_test."""

import re
from dataclasses import dataclass
from fractions import Fraction
from math import nextafter

from fastapi import APIRouter, Request
from fastapi.responses import HTMLResponse

from app import catalog
from app.forms import CobolForm
from app.templating import templates

router = APIRouter()


# --- GnuCOBOL data rules -------------------------------------------------------------------------
#
# COBOL storage is bytes, and cobc counts PIC X widths, UNSTRING positions and ACCEPT lengths
# in UTF-8 bytes. The ports run on "byte strings": text whose characters are the input's UTF-8
# bytes (one ``str`` character per byte, via latin-1), turned back into text for the page. A
# multibyte character cut at a field boundary shows as U+FFFD, as a terminal shows it.


def to_bytes(text: str) -> str:
    """Text as a byte string: one character per UTF-8 byte."""
    return text.encode("utf-8").decode("latin-1")


def from_bytes(data: str) -> str:
    """A byte string written to the terminal, back as text."""
    return data.encode("latin-1").decode("utf-8", errors="replace")


def run_on_bytes(program, *inputs: str) -> str:
    return from_bytes(program(*(to_bytes(value) for value in inputs)))


def pic_x(value: str, width: int) -> str:
    """A ``PIC X(width)`` field: truncated on the right, padded with spaces."""
    return value[:width].ljust(width)


def pic_x_justified(value: str, width: int) -> str:
    """A ``PIC X(width) JUSTIFIED RIGHT`` field: truncated on the left, padded on the left."""
    return value[-width:].rjust(width) if value else " " * width


def trim(value: str, mode: str = "both") -> str:
    """FUNCTION TRIM [LEADING|TRAILING]: removes spaces only."""
    if mode == "leading":
        return value.lstrip(" ")
    if mode == "trailing":
        return value.rstrip(" ")
    return value.strip(" ")


def is_digit(c: str) -> bool:
    """An ASCII digit; ``str.isdigit`` also accepts characters such as ``²``."""
    return "0" <= c <= "9"


def is_numeric(value: str) -> bool:
    """The IS NUMERIC class test on alphanumeric data: every character is a digit."""
    return all(is_digit(c) for c in value)


def move_to_unsigned(value: str, digits: int) -> str:
    """An alphanumeric MOVE into unsigned ``PIC 9(digits)``, as libcob's
    ``cob_move_alphanum_to_display`` does it: the sign and fraction are dropped, spaces and
    commas between digits are skipped, and any other character met before the field is full
    makes it zero."""
    source = value or " "
    zeroes = "0" * digits
    s = len(source) - len(source.lstrip(" \t\n\r\f\v"))
    if s < len(source) and source[s] in "+-":
        s += 1
    integer_digits = sum(is_digit(c) for c in source[s:].split(".", 1)[0])
    t = max(digits - integer_digits, 0)
    for _ in range(digits, integer_digits):
        while not is_digit(source[s]):
            s += 1
        s += 1
    target = ["0"] * digits
    points = 0
    while s < len(source) and t < digits:
        c = source[s]
        if "0" <= c <= "9":
            target[t] = c
            t += 1
        elif c == ".":
            points += 1
            if points > 1:
                return zeroes
        elif c not in " \t\n\r\f\v,":
            return zeroes
        s += 1
    return "".join(target)


def accept_unsigned(line: str, digits: int) -> str:
    """ACCEPT into unsigned ``PIC 9(digits)``: only the first ``digits`` bytes are moved."""
    return move_to_unsigned(line[:digits], digits)


def _numval_is_valid(field: str) -> bool:
    """libcob's ``cob_check_numval`` (no currency sign)."""
    start = next((i for i, c in enumerate(field) if c not in " +-"), None)
    if start is None:
        return False
    leading_signs = sum(c != " " for c in field[:start])
    if leading_signs > 1 or not (is_digit(field[start]) or field[start] == "."):
        return False
    sign = leading_signs == 1
    digits, point, space = 0, False, False
    i = start
    while i < len(field):
        c = field[i]
        if "0" <= c <= "9" and not space:
            digits += 1
        elif c == "." and not point and not space:
            point = True
        elif c == " ":
            space = True
        elif c in "+-" and not sign:
            sign = True
        elif c in "CD" and not sign:
            if field[i + 1 : i + 2] != ("R" if c == "C" else "B"):
                return False
            sign = True
            i += 1
        else:
            return False
        i += 1
    return 0 < digits <= 38


def numval(field: str) -> Fraction:
    """FUNCTION NUMVAL as GnuCOBOL 3.1.2 evaluates it; an invalid argument gives 0. A CR or DB
    in the field's last two bytes is not seen as a sign."""
    if not _numval_is_valid(field):
        return Fraction(0)
    digits, scale, point, negative = "", 0, False, False
    for i, c in enumerate(field):
        if i + 2 < len(field) and field[i : i + 2] in ("CR", "DB"):
            negative = True
            break
        if c == "-":
            negative = True
        elif c == ".":
            point = True
        elif is_digit(c):
            digits += c
            scale += point
    value = Fraction(int(digits or "0"), 10**scale)
    return -value if negative else value


def to_comp_2(value: Fraction) -> float:
    """Store a decimal into COMP-2: libcob goes through GMP's ``mpf_get_d``, which truncates
    toward zero instead of rounding to the nearest double."""
    nearest = float(value)
    if abs(Fraction(nearest)) > abs(value):
        nearest = nextafter(nearest, 0.0)
    return nearest


def display_comp_2(value: float) -> str:
    """DISPLAY of a COMP-2 field: C's ``%.16G`` with one leading zero dropped from the exponent."""
    return re.sub(r"E([+-])0(\d)", r"E\1\2", f"{value:.16G}")


@dataclass
class Received:
    value: str
    delimiter: str
    count: int


@dataclass
class Delimiter:
    text: str
    all: bool = False


def unstring(
    source: str, delimiters: list[Delimiter], receivers: int, pointer: int = 1
) -> tuple[list[Received], int, bool]:
    """UNSTRING ``source`` into up to ``receivers`` fields from the 1-based ``pointer``.

    Returns the filled fields (DELIMITER IN is "" when the source ran out), the pointer after
    the statement and whether ON OVERFLOW applies. Receivers past the last filled one keep
    their value.
    """
    length = len(source)
    if not 1 <= pointer <= length:
        return [], pointer, True
    fields: list[Received] = []
    position = pointer - 1
    while len(fields) < receivers and position < length:
        start = position
        match = None
        while position < length:
            match = next((d for d in delimiters if source.startswith(d.text, position)), None)
            if match:
                break
            position += 1
        fields.append(
            Received(source[start:position], match.text if match else "", position - start)
        )
        if match:
            position += len(match.text)
            while match.all and source.startswith(match.text, position):
                position += len(match.text)
    return fields, position + 1, position < length


# --- The programs --------------------------------------------------------------------------------

STARS = "*" * 30
TRIM_DEFAULT = "    hello world       "


def run_trim(value: str) -> str:
    """trim.cbl with ``ws-test-string-1`` (PIC X(30)) given ``value`` as its VALUE."""
    s1 = pic_x(value, 30)
    lines = [
        f"--{s1}--",
        f"--{trim(s1)}--",
        f"--{trim(s1, 'leading')}--",
        f"--{trim(s1, 'trailing')}--",
        STARS,
        s1,
        STARS,
        pic_x(trim(s1), 30),
        STARS,
        pic_x(trim(s1, "leading"), 30),
        STARS,
        pic_x(trim(s1, "trailing"), 30),
        "--    String literal    --",
        f"--{trim('   String literal    ')}--",
        f"--{trim('     String literal   ', 'leading')}--",
        f"--{trim('   String literal    ', 'trailing')}--",
    ]
    return "".join(line + "\n" for line in lines)


UNSTRING_DEFAULTS = {
    "simple": "Hello World",
    "single": "A<B<CD>E%FG!HIJ|KL!MN>OP#QR!ST",
    "multi": "A<B<CD>EFG!HIJ|KLMN>O",
}
RULE = "================================================="
DASHES = "-------------------------------------------"


def run_unstring(simple: str, single: str, multi: str) -> str:
    """unstring.cbl with the three MOVEs into ``ws-source-str`` given these values."""
    out: list[str] = []

    def header(title: str) -> None:
        out.extend([" ", RULE, title, " "])

    def overflow(flag: bool) -> str:
        return "ERROR: OVERFLOW" if flag else "Successfully unstrung."

    source = pic_x(simple, 30)
    header("EX 1 : SIMPLE UNSTRING")
    out.append(f"SOURCE STRING: {source}")
    parts = [" " * 15, " " * 15]
    fields, _, _ = unstring(source, [Delimiter(" ")], 2)
    for i, field in enumerate(fields):
        parts[i] = pic_x(field.value, 15)
    out += [f"PART1: {parts[0]}", f"PART2: {parts[1]}"]

    header("EX 2 : UNSTRING MULTIPLE TIMES INTO SAME DEST.")
    out.append(f"SOURCE STRING: {source}")
    pointer = 1
    for _ in range(2):
        fields, pointer, flag = unstring(source, [Delimiter(" ", all=True)], 1, pointer)
        out.append(overflow(flag))
        if fields:
            parts[0] = pic_x(fields[0].value, 15)
        out += [f"PART VALUE: {parts[0]}", f"POINTER: {pointer:05d}"]

    header("EX 3 : UNSTRING INTO EXPLICIT FIELDS")
    out.append(f"SOURCE STRING: {source}")
    fields, pointer, flag = unstring(source, [Delimiter(" ", all=True)], 2)
    out.append(overflow(flag))
    for i, field in enumerate(fields):
        parts[i] = pic_x(field.value, 15)
    out += [f"PART1: {parts[0]}", f"PART2: {parts[1]}", f"POINTER: {pointer:05d}"]

    header("EX 4 : UNSTRING WITH MULTIPLE DELIMITERS ")
    source = pic_x(single, 30)
    out.append(f"SOURCE STRING: {source}")
    delimiters = [Delimiter("<", all=True), Delimiter(">"), Delimiter("!"), Delimiter("|")]
    value, delimiter, count, filled, pointer = " " * 5, " ", 0, 0, 1
    while pointer <= len(source):
        fields, pointer, _ = unstring(source, delimiters, 1, pointer)
        for field in fields:
            value = pic_x(field.value, 5)
            delimiter = pic_x(field.delimiter, 1)
            count = field.count % 10
        filled = (filled + len(fields)) % 100
        out += [
            " ",
            f"VALUE: {value}",
            f"DELIMITER: {delimiter}",
            f"CHAR COUNT:{count}",
            f"CURRENT POINTER: {pointer:05d}",
            f"TOTAL FIELDS FILLED: {filled:02d}",
            DASHES,
        ]

    header("EX 5 : UNSTRING WITH MULTIPLE DELIMITERS INTO MULTIPLE DESTINATIONS")
    source = pic_x(multi, 30)
    out.append(f"SOURCE STRING: {source}")
    delimiters = [Delimiter("<", True), Delimiter(">", True), Delimiter("!"), Delimiter("|")]
    received = [(" " * 5, " ", 0)] * 6
    fields, _, _ = unstring(source, delimiters, 6)
    for i, field in enumerate(fields):
        received[i] = (pic_x(field.value, 5), pic_x(field.delimiter, 1), field.count % 10)
    for i, (value, delimiter, count) in enumerate(received, start=1):
        out += [
            " ",
            f"STRING NUMBER: +{i:09d}",
            f"VALUE: {value}",
            f"DELIMITER: {delimiter}",
            f"CHAR COUNT:{count}",
            DASHES,
        ]
    out += ["TOTALS: ", f"FIELDS FILLED: {len(fields) % 100:02d}"]

    header("EX 6 : UNSTRING FORMATTED NUMBER")
    number = "$123,456.12"
    out.append(f"SOURCE VALUE: {number}")
    fields, _, _ = unstring(number[1:], [Delimiter(","), Delimiter(".")], 3)
    for i, field in enumerate(fields, start=1):
        out.append(f"PART {i}: {move_to_unsigned(field.value, 3)}")
    out.append(" ")
    return "".join(line + "\n" for line in out)


def _verdict(value: str) -> str:
    return f"{value} {'is numeric!' if is_numeric(value) else 'is not numeric.'}"


def run_is_numeric(plain: str, justified: str, trimmed: str) -> str:
    """is_numeric.cbl given the three lines typed at its ACCEPTs, as a terminal shows it."""
    zero_filled = pic_x_justified(justified, 10)
    leading = len(zero_filled) - len(zero_filled.lstrip(" "))
    zero_filled = "0" * leading + zero_filled[leading:]
    return (
        f"(plain) Enter a value: {plain}\n{_verdict(pic_x(plain, 10))}\n"
        f"(right justify, zero fill) Enter another value: {justified}\n{_verdict(zero_filled)}\n"
        f"(trim) Enter a third value: {trimmed}\n{_verdict(trim(pic_x(trimmed, 10)))}\n"
    )


def run_numval(first: str, second: str) -> str:
    """numval_test.cbl given the two lines typed at its ACCEPTs, as a terminal shows it."""
    total = numval(pic_x(first, 10)) + int(accept_unsigned(second, 10))
    return (
        f"Enter first number: {first}\nEnter second number: {second}\n"
        f"Total: {display_comp_2(to_comp_2(total))}\n"
    )


def run_comp(line: str) -> str:
    """comp_test.cbl given the line typed at its INPUT prompt, as a terminal shows it."""
    comp = (12 * 2) % 1000
    accepted = accept_unsigned(line, 3)
    return (
        f"COMP: {comp:03d}\nDISP:{comp:03d}\nDYNA:{comp:>3d}\n"
        f"INPUT: {line}\nINPUT: {accepted}\nCOMP: {accepted}\n"
    )


# --- display_test: a 24x80 screen ----------------------------------------------------------------

SCREEN_LINES, SCREEN_COLUMNS = 24, 80
EXIT_MESSAGE = "end of program, please press a key to exit"


@dataclass(frozen=True)
class DisplayStatement:
    source: str
    line: int
    column: int
    blank_line: bool = False
    erase_eol: bool = False
    bell: bool = False
    colors: tuple[int, int] | None = None  # (foreground, background), GnuCOBOL colors 0-7


DISPLAY_STATEMENTS = (
    DisplayStatement('display "hello world" at 0505', 5, 5),
    DisplayStatement('display "hello world" line 06 column 05', 6, 5),
    DisplayStatement(
        'display "hello world" line 07 column 05 with blank line', 7, 5, blank_line=True
    ),
    DisplayStatement(
        'display "hello world" line 08 column 05 with erase eol', 8, 5, erase_eol=True
    ),
    DisplayStatement('display "hello world" line 09 column 05 with bell', 9, 5, bell=True),
    DisplayStatement(
        'display "hello world" background-color 03 foreground-color 06 at 1005',
        10,
        5,
        colors=(6, 3),
    ),
)


@dataclass
class Span:
    text: str
    colors: tuple[int, int] | None


def run_display(steps: int) -> list[list[Span]]:
    """The screen after the first ``steps`` DISPLAY statements of display-test.cbl. One step
    past the last statement is GOBACK, where the runtime asks for a key below the output."""
    blank = (" ", None)
    screen = [[blank] * SCREEN_COLUMNS for _ in range(SCREEN_LINES)]

    def put(text: str, line: int, column: int, colors=None) -> int:
        row = screen[line - 1]
        end = min(column - 1 + len(text), SCREEN_COLUMNS)
        for i in range(column - 1, end):
            row[i] = (text[i - column + 1], colors)
        return end

    for statement in DISPLAY_STATEMENTS[:steps]:
        if statement.blank_line:
            screen[statement.line - 1] = [blank] * SCREEN_COLUMNS
        end = put("hello world", statement.line, statement.column, statement.colors)
        if statement.erase_eol:
            screen[statement.line - 1][end:] = [blank] * (SCREEN_COLUMNS - end)
    if steps > len(DISPLAY_STATEMENTS):
        put(EXIT_MESSAGE, DISPLAY_STATEMENTS[-1].line + 1, 1)

    rows = []
    for row in screen:
        spans: list[Span] = []
        for char, colors in row:
            if spans and spans[-1].colors == colors:
                spans[-1].text += char
            else:
                spans.append(Span(char, colors))
        rows.append(spans)
    return rows


# --- Pages ---------------------------------------------------------------------------------------


@dataclass
class Field:
    name: str
    label: str
    value: str
    size: int


def _program_page(request: Request, slug: str, fields: list[Field], output: str, note: str):
    return templates.TemplateResponse(
        request,
        "examples/strings/program.html",
        {"example": catalog.find(slug), "fields": fields, "output": output, "note": note},
    )


ACCEPT_NOTE = (
    "Each field is a line typed at the program's ACCEPT, spaces included; the output is the "
    "terminal transcript, with what was typed echoed after each prompt."
)


def _trim_page(request: Request, value: str):
    fields = [Field("value", "ws-test-string-1 (PIC X(30)) VALUE", value, 30)]
    note = "The value replaces the literal in ws-test-string-1's VALUE clause; spaces are kept."
    return _program_page(request, "trim", fields, run_on_bytes(run_trim, value), note)


@router.get("/examples/trim", response_class=HTMLResponse)
def trim_page(request: Request):
    return _trim_page(request, TRIM_DEFAULT)


@router.post("/examples/trim", response_class=HTMLResponse)
def trim_run(request: Request, form: CobolForm):
    return _trim_page(request, form.get("value", TRIM_DEFAULT))


def _unstring_page(request: Request, values: dict[str, str]):
    labels = {
        "simple": "Examples 1-3 source (PIC X(30))",
        "single": "Example 4 source (PIC X(30))",
        "multi": "Example 5 source (PIC X(30))",
    }
    fields = [Field(name, labels[name], values[name], 30) for name in UNSTRING_DEFAULTS]
    note = "Each value replaces the literal MOVEd into ws-source-str before that example."
    return _program_page(
        request, "unstring", fields, run_on_bytes(run_unstring, *values.values()), note
    )


@router.get("/examples/unstring", response_class=HTMLResponse)
def unstring_page(request: Request):
    return _unstring_page(request, dict(UNSTRING_DEFAULTS))


@router.post("/examples/unstring", response_class=HTMLResponse)
def unstring_run(request: Request, form: CobolForm):
    return _unstring_page(request, {k: form.get(k, v) for k, v in UNSTRING_DEFAULTS.items()})


IS_NUMERIC_DEFAULTS = {"plain": "123", "justified": "123", "trimmed": "123"}


def _is_numeric_page(request: Request, values: dict[str, str]):
    labels = {
        "plain": "(plain) Enter a value",
        "justified": "(right justify, zero fill) Enter another value",
        "trimmed": "(trim) Enter a third value",
    }
    fields = [Field(name, labels[name], values[name], 10) for name in IS_NUMERIC_DEFAULTS]
    return _program_page(
        request, "is-numeric", fields, run_on_bytes(run_is_numeric, *values.values()), ACCEPT_NOTE
    )


@router.get("/examples/is-numeric", response_class=HTMLResponse)
def is_numeric_page(request: Request):
    return _is_numeric_page(request, dict(IS_NUMERIC_DEFAULTS))


@router.post("/examples/is-numeric", response_class=HTMLResponse)
def is_numeric_run(request: Request, form: CobolForm):
    return _is_numeric_page(request, {k: form.get(k, v) for k, v in IS_NUMERIC_DEFAULTS.items()})


NUMVAL_DEFAULTS = {"first": "12.5", "second": "7"}


def _numval_page(request: Request, values: dict[str, str]):
    fields = [
        Field("first", "Enter first number (PIC X(10), read with NUMVAL)", values["first"], 10),
        Field("second", "Enter second number (PIC 9(10))", values["second"], 10),
    ]
    return _program_page(
        request, "numval", fields, run_on_bytes(run_numval, *values.values()), ACCEPT_NOTE
    )


@router.get("/examples/numval", response_class=HTMLResponse)
def numval_page(request: Request):
    return _numval_page(request, dict(NUMVAL_DEFAULTS))


@router.post("/examples/numval", response_class=HTMLResponse)
def numval_run(request: Request, form: CobolForm):
    return _numval_page(request, {k: form.get(k, v) for k, v in NUMVAL_DEFAULTS.items()})


def _comp_page(request: Request, line: str):
    fields = [Field("input", "INPUT (PIC 999)", line, 3)]
    return _program_page(request, "comp-test", fields, run_on_bytes(run_comp, line), ACCEPT_NOTE)


@router.get("/examples/comp-test", response_class=HTMLResponse)
def comp_page(request: Request):
    return _comp_page(request, "5")


@router.post("/examples/comp-test", response_class=HTMLResponse)
def comp_run(request: Request, form: CobolForm):
    return _comp_page(request, form.get("input", "5"))


@router.get("/examples/display-test", response_class=HTMLResponse)
def display_page(request: Request, step: int | None = None):
    last = len(DISPLAY_STATEMENTS) + 1
    steps = last if step is None else max(0, min(step, last))
    return templates.TemplateResponse(
        request,
        "examples/strings/display.html",
        {
            "example": catalog.find("display-test"),
            "statements": DISPLAY_STATEMENTS,
            "steps": steps,
            "last": last,
            "rows": run_display(steps),
            "bell": any(s.bell for s in DISPLAY_STATEMENTS[:steps]),
        },
    )

"""Screen I/O: ACCEPT, ACCEPT SECURE, screen size and mouse.

Screen-mode programs draw on a curses terminal, so each port replays the program on a
``Screen`` model and the page renders that terminal.
"""

from dataclasses import dataclass, field

from fastapi import APIRouter, Request
from fastapi.responses import HTMLResponse

from app import catalog
from app.forms import CobolForm
from app.templating import templates

router = APIRouter()

EXIT_WAIT_MESSAGE = "end of program, please press a key to exit"
FIELD_WIDTH = 16
MAX_INPUT = 255


@dataclass(frozen=True)
class Style:
    background: int | None = None
    foreground: int | None = None
    highlight: bool = False

    @property
    def css(self) -> str:
        classes = []
        if self.background is not None:
            classes.append(f"bg-{self.background}")
        if self.foreground is not None:
            classes.append(f"fg-{self.foreground}")
        if self.highlight:
            classes.append("hl")
        return " ".join(classes)


PLAIN = Style()


@dataclass(frozen=True)
class Run:
    text: str
    css: str


@dataclass
class Screen:
    """A curses terminal: DISPLAY ... AT writes at a 1-based line and column, wraps at the
    right edge and drops whatever runs past the bottom-right corner."""

    lines: int
    columns: int
    cells: list[list[tuple[str, Style]]] = field(init=False)

    def __post_init__(self) -> None:
        self.clear()

    def clear(self) -> None:
        self.cells = [[(" ", PLAIN)] * self.columns for _ in range(self.lines)]

    def resize(self, lines: int, columns: int) -> None:
        """A terminal resize keeps what fits at the same place and crops the rest."""
        old = self.cells
        self.lines, self.columns = lines, columns
        self.clear()
        for row, cells in zip(self.cells, old, strict=False):
            row[: len(cells)] = cells[:columns]
            del row[columns:]

    def display(self, line: int, column: int, text: str, style: Style = PLAIN) -> None:
        start = (line - 1) * self.columns + column - 1
        for offset, char in enumerate(text):
            row, col = divmod(start + offset, self.columns)
            if row >= self.lines:
                break
            self.cells[row][col] = (char, style)

    def cell(self, line: int, column: int) -> tuple[str, Style]:
        return self.cells[line - 1][column - 1]

    def text(self) -> str:
        """The screen as ``tmux capture-pane`` prints it, without trailing blanks."""
        rows = ["".join(char for char, _ in row).rstrip() for row in self.cells]
        while rows and not rows[-1]:
            rows.pop()
        return "\n".join(rows)

    def rows(self) -> list[list[Run]]:
        result = []
        for row in self.cells:
            runs: list[list] = []
            for char, style in row:
                if runs and runs[-1][1] == style:
                    runs[-1][0] += char
                else:
                    runs.append([char, style])
            result.append([Run(text, style.css) for text, style in runs])
        return result


def pic_x(value: str, width: int) -> str:
    """MOVE to PIC X(width) of what a line-mode ACCEPT reads: the field holds UTF-8 bytes,
    so a cut can split a character, which then shows as U+FFFD."""
    data = value.encode("utf-8")[:width]
    return (data + b" " * (width - len(data))).decode("utf-8", errors="replace")


def field_positions(typed: str) -> list[str]:
    """What typing into a screen field stores, one entry per position: curses reads a
    non-ASCII character as one key per UTF-8 byte, and each of those stores a space."""
    positions: list[str] = []
    for char in typed:
        if ord(char) < 128:
            positions.append(char)
        else:
            positions.extend(" " * len(char.encode("utf-8")))
    return positions


def typed_into_field(typed: str, width: int = FIELD_WIDTH) -> str:
    """A screen field's value after typing: once the cursor reaches the last position it
    stays there, so every extra key overwrites that position."""
    positions = field_positions(typed)
    if len(positions) > width:
        positions = positions[: width - 1] + positions[-1:]
    return "".join(positions).ljust(width)


def ascii_upper(value: str) -> str:
    return "".join(char.upper() if "a" <= char <= "z" else char for char in value)


def has_control_characters(value: str) -> bool:
    return any(ord(char) < 32 or ord(char) == 127 for char in value)


def _page(request: Request, slug: str, template: str, context: dict, status_code: int = 200):
    return templates.TemplateResponse(
        request,
        f"examples/screen/{template}",
        {"example": catalog.find(slug), **context},
        status_code=status_code,
    )


# accept.cbl

ACCEPT_FIELDS = ("simple", "timeout", "auto_skip", "no_echo", "upper")


def accept_console(simple: str) -> list[str]:
    """The line-mode half, up to ACCEPT OMITTED, which switches to screen mode."""
    return [
        f"Simple accept. Enter a value: {simple}",
        f"You entered: {pic_x(simple, FIELD_WIDTH)}",
        "Press any key to enter screen mode.",
    ]


def accept_screen(timeout: str, auto_skip: str, no_echo: str, upper: str) -> Screen:
    """The screen-mode half. An empty timeout field stands for letting the 3 seconds run
    out, which leaves the field blank."""
    screen = Screen(24, 80)

    timed = typed_into_field(timeout)
    screen.display(1, 1, "Enter value or wait 3 seconds: ")
    screen.display(1, 32, timed)
    screen.display(2, 1, "You entered: ")
    screen.display(2, 14, timed)

    skipped = typed_into_field(auto_skip)
    screen.display(3, 1, "Enter 16 chars to auto skip: ")
    screen.display(3, 30, skipped)
    screen.display(4, 1, "You entered: ")
    screen.display(4, 14, skipped)

    screen.display(5, 1, "Enter a value (no echo): ")
    screen.display(6, 1, "You entered: ")
    screen.display(6, 14, typed_into_field(no_echo))

    upper_value = ascii_upper(typed_into_field(upper))
    screen.display(7, 1, "Enter a value: ")
    screen.display(7, 16, upper_value)
    screen.display(8, 1, "You entered: ")
    screen.display(8, 14, upper_value)

    screen.display(9, 1, EXIT_WAIT_MESSAGE)
    return screen


def accept_errors(values: dict[str, str]) -> dict[str, str]:
    errors = {}
    for name, value in values.items():
        if len(value) > MAX_INPUT:
            errors[name] = f"Type at most {MAX_INPUT} characters."
        elif name == "simple" and ("\r" in value or "\n" in value):
            errors[name] = "Type a single line."
        elif name != "simple" and has_control_characters(value):
            errors[name] = "Control characters can't be typed into a screen field."
    if "auto_skip" not in errors and len(field_positions(values["auto_skip"])) > FIELD_WIDTH:
        errors["auto_skip"] = (
            "Auto-skip ends the field at 16 positions (a non-ASCII character takes one per "
            "UTF-8 byte), so type at most 16."
        )
    return errors


@router.get("/examples/accept", response_class=HTMLResponse)
def accept_page(request: Request):
    values = dict.fromkeys(ACCEPT_FIELDS, "")
    return _page(request, "accept", "accept.html", {"values": values, "errors": {}})


@router.post("/examples/accept", response_class=HTMLResponse)
def accept_run(request: Request, form: CobolForm):
    values = {name: form.get(name, "") for name in ACCEPT_FIELDS}
    errors = accept_errors(values)
    if errors:
        context = {"values": values, "errors": errors}
        return _page(request, "accept", "accept.html", context, status_code=422)
    screen = accept_screen(
        values["timeout"], values["auto_skip"], values["no_echo"], values["upper"]
    )
    context = {
        "values": values,
        "errors": {},
        "console": accept_console(values["simple"]),
        "rows": screen.rows(),
    }
    return _page(request, "accept", "accept.html", context)


# accept-secure.cbl


def accept_secure_screen(password: str) -> Screen:
    screen = Screen(24, 80)
    screen.display(1, 1, "Enter password: ")
    screen.display(1, 17, "*" * min(len(field_positions(password)), FIELD_WIDTH))
    screen.display(2, 4, "You entered: ")
    screen.display(2, 17, typed_into_field(password))
    screen.display(3, 1, EXIT_WAIT_MESSAGE)
    return screen


@router.get("/examples/accept-secure", response_class=HTMLResponse)
def accept_secure_page(request: Request):
    return _page(request, "accept-secure", "accept_secure.html", {"error": None})


@router.post("/examples/accept-secure", response_class=HTMLResponse)
def accept_secure_run(request: Request, form: CobolForm):
    password = form.get("password", "")
    error = None
    if len(password) > MAX_INPUT:
        error = f"Type at most {MAX_INPUT} characters."
    elif has_control_characters(password):
        error = "Control characters can't be typed into a screen field."
    if error:
        return _page(
            request, "accept-secure", "accept_secure.html", {"error": error}, status_code=422
        )
    rows = accept_secure_screen(password).rows()
    return _page(request, "accept-secure", "accept_secure.html", {"error": None, "rows": rows})


# get_screen_size.cbl

READS_PER_METHOD = 3
SIZE_STEPS = READS_PER_METHOD * 2 + 1
MIN_LINES, MAX_LINES = 10, 300
MIN_COLUMNS, MAX_COLUMNS = 40, 300
HEADER_ACCEPT = "Using 'ACCEPT ... FROM LINES' and 'ACCEPT ... FROM COLUMNS' to get screen size:"
HEADER_CALL = "Using 'CBL_GET_SCR_SIZE' to get screen size:"


def pic_zz9(value: int) -> str:
    return f"{value % 1000:>3}"


def screen_size_screen(sizes: list[tuple[int, int]]) -> Screen:
    """Replay the program on a terminal that is ``sizes[i]`` (lines, columns) for its
    i-th size read; a seventh size is the terminal at the Enter that ends the program."""
    screen = Screen(*sizes[0])
    screen.display(1, 1, HEADER_ACCEPT)
    for step, (lines, columns) in enumerate(sizes[: READS_PER_METHOD * 2]):
        screen.resize(lines, columns)
        if step < READS_PER_METHOD:
            shown = (lines, columns)
        else:
            if step == READS_PER_METHOD:
                screen.clear()
                screen.display(1, 1, HEADER_CALL)
            # CBL_GET_SCR_SIZE fills BINARY-CHAR UNSIGNED fields, which wrap past 255.
            shown = (lines % 256, columns % 256)
        screen.display(2, 1, "-" * 61)
        screen.display(3, 1, "Current screen size: ")
        screen.display(4, 1, f"Columns: {pic_zz9(shown[1])}")
        screen.display(5, 1, f"  Lines: {pic_zz9(shown[0])}")
        screen.display(7, 1, "Resize and press enter to continue")
    if len(sizes) == SIZE_STEPS:
        screen.resize(*sizes[-1])
        screen.display(9, 1, "Done.")
        screen.display(10, 1, EXIT_WAIT_MESSAGE)
    return screen


def whole_number(text: str | None) -> int | None:
    if text is None or not (text.isascii() and text.isdigit()) or len(text) > 4:
        return None
    return int(text)


def parse_sizes(text: str) -> list[tuple[int, int]] | None:
    """``"80x24,100x30"`` (columns x lines) as (lines, columns) pairs."""
    if len(text) > SIZE_STEPS * len("9999x9999,"):
        return None
    sizes = []
    for item in filter(None, text.split(",")):
        columns, _, lines = item.partition("x")
        lines, columns = whole_number(lines), whole_number(columns)
        if lines is None or columns is None:
            return None
        sizes.append((lines, columns))
    return sizes


def size_error(lines: int, columns: int) -> str | None:
    if not MIN_LINES <= lines <= MAX_LINES:
        return f"Lines must be between {MIN_LINES} and {MAX_LINES}."
    if not MIN_COLUMNS <= columns <= MAX_COLUMNS:
        return f"Columns must be between {MIN_COLUMNS} and {MAX_COLUMNS}."
    return None


@router.get("/examples/screen-size", response_class=HTMLResponse)
def screen_size_page(
    request: Request, sizes: str = "", lines: str | None = None, columns: str | None = None
):
    """Each Enter submits the reads so far in ``sizes`` plus the terminal's size now. An
    invalid size keeps the run where it was."""
    context: dict = {
        "lines": "24" if lines is None else lines,
        "columns": "80" if columns is None else columns,
        "error": None,
    }
    history = parse_sizes(sizes)
    if history is None or len(history) >= SIZE_STEPS or any(size_error(*size) for size in history):
        history, context["error"] = [], "That run of the program can't be replayed; start again."
    elif lines is not None or columns is not None:
        size = (whole_number(lines), whole_number(columns))
        if None in size:
            context["error"] = "Lines and columns must be whole numbers."
        else:
            context["error"] = size_error(*size)
        if context["error"] is None:
            history = [*history, size]
    context["history"] = ",".join(f"{cols}x{rows}" for rows, cols in history)
    context["step"] = len(history)
    context["steps"] = SIZE_STEPS
    if history:
        context["rows"] = screen_size_screen(history).rows()
        context["size"] = history[-1]
    status_code = 422 if context["error"] else 200
    return _page(request, "screen-size", "screen_size.html", context, status_code=status_code)


# mouse_example.cbl

MOUSE_LINES, MOUSE_COLUMNS = 24, 80
CANVAS_LINES = 18
MAX_COLOR = 7
MOUSE_HELP = (
    "Esc to exit. Number keys to change cursor draw color. Left mouse down to draw current color."
)
HELP_STYLE = Style(background=1, foreground=7, highlight=True)


@dataclass
class Paint:
    """The program's state between passes of its PERFORM UNTIL ws-exit loop."""

    canvas: list[int | None] = field(
        default_factory=lambda: [None] * (CANVAS_LINES * MOUSE_COLUMNS)
    )
    color: int = 1
    stopped: bool = False

    def key(self, key: str) -> None:
        """A key ends the 1-character ACCEPT ... UPPER; a non-ASCII key is read as bytes
        that each store a space, which the program ignores."""
        if len(key) != 1 or ord(key) >= 128:
            return
        key = key.upper()
        if key == "Q":
            self.stopped = True
        elif key.isdigit():
            self.color = min(int(key), MAX_COLOR)

    def escape(self) -> None:
        self.stopped = True

    def click(self, line: int, column: int) -> None:
        """A left press moves the CURSOR IS field to the mouse and paints that cell
        (rows 1-18 only); the release that follows paints nothing."""
        if 1 <= line <= CANVAS_LINES and 1 <= column <= MOUSE_COLUMNS:
            self.canvas[(line - 1) * MOUSE_COLUMNS + column - 1] = self.color

    def screen(self) -> Screen:
        screen = Screen(MOUSE_LINES, MOUSE_COLUMNS)
        for index, color in enumerate(self.canvas):
            if color is not None:
                line, column = divmod(index, MOUSE_COLUMNS)
                screen.display(line + 1, column + 1, " ", Style(background=color))
        screen.display(19, 1, "Current Draw color:")
        screen.display(20, 1, MOUSE_HELP, HELP_STYLE)
        screen.display(19, 21, " ", Style(background=self.color))
        return screen

    def encode(self) -> str:
        return "".join("." if color is None else str(color) for color in self.canvas)

    @classmethod
    def decode(cls, canvas: str, color: str) -> "Paint | None":
        if len(canvas) != CANVAS_LINES * MOUSE_COLUMNS or not set(canvas) <= set(".01234567"):
            return None
        if color not in tuple("01234567"):
            return None
        cells = [None if char == "." else int(char) for char in canvas]
        return cls(canvas=cells, color=int(color))


def parse_cell(value: str) -> tuple[int, int] | None:
    line, _, column = value.partition("-")
    line, column = whole_number(line), whole_number(column)
    if line is None or column is None:
        return None
    return line, column


def _mouse_page(request: Request, paint: Paint, error: str | None = None, status_code=200):
    screen = paint.screen()
    rows = screen.rows()
    canvas = [
        [(line, column, screen.cell(line, column)[1].css) for column in range(1, MOUSE_COLUMNS + 1)]
        for line in range(1, CANVAS_LINES + 1)
    ]
    context = {
        "paint": paint,
        "encoded": paint.encode(),
        "canvas": canvas,
        "status_rows": rows[CANVAS_LINES:],
        "error": error,
    }
    return _page(request, "mouse", "mouse.html", context, status_code=status_code)


@router.get("/examples/mouse", response_class=HTMLResponse)
def mouse_page(request: Request):
    return _mouse_page(request, Paint())


@router.post("/examples/mouse", response_class=HTMLResponse)
def mouse_event(request: Request, form: CobolForm):
    paint = Paint.decode(form.get("canvas", ""), form.get("color", ""))
    if paint is None:
        return _mouse_page(request, Paint(), "The drawing could not be read; starting over.", 422)
    if "escape" in form:
        paint.escape()
    elif "cell" in form:
        cell = parse_cell(form["cell"])
        if cell is None:
            return _mouse_page(request, paint, "Pick a cell on the canvas.", 422)
        paint.click(*cell)
    else:
        paint.key(form.get("key", ""))
    return _mouse_page(request, paint)

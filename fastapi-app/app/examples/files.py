from dataclasses import dataclass, field

from fastapi import APIRouter, Request
from fastapi.responses import HTMLResponse

from app import catalog
from app.forms import CobolForm
from app.templating import templates

router = APIRouter()


def _lines(text: str) -> list[str]:
    """The lines of a LINE SEQUENTIAL file; a final newline does not start another record."""
    text = text.replace("\r\n", "\n")
    if not text:
        return []
    return text.removesuffix("\n").split("\n")


def _pic_x_bytes(value: str, width: int) -> bytes:
    # PIC X sizes are in bytes, so UTF-8 text such as "José" takes one position per byte.
    return value.encode()[:width].ljust(width, b" ")


def _pic_x(value: str, width: int) -> str:
    return _pic_x_bytes(value, width).decode(errors="replace")


# merge_sort/merge_sort_test.cbl

MERGE_SORT_FILE_1 = """\
1,last-1,first-1,5423,comment-1
5,last-5,first-5,12323,comment-5
10,last-10,first-10,653,comment-10
50,last-50,first-50,5050,comment-50
25,last-25,first-25,7725,comment-25
75,last-75,first-75,1175,comment-75
"""

MERGE_SORT_FILE_2 = """\
999,last-999,first-999,1610,comment-99
3,last-03,first-03,3331,comment-03
30,last-30,first-30,8765,comment-30
85,last-85,first-85,4567,comment-85
24,last-24,first-24,247,comment-24
"""


@dataclass(frozen=True)
class Customer:
    id: int
    last_name: str
    first_name: str
    contract_id: int
    comment: str

    def record(self) -> str:
        """The 135-character record: 9(5) x(50) x(50) 9(5) x(25)."""
        return (
            f"{self.id:05d}{_pic_x(self.last_name, 50)}{_pic_x(self.first_name, 50)}"
            f"{self.contract_id:05d}{_pic_x(self.comment, 25)}"
        )


@dataclass
class MergeSortRun:
    display: list[str]
    files: dict[str, list[str]]


def _pic_9_5(value: str, name: str) -> int:
    # MOVE of a larger whole number to PIC 9(5) keeps its last five digits.
    digits = value.strip(" ")
    if not digits.isascii() or not digits.isdigit():
        raise ValueError(f"{name} must be a whole number")
    return int(digits[-5:])


def parse_customers(text: str, file_name: str, errors: list[str]) -> list[Customer]:
    """One customer per non-blank line: id,last name,first name,contract id,comment."""
    customers = []
    for number, line in enumerate(_lines(text), start=1):
        if not line.strip():
            continue
        fields = line.split(",", 4)
        if len(fields) != 5:
            errors.append(f"{file_name} line {number}: expected 5 comma-separated fields")
            continue
        try:
            customers.append(
                Customer(
                    id=_pic_9_5(fields[0], "customer id"),
                    last_name=fields[1],
                    first_name=fields[2],
                    contract_id=_pic_9_5(fields[3], "contract id"),
                    comment=fields[4],
                )
            )
        except ValueError as error:
            errors.append(f"{file_name} line {number}: {error}")
    return customers


def merge_sort(east: list[Customer], west: list[Customer]) -> MergeSortRun:
    # GnuCOBOL's MERGE sorts its inputs too, so out-of-order input still comes out in key
    # order; records with equal keys keep their input order (file 1 first), as does SORT.
    merged = sorted([*east, *west], key=lambda customer: customer.id)
    by_contract = sorted(merged, key=lambda customer: customer.contract_id, reverse=True)

    display = ["Creating test data files...", "Merging and sorting files..."]
    display += [customer.record() for customer in merged]
    display.append("Sorting merged file on descending contract id....")
    display += [customer.record() for customer in by_contract]
    display.append("Done.")

    def line_sequential(customers: list[Customer]) -> list[str]:
        return [customer.record().rstrip(" ") for customer in customers]

    return MergeSortRun(
        display=display,
        files={
            "test-file-1.txt": line_sequential(east),
            "test-file-2.txt": line_sequential(west),
            "merge-output.txt": line_sequential(merged),
            "sorted-contract-id.txt": line_sequential(by_contract),
        },
    )


def _merge_sort_page(request: Request, file_1: str, file_2: str) -> HTMLResponse:
    errors: list[str] = []
    east = parse_customers(file_1, "test-file-1.txt", errors)
    west = parse_customers(file_2, "test-file-2.txt", errors)
    return templates.TemplateResponse(
        request,
        "examples/files/merge_sort.html",
        {
            "example": catalog.find("merge-sort"),
            "file_1": file_1,
            "file_2": file_2,
            "errors": errors,
            "run": None if errors else merge_sort(east, west),
        },
    )


@router.get("/examples/merge-sort", response_class=HTMLResponse)
def merge_sort_page(request: Request):
    return _merge_sort_page(request, MERGE_SORT_FILE_1, MERGE_SORT_FILE_2)


@router.post("/examples/merge-sort", response_class=HTMLResponse)
def merge_sort_run(request: Request, form: CobolForm):
    return _merge_sort_page(request, form.get("file_1", ""), form.get("file_2", ""))


# report_writer/report_test.cbl

REPORT_INPUT = (catalog.REPO_ROOT / "report_writer" / "input.txt").read_text(encoding="utf-8")

# f-test-record: student id 9(6), student name x(20), major xxx, number of courses 99.
RECORD_LENGTH = 31
FIRST_DETAIL = 6
LAST_DETAIL = 42
DETAILS_PER_PAGE = LAST_DETAIL - FIRST_DETAIL + 1
# GnuCOBOL 3.1.2 starts each following page on the last line (66) of the page before, so
# page n begins 65 lines after page n - 1.
PAGE_ADVANCE = 65


@dataclass
class ReportRun:
    display: list[str]
    report: list[str] = field(default_factory=list)


def read_records(text: str) -> list[bytes]:
    """READ of a LINE SEQUENTIAL file: carriage returns are dropped, short lines padded
    with spaces and long lines cut to the record length (in bytes)."""
    return [_pic_x_bytes(line.replace("\r", ""), RECORD_LENGTH) for line in _lines(text)]


def _place(line: bytes, column: int, text: bytes) -> bytes:
    return line.ljust(column - 1, b" ") + text


def _numeric(value: bytes) -> bytes:
    # SOURCE from an unsigned PIC 9 field to PIC 9: spaces become zeros, the rest is copied.
    return value.replace(b" ", b"0")


def _detail_line(record: bytes) -> str:
    line = _place(b"", 4, _numeric(record[0:6]))
    line = _place(line, 15, record[6:26])
    line = _place(line, 40, record[26:29])
    line = _place(line, 46, _numeric(record[29:31]))
    return line.rstrip(b" ").decode(errors="replace")


def report_writer(text: str) -> ReportRun:
    records = read_records(text)
    # The loop GENERATEs once more after AT END with the last record still in the record
    # area (spaces when the file is empty), so the last line is always printed twice.
    generated = [*records, records[-1] if records else b" " * RECORD_LENGTH]

    display = ["Starting test report program.", "Init test report."]
    display += ["Generate report line."] * len(generated)
    display += ["Terminate report.", "Done."]

    pages = -(-len(generated) // DETAILS_PER_PAGE)
    report = [""] * (pages * PAGE_ADVANCE + 1)
    report[0] = " " * 43 + "Customer Order Report"
    report[1] = f"{'PAGE':>103}{1:>4}"
    for index, record in enumerate(generated):
        page, row = divmod(index, DETAILS_PER_PAGE)
        report[page * PAGE_ADVANCE + FIRST_DETAIL + row - 1] = _detail_line(record)

    return ReportRun(display=display, report=report)


def _report_writer_page(request: Request, text: str) -> HTMLResponse:
    return templates.TemplateResponse(
        request,
        "examples/files/report_writer.html",
        {
            "example": catalog.find("report-writer"),
            "input": text,
            "run": report_writer(text),
        },
    )


@router.get("/examples/report-writer", response_class=HTMLResponse)
def report_writer_page(request: Request):
    return _report_writer_page(request, REPORT_INPUT)


@router.post("/examples/report-writer", response_class=HTMLResponse)
def report_writer_run(request: Request, form: CobolForm):
    return _report_writer_page(request, form.get("input", ""))

"""Ports of the records group: redefines, search, json_generate, xml_generate.

COBOL storage is bytes, so these ports work on the UTF-8 bytes of the input (a
``PIC X(10)`` holds 10 bytes, as with ``cobc``) and return the program's output
as bytes; pages decode it for display.
"""

import math
import re
import struct
from dataclasses import dataclass
from fractions import Fraction

from fastapi import APIRouter, Request
from fastapi.responses import HTMLResponse

from app import catalog
from app.forms import CobolForm
from app.templating import templates

router = APIRouter()


# --- shared COBOL semantics ------------------------------------------------


def to_bytes(value: str | bytes) -> bytes:
    return value if isinstance(value, bytes) else value.encode("utf-8")


def pic_x(value: str | bytes, size: int) -> bytes:
    """MOVE an alphanumeric value to ``PIC X(size)``: truncate or pad with spaces."""
    return to_bytes(value)[:size].ljust(size, b" ")


def _isspace(byte: int) -> bool:
    return byte in b" \t\n\v\f\r"


def _isdigit(byte: int) -> bool:
    return 0x30 <= byte <= 0x39


def move_alnum_to_unsigned(value: str | bytes, size: int) -> bytes:
    """MOVE an alphanumeric value to ``PIC 9(size)`` (libcob cob_move_alphanum_to_display)."""
    src = to_bytes(value)
    out = bytearray(b"0" * size)
    pos, end = 0, len(src)
    while pos < end and _isspace(src[pos]):
        pos += 1
    if pos < end and src[pos] in b"+-":
        pos += 1
    count = 0
    for byte in src[pos:]:
        if byte == ord("."):
            break
        if _isdigit(byte):
            count += 1
    dest = 0
    if count < size:
        dest = size - count
    else:
        while count > size:
            count -= 1
            while not _isdigit(src[pos]):
                pos += 1
            pos += 1
    points = 0
    while pos < end and dest < size:
        byte = src[pos]
        if _isdigit(byte):
            out[dest] = byte
            dest += 1
        elif byte == ord("."):
            points += 1
            if points > 1:
                return b"0" * size
        elif not (_isspace(byte) or byte == ord(",")):
            return b"0" * size
        pos += 1
    return bytes(out)


def accept_unsigned(line: str | bytes, size: int) -> bytes:
    """ACCEPT a line into ``PIC 9(size)``: libcob keeps the first ``size`` bytes, then MOVEs."""
    return move_alnum_to_unsigned(to_bytes(line)[:size], size)


def display_double(value: float) -> str:
    """DISPLAY of a COMP-2 field: C ``%-.16G`` cleaned up like libcob's clean_double."""
    text = f"{value:.16G}"
    if "E" in text:
        mantissa, exponent = text.rsplit("E", 1)
        sign, digits = exponent[0], exponent[1:]
        if digits.startswith("0"):
            digits = digits[1:]
        return f"{mantissa}E{sign}{digits}"
    if text in ("NAN", "-NAN"):
        return "NaN"
    return text


NUMERIC_LITERAL = re.compile(r"[+-]?(?:\d*\.)?\d+")


def literal_to_double(literal: str) -> float:
    """MOVE a numeric literal to COMP-2: GMP's mpf_get_d truncates toward zero."""
    exact = Fraction(literal)
    if exact == 0:
        return 0.0
    nearest = float(exact)
    if abs(Fraction(nearest)) > abs(exact):
        nearest = math.nextafter(nearest, 0.0)
    return nearest


def cobol_trim(data: bytes) -> bytes:
    """FUNCTION TRIM: drop leading and trailing spaces (an all-space field keeps one)."""
    stripped = data.strip(b" ")
    return stripped if stripped else b" "


def _trimmed_content(field: bytes) -> bytes:
    """libcob get_trimmed_data: trailing spaces off (one kept if all spaces), cut at NUL."""
    trimmed = field.rstrip(b" ") or b" "
    return trimmed.split(b"\0", 1)[0]


# --- redefines.cbl ---------------------------------------------------------


@dataclass
class Customer:
    type: str = "1"
    name_entry: str = "person"
    first_name: str = ""
    last_name: str = ""
    corp_name: str = ""
    street: str = ""
    state: str = ""
    zip_code: str = ""


DEFAULT_CUSTOMERS = (
    Customer("1", "person", "test-first", "test-last", "", "123 fake st", "NV", "12345"),
    Customer("2", "corp", "", "", "no-name corp", "567 real st", "NY", "11795"),
    Customer("1", "corp", "", "", "SET CORP VALUE", "890 what st", "MA", "09345"),
)
DEFAULT_DISP_VALUE = "ABC123"
DEFAULT_COMP_VALUE = "12345.63"


@dataclass
class RedefinesResult:
    output: bytes
    customer_names: list[bytes]
    disp_storage: list[bytes]


def redefines(
    customers: list[Customer] | tuple[Customer, ...] = DEFAULT_CUSTOMERS,
    disp_value: str = DEFAULT_DISP_VALUE,
    comp_value: str = DEFAULT_COMP_VALUE,
) -> RedefinesResult:
    """Port of redefines.cbl; ``comp_value`` must match NUMERIC_LITERAL."""
    lines: list[bytes] = [b" "]
    names: list[bytes] = []
    for number, customer in enumerate(customers, start=1):
        lines.append(
            {
                1: b"1. Person record with first/last name entered.",
                2: b"2. Corp record with corp name entered.",
                3: b"3. Person record with corp name entered.",
            }[number]
        )
        if customer.name_entry == "person":
            names.append(pic_x(customer.first_name, 10) + pic_x(customer.last_name, 20))
        else:
            names.append(pic_x(customer.corp_name, 30))

    lines += [b" ", b"Displaying fake customer data:", b"-" * 30, b" "]
    for customer, name in zip(customers, names, strict=True):
        if customer.type == "1":
            lines += [b"Customer Type: PERSON", b"First Name: " + name[:10]]
            lines.append(b"Last Name: " + name[10:])
        else:
            lines += [b"Customer Type: CORP", b"Company name: " + name]
        lines += [
            b"Address: ",
            pic_x(customer.street, 20),
            pic_x(customer.state, 2) + b", " + move_alnum_to_unsigned(customer.zip_code, 5),
            b"-" * 30,
            b" ",
        ]

    disp_1 = pic_x(disp_value, 10)
    disp_2 = struct.pack("<d", literal_to_double(comp_value)) + b"  "
    rule = b"-" * 40
    for header, storage in (
        (b"Redefines with different variable types:", None),
        (None, disp_1),
        (None, disp_2),
    ):
        if header is not None:
            lines += [b" ", header, rule]
            continue
        if storage is disp_1:
            lines.append(b"Value entered in ws-data-disp-value: " + to_bytes(disp_value))
        else:
            lines += [rule, b"Value entered in ws-data-comp-value: " + to_bytes(comp_value)]
        comp = display_double(struct.unpack("<d", storage[:8])[0]).encode()
        lines += [
            b"ws-data-disp-value x(10): " + storage,
            b"ws-data-comp-value comp-2: " + comp,
            b" ",
        ]
    return RedefinesResult(b"".join(line + b"\n" for line in lines), names, [disp_1, disp_2])


# --- search.cbl ------------------------------------------------------------

ITEMS = (
    (b"0001", b"0101", b"0500", b"test item 1", b"2021/01/01"),
    (b"0002", b"0102", b"0499", b"test item 2", b"2021/02/02"),
    (b"0003", b"0103", b"0498", b"test item 3", b"2021/03/03"),
)
NO_KEY_ITEMS = (
    (b"0002", b"Value of id 2."),
    (b"0003", b"Value of id 3."),
    (b"0001", b"Value of id 1."),
)
SEARCH_PROMPTS = (
    "Enter id-1 to search for: ",
    "Enter id-1 to search for: ",
    "Enter id-2 to search for: ",
    "Enter id-3 to search for: ",
    "Enter id: ",
)
DEFAULT_SEARCH_INPUTS = ("3", "2", "102", "499", "1")
RULE = b"=" * 50


def _compare(left: bytes, right: bytes) -> int:
    return (left > right) - (left < right)


def _search_all(keys: list[tuple[int, bytes, bool]]) -> int | None:
    """GnuCOBOL's SEARCH ALL: binary search; keys compared in key order, the last memcmp steers."""
    head, tail = 0, len(ITEMS) + 1
    while head < tail - 1:
        idx = (head + tail) // 2
        ret = 0
        for column, value, ascending in keys:
            item = ITEMS[idx - 1][column]
            ret = _compare(item, value) if ascending else _compare(value, item)
            if ret != 0:
                break
        if ret == 0:
            return idx - 1
        if ret < 0:
            head = idx
        else:
            tail = idx
    return None


def _found_item(lines: list[bytes], index: int | None) -> None:
    if index is None:
        lines.append(b"Item not found.")
        return
    id_1, id_2, id_3, name, date = ITEMS[index]
    lines += [
        b" Record found:",
        b"-" * 16,
        b"Item id-1: " + id_1,
        b"Item id-2: " + id_2,
        b"Item id-3: " + id_3,
        b"Item Name: " + name.ljust(16),
        b"Item Date: " + date,
        b" ",
    ]


def search(inputs: list[str] | tuple[str, ...] = DEFAULT_SEARCH_INPUTS) -> bytes:
    """Port of search.cbl as a terminal transcript: each typed line is echoed after its prompt."""
    typed = [to_bytes(line).splitlines()[0] if line else b"" for line in inputs]
    accepted = [accept_unsigned(line, 4) for line in typed]

    def prompt(n: int) -> bytes:
        return SEARCH_PROMPTS[n].encode() + typed[n]

    lines = [b" ", RULE, b"Searching keyed table using binary search.", prompt(0)]
    _found_item(lines, _search_all([(0, accepted[0], True)]))
    lines += [b" ", RULE, b"Searching again with all required ids matching."]
    lines += [prompt(1), prompt(2), prompt(3)]
    keys = [(0, accepted[1], True), (1, accepted[2], True), (2, accepted[3], False)]
    _found_item(lines, _search_all(keys))
    lines += [b" ", RULE, b"Searching not keyed table using sequential search.", prompt(4)]
    match = next((item for item in NO_KEY_ITEMS if item[0] == accepted[4]), None)
    if match is None:
        lines.append(b"Item not found.")
    else:
        lines += [
            b" Record found:",
            b"-" * 15,
            b"   ws-no-key-id: " + match[0],
            b"ws-no-key-value: " + match[1].ljust(25),
            b" ",
        ]
    lines.append(b" ")
    return b"".join(line + b"\n" for line in lines)


# --- json_generate.cbl and xml_generate.cbl --------------------------------

DEFAULT_RECORD = {"name": "Test Name", "value": "Test Value", "blank": "", "flag": "enabled"}
XML_OUT_FIELD_TOO_SMALL = b"+000000400"


def build_record(name: str, value: str, blank: str, enabled: bool) -> list[bytes]:
    flag = pic_x("true" if enabled else "false", 5)
    return [pic_x(name, 10), pic_x(value, 10), pic_x(blank, 10), flag]


def _json_string(data: bytes) -> bytes:
    """json-c's json_escape_str with JSON_C_TO_STRING_PLAIN (``/`` is escaped too)."""
    escapes = {
        0x08: b"\\b",
        0x0A: b"\\n",
        0x0D: b"\\r",
        0x09: b"\\t",
        0x0C: b"\\f",
        0x22: b'\\"',
        0x5C: b"\\\\",
        0x2F: b"\\/",
    }
    out = bytearray(b'"')
    for byte in data:
        if byte in escapes:
            out += escapes[byte]
        elif byte < 0x20:
            out += b"\\u00%02x" % byte
        else:
            out.append(byte)
    return bytes(out + b'"')


def _format_count(count: int) -> bytes:
    return b"%04d" % (count % 10000)


def json_generate(
    name: str = "Test Name", value: str = "Test Value", blank: str = "", enabled: bool = True
) -> bytes:
    """Port of json_generate.cbl.

    The document never overflows the 256-byte output field: at most 35 escaped bytes
    (6 each, as ``\\u00XX``) plus the keys come to 255 bytes.
    """
    fields = build_record(name, value, blank, enabled)
    members = zip((b"name", b"value", b"ws-record-blank", b"enabled"), fields, strict=True)
    body = b",".join(_json_string(k) + b":" + _json_string(_trimmed_content(f)) for k, f in members)
    document = b'{"ws-record":{' + body + b"}}"
    lines = [
        b"JSON document successfully generated.",
        b"Generated JSON for record: " + b"".join(fields),
        b"-" * 28,
        cobol_trim(document.ljust(256)),
        b"-" * 28,
        b"JSON output character count: " + _format_count(len(document)),
        b"Done.",
    ]
    return b"".join(line + b"\n" for line in lines)


def _xml_text(data: bytes) -> bytes:
    """libxml2 xmlEncodeSpecialChars, used by xmlTextWriterWriteString for element text."""
    escapes = {0x3C: b"&lt;", 0x3E: b"&gt;", 0x26: b"&amp;", 0x22: b"&quot;", 0x0D: b"&#13;"}
    return b"".join(escapes.get(byte, bytes([byte])) for byte in data)


def _has_invalid_xml_char(field: bytes) -> bool:
    return any((byte < 0x20 or byte == 0x7F) and byte not in (0x09, 0x0A, 0x0D) for byte in field)


def xml_generate(
    name: str = "Test Name", value: str = "Test Value", blank: str = "", enabled: bool = True
) -> bytes:
    """Port of xml_generate.cbl (SUPPRESS WHEN SPACES, the flag as an attribute)."""
    fields = build_record(name, value, blank, enabled)
    children = b""
    for tag, field in zip((b"name", b"value", b"ws-record-blank"), fields[:3], strict=True):
        if field.strip(b" ") == b"":
            continue
        if _has_invalid_xml_char(field):
            tag, content = b"hex." + tag, field.hex().encode()
        else:
            content = _xml_text(_trimmed_content(field))
        children += b"<" + tag + b">" + content + b"</" + tag + b">"
    root = b'<ws-record enabled="' + fields[3].rstrip(b" ") + b'"'
    root += b">" + children + b"</ws-record>" if children else b"/>"
    document = b'<?xml version="1.0"?>\n' + root
    # libxml2 ends the document with a newline; libcob only drops it if it fits in the field.
    if len(document) + 1 > 256:
        return b"Error generating xml error " + XML_OUT_FIELD_TOO_SMALL + b"\n"
    lines = [
        b"XML document successfully generated.",
        b"Generated xml for record: " + b"".join(fields),
        b"-" * 28,
        cobol_trim(document.ljust(256)),
        b"-" * 28,
        b"XML output character count: " + _format_count(len(document)),
        b"Done.",
    ]
    return b"".join(line + b"\n" for line in lines)


# --- pages -----------------------------------------------------------------


def _page(request: Request, slug: str, context: dict, status_code: int = 200) -> HTMLResponse:
    example = catalog.find(slug)
    context = {"example": example, **context}
    if isinstance(context.get("output"), bytes):
        context["output"] = context["output"].decode("utf-8", "replace")
    template = f"examples/records/{slug.replace('-', '_')}.html"
    return templates.TemplateResponse(request, template, context, status_code=status_code)


def _redefines_page(request, customers, disp_value, comp_value):
    error = None
    if not NUMERIC_LITERAL.fullmatch(comp_value):
        error = "The COMP-2 value must be a numeric literal, like 12345.63 or -0.5."
    elif sum(ch.isdigit() for ch in comp_value) > 38:
        error = "A numeric literal has at most 38 digits."
    context = {"customers": customers, "disp_value": disp_value, "comp_value": comp_value}
    if error:
        return _page(request, "redefines", {**context, "error": error}, status_code=422)
    result = redefines(customers, disp_value, comp_value)
    context.update(output=result.output, names=result.customer_names, storage=result.disp_storage)
    return _page(request, "redefines", context)


@router.get("/examples/redefines", response_class=HTMLResponse)
def redefines_page(request: Request):
    customers = [Customer(**vars(c)) for c in DEFAULT_CUSTOMERS]
    return _redefines_page(request, customers, DEFAULT_DISP_VALUE, DEFAULT_COMP_VALUE)


@router.post("/examples/redefines", response_class=HTMLResponse)
def redefines_run(request: Request, form: CobolForm):
    customers = []
    for n in range(1, 4):
        fields = {f: form.get(f"c{n}_{f}", "") for f in vars(Customer())}
        fields["type"] = "2" if fields["type"] == "2" else "1"
        fields["name_entry"] = "corp" if fields["name_entry"] == "corp" else "person"
        customers.append(Customer(**fields))
    disp_value = form.get("disp_value", "")
    comp_value = form.get("comp_value", "")
    return _redefines_page(request, customers, disp_value, comp_value)


@router.get("/examples/search", response_class=HTMLResponse)
def search_page(request: Request):
    inputs = list(DEFAULT_SEARCH_INPUTS)
    return _page(request, "search", {"inputs": inputs, "output": search(inputs)})


@router.post("/examples/search", response_class=HTMLResponse)
def search_run(request: Request, form: CobolForm):
    inputs = [form.get(f"input{n}", "") for n in range(len(SEARCH_PROMPTS))]
    return _page(request, "search", {"inputs": inputs, "output": search(inputs)})


def _generate_page(request: Request, slug: str, record: dict[str, str]) -> HTMLResponse:
    port = json_generate if slug == "json-generate" else xml_generate
    output = port(record["name"], record["value"], record["blank"], record["flag"] == "enabled")
    return _page(request, slug, {"record": record, "output": output})


def _record_from(form: dict[str, str]) -> dict[str, str]:
    record = {key: form.get(key, "") for key in ("name", "value", "blank")}
    record["flag"] = "disabled" if form.get("flag") == "disabled" else "enabled"
    return record


@router.get("/examples/json-generate", response_class=HTMLResponse)
def json_generate_page(request: Request):
    return _generate_page(request, "json-generate", dict(DEFAULT_RECORD))


@router.post("/examples/json-generate", response_class=HTMLResponse)
def json_generate_run(request: Request, form: CobolForm):
    return _generate_page(request, "json-generate", _record_from(form))


@router.get("/examples/xml-generate", response_class=HTMLResponse)
def xml_generate_page(request: Request):
    return _generate_page(request, "xml-generate", dict(DEFAULT_RECORD))


@router.post("/examples/xml-generate", response_class=HTMLResponse)
def xml_generate_run(request: Request, form: CobolForm):
    return _generate_page(request, "xml-generate", _record_from(form))

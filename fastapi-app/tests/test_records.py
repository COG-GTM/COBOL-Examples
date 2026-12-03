import html

import pytest

from app.examples import records
from app.examples.records import Customer
from tests.conftest import FIXTURES


def cobc(name: str) -> bytes:
    """Real `cobc -x` output (bytes: the redefines output is not valid UTF-8)."""
    return (FIXTURES / "records" / name).read_bytes()


def page_output(response) -> str:
    return html.unescape(response.text.split('data-testid="output">', 1)[1].split("</pre>", 1)[0])


CUSTOM_CUSTOMERS = (
    Customer("2", "person", "Jane", "Doe", "x", "1 Main", "CA", "1"),
    Customer(
        "1",
        "corp",
        "",
        "",
        "Acme Widgets International Ltd!!",
        "999999 long street name here",
        "ORX",
        "123456",
    ),
    Customer("1", "person", "é漢字abcdefgh", "ü", "", "café", "ñx", "12a"),
)


def test_redefines_matches_cobc():
    assert records.redefines().output == cobc("redefines.txt")


def test_redefines_with_edited_values_matches_cobc():
    result = records.redefines(CUSTOM_CUSTOMERS, "héllo wörld", "-0.1")
    assert result.output == cobc("redefines_custom.txt")


@pytest.mark.parametrize(
    ("literal", "shown"),
    [("0.1", "0.09999999999999999"), ("12345.63", "12345.63"), ("-0", "0"), ("1E5", None)],
)
def test_comp_2_literal_truncates_like_gmp(literal, shown):
    if shown is None:
        assert not records.NUMERIC_LITERAL.fullmatch(literal)
    else:
        assert records.display_double(records.literal_to_double(literal)) == shown


def test_display_double_drops_one_exponent_zero():
    assert records.display_double(1e-6) == "1E-6"
    assert records.display_double(6.041250258948924e-154) == "6.041250258948924E-154"
    assert records.display_double(float("nan")) == "NaN"


@pytest.mark.parametrize(
    ("typed", "stored"),
    [
        ("3", b"0003"),
        ("", b"0000"),
        (" 1 2", b"0012"),
        ("1a2", b"0000"),
        ("12ab", b"0012"),
        ("12345", b"1234"),
        ("4,99", b"0499"),
        ("-0102", b"0010"),
        ("1.5", b"0001"),
    ],
)
def test_accept_into_pic_9(typed, stored):
    assert records.accept_unsigned(typed, 4) == stored


def test_search_matches_cobc_terminal_transcript():
    assert records.search() == cobc("search.txt")
    assert records.search(["4", "1", "101", "499", "12ab"]) == cobc("search_not_found.txt")


def test_json_generate_matches_cobc():
    assert records.json_generate() == cobc("json_generate.txt")
    escaped = records.json_generate("a/b", '"q"\\', "\x01\t\x7f", False)
    assert escaped == cobc("json_generate_escapes.txt")


def test_xml_generate_matches_cobc():
    assert records.xml_generate() == cobc("xml_generate.txt")
    assert records.xml_generate("<&>", "'\"", "\x01\x02", False) == cobc("xml_generate_escapes.txt")
    assert records.xml_generate("", "   ", "", True) == cobc("xml_generate_suppressed.txt")
    assert records.xml_generate("&" * 10, "&" * 10, "&" * 10) == cobc("xml_generate_overflow.txt")


def test_xml_generate_needs_room_for_the_final_newline():
    fits = records.xml_generate("&" * 10, "&" * 10, "&&&<<<aaaa")
    assert fits == cobc("xml_generate_just_fits.txt")
    exact_fit = records.xml_generate("&" * 10, "&" * 10, "&&&<<<aaaa", False)
    assert exact_fit == cobc("xml_generate_exact_fit.txt")
    at_capacity = records.xml_generate("&" * 10, "&" * 10, "&&&&&<aaaa")
    assert at_capacity == cobc("xml_generate_at_capacity.txt")


def test_search_reads_one_line_per_accept():
    assert records.search(["3\nignored", "2", "102", "499", "1"]) == cobc("search.txt")


@pytest.mark.parametrize("slug", ["redefines", "search", "json-generate", "xml-generate"])
def test_pages_show_the_default_run(client, slug):
    response = client.get(f"/examples/{slug}")
    assert response.status_code == 200
    assert "not been ported yet" not in response.text
    fixture = {"redefines": "redefines.txt", "search": "search.txt"}.get(
        slug, slug.replace("-", "_") + ".txt"
    )
    assert page_output(response) == cobc(fixture).decode("utf-8", "replace")
    assert f"/examples/{slug}/source?file=0" in response.text


def test_redefines_form_runs_the_port(client):
    data = {"disp_value": "héllo wörld", "comp_value": "-0.1"}
    for n, c in enumerate(CUSTOM_CUSTOMERS, start=1):
        data.update({f"c{n}_{field}": value for field, value in vars(c).items()})
    response = client.post("/examples/redefines", data=data)
    assert page_output(response) == cobc("redefines_custom.txt").decode("utf-8", "replace")
    assert "9a 99 99 99 99 99 b9 bf" not in response.text
    assert "99 99 99 99 99 99 b9 bf 20 20" in response.text


def test_redefines_rejects_a_non_numeric_comp_value(client):
    response = client.post("/examples/redefines", data={"comp_value": "abc"})
    assert response.status_code == 422
    assert "numeric literal" in response.text


def test_search_form_keeps_typed_input(client):
    data = {"input0": "4", "input1": "1", "input2": "101", "input3": "499", "input4": "12ab"}
    response = client.post("/examples/search", data=data)
    assert page_output(response) == cobc("search_not_found.txt").decode()


def test_generate_forms_keep_empty_and_spaced_fields(client):
    data = {"name": "", "value": "   ", "blank": "", "flag": "enabled"}
    response = client.post("/examples/xml-generate", data=data)
    assert page_output(response) == cobc("xml_generate_suppressed.txt").decode()
    data = {"name": "a/b", "value": '"q"\\', "blank": "\x01\t\x7f", "flag": "disabled"}
    response = client.post("/examples/json-generate", data=data)
    assert page_output(response) == cobc("json_generate_escapes.txt").decode()

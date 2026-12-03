import html
import re

import pytest

from app.examples.files import (
    MERGE_SORT_FILE_1,
    MERGE_SORT_FILE_2,
    REPORT_INPUT,
    merge_sort,
    parse_customers,
    report_writer,
)
from tests.conftest import FIXTURES, fixture

# The merge-sort-custom, merge-sort-utf8 and merge-sort-empty fixtures come from a copy of
# merge_sort_test.cbl whose create-test-data paragraph is replaced by test files written
# beforehand; every other fixture is the output of the unmodified programs.


def raw_fixture(name: str) -> str:
    """A fixture with its carriage returns kept."""
    with open(FIXTURES / "files" / name, encoding="utf-8", newline="") as file:
        return file.read()


def file_lines(name: str) -> list[str]:
    return fixture(f"files/{name}").splitlines()


def displayed(lines: list[str]) -> str:
    return "\n".join(lines) + "\n"


def pre(page: str, attribute: str) -> str:
    match = re.search(rf"<pre {attribute}>(.*?)</pre>", page, re.DOTALL)
    assert match, attribute
    return html.unescape(match.group(1))


def customers(file_1: str, file_2: str):
    errors: list[str] = []
    east = parse_customers(file_1, "test-file-1.txt", errors)
    west = parse_customers(file_2, "test-file-2.txt", errors)
    assert errors == []
    return east, west


def test_merge_sort_matches_cobc():
    run = merge_sort(*customers(MERGE_SORT_FILE_1, MERGE_SORT_FILE_2))
    assert displayed(run.display) == fixture("files/merge-sort-output.txt")
    for name, lines in run.files.items():
        assert lines == file_lines(f"merge-sort-{name}")


@pytest.mark.parametrize("case", ["custom", "utf8"])
def test_merge_sort_custom_files_match_cobc(case):
    run = merge_sort(
        *customers(
            fixture(f"files/merge-sort-{case}-test-file-1-input.txt"),
            fixture(f"files/merge-sort-{case}-test-file-2-input.txt"),
        )
    )
    assert displayed(run.display) == fixture(f"files/merge-sort-{case}-output.txt")
    assert run.files["merge-output.txt"] == file_lines(f"merge-sort-{case}-merge-output.txt")
    assert run.files["sorted-contract-id.txt"] == file_lines(
        f"merge-sort-{case}-sorted-contract-id.txt"
    )


def test_merge_sort_of_empty_files_matches_cobc():
    run = merge_sort(*customers("", ""))
    assert displayed(run.display) == fixture("files/merge-sort-empty-output.txt")


@pytest.mark.parametrize(
    ("line", "message"),
    [
        ("1,last,first,2", "expected 5 comma-separated fields"),
        ("x,last,first,2,c", "customer id must be a whole number"),
        ("1,last,first,-2,c", "contract id must be a whole number"),
        ("1,last,first,,c", "contract id must be a whole number"),
    ],
)
def test_merge_sort_reports_unreadable_lines(line, message):
    errors: list[str] = []
    parse_customers(f"1,a,b,2,c\n{line}\n", "test-file-2.txt", errors)
    assert errors == [f"test-file-2.txt line 2: {message}"]


def test_merge_sort_page_runs_the_default_files(client):
    page = client.get("/examples/merge-sort").text
    assert pre(page, 'class="output" data-testid="display"') + "\n" == fixture(
        "files/merge-sort-output.txt"
    )
    assert pre(page, 'data-file="sorted-contract-id.txt"').splitlines() == file_lines(
        "merge-sort-sorted-contract-id.txt"
    )
    assert "not been ported yet" not in page
    assert "/examples/merge-sort/source?file=0" in page


def test_merge_sort_page_runs_submitted_files(client):
    file_1 = fixture("files/merge-sort-custom-test-file-1-input.txt").replace("\n", "\r\n")
    file_2 = fixture("files/merge-sort-custom-test-file-2-input.txt").replace("\n", "\r\n")
    page = client.post("/examples/merge-sort", data={"file_1": file_1, "file_2": file_2}).text
    assert pre(page, 'class="output" data-testid="display"') + "\n" == fixture(
        "files/merge-sort-custom-output.txt"
    )
    assert pre(page, 'data-file="merge-output.txt"').splitlines() == file_lines(
        "merge-sort-custom-merge-output.txt"
    )


def test_merge_sort_page_accepts_empty_files(client):
    page = client.post("/examples/merge-sort", data={"file_1": "", "file_2": ""}).text
    assert pre(page, 'class="output" data-testid="display"') + "\n" == fixture(
        "files/merge-sort-empty-output.txt"
    )


def test_merge_sort_page_shows_errors_instead_of_output(client):
    response = client.post("/examples/merge-sort", data={"file_1": "1,a,b", "file_2": ""})
    assert response.status_code == 200
    assert "test-file-1.txt line 1: expected 5 comma-separated fields" in response.text
    assert 'data-testid="display"' not in response.text


@pytest.mark.parametrize("case", ["", "empty-", "irregular-", "three-pages-", "utf8-"])
def test_report_writer_matches_cobc(case):
    text = raw_fixture(f"report-writer-{case}input.txt") if case else REPORT_INPUT
    run = report_writer(text)
    assert displayed(run.display) == fixture(f"files/report-writer-{case}output.txt")
    assert displayed(run.report) == raw_fixture(f"report-writer-{case}report.txt")


def test_report_writer_page_runs_input_txt(client):
    page = client.get("/examples/report-writer").text
    assert pre(page, 'class="output" data-testid="display"') + "\n" == fixture(
        "files/report-writer-output.txt"
    )
    assert pre(page, 'data-file="report.txt"') + "\n" == fixture("files/report-writer-report.txt")
    assert "/examples/report-writer/source?file=1" in page


@pytest.mark.parametrize("case", ["empty", "irregular", "three-pages", "utf8"])
def test_report_writer_page_runs_submitted_input(client, case):
    text = raw_fixture(f"report-writer-{case}-input.txt")
    page = client.post("/examples/report-writer", data={"input": text}).text
    assert pre(page, 'class="output" data-testid="display"') + "\n" == fixture(
        f"files/report-writer-{case}-output.txt"
    )
    assert pre(page, 'data-file="report.txt"') + "\n" == raw_fixture(
        f"report-writer-{case}-report.txt"
    )


def test_report_writer_reads_browser_line_endings_like_newlines(client):
    text = raw_fixture("report-writer-three-pages-input.txt")
    page = client.post("/examples/report-writer", data={"input": text.replace("\n", "\r\n")})
    assert pre(page.text, 'data-file="report.txt"') + "\n" == raw_fixture(
        "report-writer-three-pages-report.txt"
    )

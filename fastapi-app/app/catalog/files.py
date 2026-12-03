from app.catalog import Example

EXAMPLES = (
    Example(
        "merge-sort",
        "MERGE and SORT",
        "Sort and merge sequential files.",
        ("merge_sort/merge_sort_test.cbl",),
        ported=True,
    ),
    Example(
        "report-writer",
        "Report Writer",
        "Produce a paged report from an input file.",
        ("report_writer/report_test.cbl", "report_writer/input.txt"),
        ported=True,
    ),
)

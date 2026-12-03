from app.catalog import Example

EXAMPLES = (
    Example(
        "trim",
        "TRIM",
        "Trim leading and trailing spaces with the TRIM intrinsic.",
        ("trim/trim.cbl", "trim/README.md"),
        ported=True,
    ),
    Example(
        "unstring",
        "UNSTRING",
        "Split a delimited string into fields.",
        ("unstring/unstring.cbl", "unstring/README.md"),
        ported=True,
    ),
    Example(
        "is-numeric",
        "IS NUMERIC",
        "Class tests on numeric and alphanumeric fields.",
        ("is_numeric/is_numeric.cbl",),
        ported=True,
    ),
    Example(
        "numval",
        "NUMVAL",
        "Convert text to a number with FUNCTION NUMVAL.",
        ("numval_test/numval_test.cbl",),
        ported=True,
    ),
    Example(
        "comp-test",
        "COMP fields",
        "Binary and floating-point COMP storage.",
        ("comp_test/comp_test.cbl",),
        ported=True,
    ),
    Example(
        "display-test",
        "DISPLAY",
        "DISPLAY formatting of numeric fields.",
        ("display_test/display-test.cbl",),
        ported=True,
    ),
)

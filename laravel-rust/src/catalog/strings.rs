use super::{Example, Source};

pub const EXAMPLES: &[Example] = &[
    Example {
        slug: "trim",
        title: "TRIM",
        summary: "Trim leading and trailing spaces with the TRIM intrinsic.",
        ported: false,
        sources: &[
            Source {
                path: "trim/trim.cbl",
                text: include_str!("../../../trim/trim.cbl"),
            },
            Source {
                path: "trim/README.md",
                text: include_str!("../../../trim/README.md"),
            },
        ],
    },
    Example {
        slug: "unstring",
        title: "UNSTRING",
        summary: "Split a delimited string into fields.",
        ported: false,
        sources: &[
            Source {
                path: "unstring/unstring.cbl",
                text: include_str!("../../../unstring/unstring.cbl"),
            },
            Source {
                path: "unstring/README.md",
                text: include_str!("../../../unstring/README.md"),
            },
        ],
    },
    Example {
        slug: "is-numeric",
        title: "IS NUMERIC",
        summary: "Class tests on numeric and alphanumeric fields.",
        ported: false,
        sources: &[Source {
            path: "is_numeric/is_numeric.cbl",
            text: include_str!("../../../is_numeric/is_numeric.cbl"),
        }],
    },
    Example {
        slug: "numval",
        title: "NUMVAL",
        summary: "Convert text to a number with FUNCTION NUMVAL.",
        ported: false,
        sources: &[Source {
            path: "numval_test/numval_test.cbl",
            text: include_str!("../../../numval_test/numval_test.cbl"),
        }],
    },
    Example {
        slug: "comp-test",
        title: "COMP fields",
        summary: "Binary and floating-point COMP storage.",
        ported: false,
        sources: &[Source {
            path: "comp_test/comp_test.cbl",
            text: include_str!("../../../comp_test/comp_test.cbl"),
        }],
    },
    Example {
        slug: "display-test",
        title: "DISPLAY",
        summary: "DISPLAY formatting of numeric fields.",
        ported: false,
        sources: &[Source {
            path: "display_test/display-test.cbl",
            text: include_str!("../../../display_test/display-test.cbl"),
        }],
    },
];

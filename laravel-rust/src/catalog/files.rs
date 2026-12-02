use super::{Example, Source};

pub const EXAMPLES: &[Example] = &[
    Example {
        slug: "merge-sort",
        title: "MERGE and SORT",
        summary: "Sort and merge sequential files.",
        ported: false,
        sources: &[Source {
            path: "merge_sort/merge_sort_test.cbl",
            text: include_str!("../../../merge_sort/merge_sort_test.cbl"),
        }],
    },
    Example {
        slug: "report-writer",
        title: "Report Writer",
        summary: "Produce a paged report from an input file.",
        ported: false,
        sources: &[
            Source {
                path: "report_writer/report_test.cbl",
                text: include_str!("../../../report_writer/report_test.cbl"),
            },
            Source {
                path: "report_writer/input.txt",
                text: include_str!("../../../report_writer/input.txt"),
            },
        ],
    },
];

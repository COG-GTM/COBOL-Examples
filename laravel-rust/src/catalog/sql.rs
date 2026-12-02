use super::{Example, Source};

pub const EXAMPLES: &[Example] = &[Example {
    slug: "sql-example",
    title: "Embedded SQL",
    summary: "Connect, query and fetch rows with a cursor (esqlOC + PostgreSQL in the original; this port uses the app database).",
    ported: true,
    sources: &[
        Source {
            path: "sql/sql_example.cbl",
            text: include_str!("../../../sql/sql_example.cbl"),
        },
        Source {
            path: "sql/generated_sql_ex.cbl",
            text: include_str!("../../../sql/generated_sql_ex.cbl"),
        },
        Source {
            path: "sql/create_test_db.sql",
            text: include_str!("../../../sql/create_test_db.sql"),
        },
        Source {
            path: "sql/README.md",
            text: include_str!("../../../sql/README.md"),
        },
    ],
}];

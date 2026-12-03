from app.catalog import Example

EXAMPLES = (
    Example(
        "sql-example",
        "Embedded SQL",
        "Query accounts through three cursors (SQLite here; esqlOC + PostgreSQL originally).",
        (
            "sql/sql_example.cbl",
            "sql/generated_sql_ex.cbl",
            "sql/create_test_db.sql",
            "sql/README.md",
        ),
        ported=True,
    ),
)

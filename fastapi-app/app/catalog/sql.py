from app.catalog import Example

EXAMPLES = (
    Example(
        "sql-example",
        "Embedded SQL",
        "Connect, query and fetch rows with a cursor (esqlOC + PostgreSQL).",
        (
            "sql/sql_example.cbl",
            "sql/generated_sql_ex.cbl",
            "sql/create_test_db.sql",
            "sql/README.md",
        ),
        ported=True,
    ),
)

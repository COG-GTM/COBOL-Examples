from app.catalog import Example

EXAMPLES = (
    Example(
        "redefines",
        "REDEFINES",
        "Alternate views over the same storage.",
        ("redifines/redefines.cbl", "redifines/README.md"),
        ported=True,
    ),
    Example(
        "search",
        "SEARCH and SEARCH ALL",
        "Sequential and binary search of a table.",
        ("search/search.cbl", "search/README.md"),
        ported=True,
    ),
    Example(
        "json-generate",
        "JSON GENERATE",
        "Serialize a record as JSON.",
        ("json_generate/json_generate.cbl", "json_generate/README.md"),
        ported=True,
    ),
    Example(
        "xml-generate",
        "XML GENERATE",
        "Serialize a record as XML.",
        ("xml_generate/xml_generate.cbl", "xml_generate/README.md"),
        ported=True,
    ),
)

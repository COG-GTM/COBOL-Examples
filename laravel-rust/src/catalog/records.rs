use super::{Example, Source};

pub const EXAMPLES: &[Example] = &[
    Example {
        slug: "redefines",
        title: "REDEFINES",
        summary: "Alternate views over the same storage.",
        ported: false,
        sources: &[
            Source {
                path: "redifines/redefines.cbl",
                text: include_str!("../../../redifines/redefines.cbl"),
            },
            Source {
                path: "redifines/README.md",
                text: include_str!("../../../redifines/README.md"),
            },
        ],
    },
    Example {
        slug: "search",
        title: "SEARCH and SEARCH ALL",
        summary: "Sequential and binary search of a table.",
        ported: false,
        sources: &[
            Source {
                path: "search/search.cbl",
                text: include_str!("../../../search/search.cbl"),
            },
            Source {
                path: "search/README.md",
                text: include_str!("../../../search/README.md"),
            },
        ],
    },
    Example {
        slug: "json-generate",
        title: "JSON GENERATE",
        summary: "Serialize a record as JSON.",
        ported: false,
        sources: &[
            Source {
                path: "json_generate/json_generate.cbl",
                text: include_str!("../../../json_generate/json_generate.cbl"),
            },
            Source {
                path: "json_generate/README.md",
                text: include_str!("../../../json_generate/README.md"),
            },
        ],
    },
    Example {
        slug: "xml-generate",
        title: "XML GENERATE",
        summary: "Serialize a record as XML.",
        ported: false,
        sources: &[
            Source {
                path: "xml_generate/xml_generate.cbl",
                text: include_str!("../../../xml_generate/xml_generate.cbl"),
            },
            Source {
                path: "xml_generate/README.md",
                text: include_str!("../../../xml_generate/README.md"),
            },
        ],
    },
];

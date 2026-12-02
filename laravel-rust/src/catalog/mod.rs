mod files;
mod records;
mod runtime;
mod screen;
mod sql;
mod strings;

use serde::Serialize;

#[derive(Debug, Clone, Copy, Serialize)]
pub struct Source {
    pub path: &'static str,
    pub text: &'static str,
}

#[derive(Debug, Clone, Copy, Serialize)]
pub struct Example {
    pub slug: &'static str,
    pub title: &'static str,
    pub summary: &'static str,
    pub ported: bool,
    pub sources: &'static [Source],
}

#[derive(Debug, Clone, Copy, Serialize)]
pub struct Group {
    pub slug: &'static str,
    pub title: &'static str,
    pub examples: &'static [Example],
}

pub const GROUPS: &[Group] = &[
    Group {
        slug: "strings",
        title: "Strings & numbers",
        examples: strings::EXAMPLES,
    },
    Group {
        slug: "records",
        title: "Records & tables",
        examples: records::EXAMPLES,
    },
    Group {
        slug: "files",
        title: "Files",
        examples: files::EXAMPLES,
    },
    Group {
        slug: "runtime",
        title: "Runtime",
        examples: runtime::EXAMPLES,
    },
    Group {
        slug: "screen",
        title: "Screen I/O",
        examples: screen::EXAMPLES,
    },
    Group {
        slug: "sql",
        title: "SQL",
        examples: sql::EXAMPLES,
    },
];

pub fn find(slug: &str) -> Option<&'static Example> {
    GROUPS
        .iter()
        .flat_map(|group| group.examples)
        .find(|example| example.slug == slug)
}

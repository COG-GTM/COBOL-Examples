use super::{Example, Source};

pub const EXAMPLES: &[Example] = &[
    Example {
        slug: "accept",
        title: "ACCEPT",
        summary: "Console and screen-mode input.",
        ported: false,
        sources: &[
            Source {
                path: "accept/accept.cbl",
                text: include_str!("../../../accept/accept.cbl"),
            },
            Source {
                path: "accept/README.md",
                text: include_str!("../../../accept/README.md"),
            },
        ],
    },
    Example {
        slug: "accept-secure",
        title: "ACCEPT SECURE",
        summary: "Masked password input.",
        ported: false,
        sources: &[Source {
            path: "accept/accept-secure.cbl",
            text: include_str!("../../../accept/accept-secure.cbl"),
        }],
    },
    Example {
        slug: "screen-size",
        title: "Screen size",
        summary: "Read the terminal's lines and columns.",
        ported: false,
        sources: &[
            Source {
                path: "screen_size/get_screen_size.cbl",
                text: include_str!("../../../screen_size/get_screen_size.cbl"),
            },
            Source {
                path: "screen_size/README.md",
                text: include_str!("../../../screen_size/README.md"),
            },
        ],
    },
    Example {
        slug: "mouse",
        title: "Mouse",
        summary: "A small drawing program driven by the mouse.",
        ported: false,
        sources: &[
            Source {
                path: "mouse/mouse_example.cbl",
                text: include_str!("../../../mouse/mouse_example.cbl"),
            },
            Source {
                path: "mouse/README.md",
                text: include_str!("../../../mouse/README.md"),
            },
        ],
    },
];

use super::{Example, Source};

pub const EXAMPLES: &[Example] = &[
    Example {
        slug: "read-command-args",
        title: "Command-line arguments",
        summary: "Read all or one specific command-line argument.",
        ported: false,
        sources: &[
            Source {
                path: "read_command_args/read_cmd_line_args.cbl",
                text: include_str!("../../../read_command_args/read_cmd_line_args.cbl"),
            },
            Source {
                path: "read_command_args/read_specific_cmd_line_args.cbl",
                text: include_str!("../../../read_command_args/read_specific_cmd_line_args.cbl"),
            },
        ],
    },
    Example {
        slug: "accept-from",
        title: "ACCEPT FROM",
        summary: "Read the date, time, day and environment from the runtime.",
        ported: false,
        sources: &[
            Source {
                path: "accept/accept_from.cbl",
                text: include_str!("../../../accept/accept_from.cbl"),
            },
            Source {
                path: "accept/README.md",
                text: include_str!("../../../accept/README.md"),
            },
        ],
    },
    Example {
        slug: "sub-program",
        title: "Sub programs",
        summary: "CALL by content and by reference, WORKING-STORAGE vs LOCAL-STORAGE, CANCEL.",
        ported: false,
        sources: &[
            Source {
                path: "sub_program/main_app.cbl",
                text: include_str!("../../../sub_program/main_app.cbl"),
            },
            Source {
                path: "sub_program/sub.cbl",
                text: include_str!("../../../sub_program/sub.cbl"),
            },
            Source {
                path: "sub_program/README.md",
                text: include_str!("../../../sub_program/README.md"),
            },
        ],
    },
    Example {
        slug: "display-timing",
        title: "DISPLAY timing",
        summary: "Time how long repeated DISPLAY statements take.",
        ported: false,
        sources: &[Source {
            path: "display_timing/display_timing.cbl",
            text: include_str!("../../../display_timing/display_timing.cbl"),
        }],
    },
];

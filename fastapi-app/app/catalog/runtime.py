from app.catalog import Example

EXAMPLES = (
    Example(
        "read-command-args",
        "Command-line arguments",
        "Read all or one specific command-line argument.",
        (
            "read_command_args/read_cmd_line_args.cbl",
            "read_command_args/read_specific_cmd_line_args.cbl",
        ),
        ported=True,
    ),
    Example(
        "accept-from",
        "ACCEPT FROM",
        "Read the date, time, day and environment from the runtime.",
        ("accept/accept_from.cbl", "accept/README.md"),
        ported=True,
    ),
    Example(
        "sub-program",
        "Sub programs",
        "CALL by content and by reference, WORKING-STORAGE vs LOCAL-STORAGE, CANCEL.",
        ("sub_program/main_app.cbl", "sub_program/sub.cbl", "sub_program/README.md"),
        ported=True,
    ),
    Example(
        "display-timing",
        "DISPLAY timing",
        "Time how long repeated DISPLAY statements take.",
        ("display_timing/display_timing.cbl",),
        ported=True,
    ),
)

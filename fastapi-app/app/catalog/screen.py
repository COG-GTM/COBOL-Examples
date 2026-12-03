from app.catalog import Example

EXAMPLES = (
    Example(
        "accept",
        "ACCEPT",
        "Console and screen-mode input.",
        ("accept/accept.cbl", "accept/README.md"),
        ported=True,
    ),
    Example(
        "accept-secure",
        "ACCEPT SECURE",
        "Masked password input.",
        ("accept/accept-secure.cbl",),
        ported=True,
    ),
    Example(
        "screen-size",
        "Screen size",
        "Read the terminal's lines and columns.",
        ("screen_size/get_screen_size.cbl", "screen_size/README.md"),
        ported=True,
    ),
    Example(
        "mouse",
        "Mouse",
        "A small drawing program driven by the mouse.",
        ("mouse/mouse_example.cbl", "mouse/README.md"),
        ported=True,
    ),
)

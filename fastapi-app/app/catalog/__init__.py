import re
from dataclasses import dataclass
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[3]


@dataclass(frozen=True)
class Example:
    slug: str
    title: str
    summary: str
    sources: tuple[str, ...]
    ported: bool = False


@dataclass(frozen=True)
class Group:
    slug: str
    title: str
    examples: tuple[Example, ...]


from app.catalog import files, records, runtime, screen, sql, strings  # noqa: E402

GROUPS = (
    Group("strings", "Strings & numbers", strings.EXAMPLES),
    Group("records", "Records & tables", records.EXAMPLES),
    Group("files", "Files", files.EXAMPLES),
    Group("runtime", "Runtime", runtime.EXAMPLES),
    Group("screen", "Screen I/O", screen.EXAMPLES),
    Group("sql", "SQL", sql.EXAMPLES),
)


def find(slug: str) -> Example | None:
    return next((e for g in GROUPS for e in g.examples if e.slug == slug), None)


def read_source(path: str) -> str:
    return (REPO_ROOT / path).read_text(encoding="utf-8")


# A COBOL literal ends with `' & '` or continues on a `-` line in column 7.
_LITERAL_JOIN = re.compile(r"['\"]\s*&\s*['\"]|[ \t]*\r?\n[^\n]{6}-[ \t]*['\"]")
_PASSWORD = re.compile(
    r"(?<!\w)(?:PWD|PASSWORD)\s*=\s*(\{(?:[^}]|\}\})*\}|[^;'\"\s]*)", re.IGNORECASE
)


def mask_passwords(text: str) -> str:
    """Mask connection-string passwords, even when COBOL splits them across literals."""
    joined, origin, start = [], [], 0
    for join in _LITERAL_JOIN.finditer(text):
        joined.append(text[start : join.start()])
        origin.extend(range(start, join.start()))
        start = join.end()
    joined.append(text[start:])
    origin.extend(range(start, len(text)))
    hidden = set()
    for match in _PASSWORD.finditer("".join(joined)):
        hidden.update(origin[i] for i in range(*match.span(1)))
    if not hidden:
        return text
    out, i = [], 0
    while i < len(text):
        if i in hidden:
            out.append("****")
            while i in hidden:
                i += 1
        else:
            out.append(text[i])
            i += 1
    return "".join(out)


def display_source(path: str) -> str:
    """Source text for the viewer, with connection-string passwords masked."""
    return mask_passwords(read_source(path))

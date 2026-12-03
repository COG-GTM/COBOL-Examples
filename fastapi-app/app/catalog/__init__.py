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
_LITERAL_JOIN = r"(?:['\"]\s*&\s*['\"]|[ \t]*\r?\n[^\n]{6}-[ \t]*['\"])"
_PASSWORD = re.compile(
    rf"\b(PWD|PASSWORD)=(\{{(?:[^}}]|\}}\}})*\}}|[^;'\"\s]*(?:{_LITERAL_JOIN}[^;'\"\s]*)*)",
    re.IGNORECASE,
)
_JOIN = re.compile(_LITERAL_JOIN)


def _mask(match: re.Match[str]) -> str:
    value = match[2]
    if value.startswith("{"):
        return f"{match[1]}=****"
    parts = _JOIN.split(value)
    joins = _JOIN.findall(value)
    masked = [("****" if part else "") for part in parts]
    if not any(parts):
        masked[0] = "****"
    out = masked[0]
    for join, part in zip(joins, masked[1:], strict=True):
        out += join + part
    return f"{match[1]}={out}"


def display_source(path: str) -> str:
    """Source text for the viewer, with connection-string passwords masked."""
    return _PASSWORD.sub(_mask, read_source(path))

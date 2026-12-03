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


_PASSWORD = re.compile(
    r"\b(PWD|PASSWORD)=((?:['\"]\s*&\s*['\"])?)(?:\{(?:[^}]|\}\})*\}|[^;'\"\s]*)",
    re.IGNORECASE,
)


def display_source(path: str) -> str:
    """Source text for the viewer, with connection-string passwords masked."""
    return _PASSWORD.sub(r"\1=\2****", read_source(path))

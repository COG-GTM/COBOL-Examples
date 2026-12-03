import os
import re
import subprocess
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


class SourceUnavailable(LookupError):
    """A source that can't be served: not committed in a git checkout, or missing."""


class GitUnavailable(SourceUnavailable):
    """The repository is a git checkout but git can't read it (missing, timed out, refused)."""


_NOT_IN_HEAD = re.compile(r"(?:exists on disk, but not|does not exist) in 'HEAD'")


def _in_git_checkout() -> bool:
    return any((folder / ".git").exists() for folder in (REPO_ROOT, *REPO_ROOT.parents))


def read_source(path: str) -> str:
    """The committed copy of a source, so local edits (like real credentials) never show.

    Without a git checkout it reads the file on disk. In a checkout (including a parent
    checkout), a file git can't serve from ``HEAD`` raises ``SourceUnavailable``.
    """
    if not _in_git_checkout():
        try:
            return (REPO_ROOT / path).read_text(encoding="utf-8")
        except FileNotFoundError as error:
            raise SourceUnavailable(path) from error
    try:
        committed = subprocess.run(
            ["git", "show", f"HEAD:./{path}"],
            cwd=REPO_ROOT,
            capture_output=True,
            check=True,
            timeout=5,
            env={**os.environ, "LC_ALL": "C"},
        ).stdout
    except subprocess.CalledProcessError as error:
        if _NOT_IN_HEAD.search(error.stderr.decode("utf-8", "replace")):
            raise SourceUnavailable(path) from error
        raise GitUnavailable(path) from error
    except (OSError, subprocess.SubprocessError) as error:
        raise GitUnavailable(path) from error
    return committed.decode("utf-8")


# Literals joined with `&` or continued on a `-` line in column 7, across
# sequence numbers in columns 1-6, blank lines, `*>` inline comments and `*` or `/` comment lines.
_COMMENT_LINE = r"\r?\n[^\n]{6}[*/][^\n]*"
_NEXT_LINE = r"\r?\n[^\n]{6}(?=[ \t])"
_GAP = rf"(?:{_COMMENT_LINE}|{_NEXT_LINE}|\*>[^\n]*|\s)*+"
_LITERAL_JOIN = re.compile(
    rf"['\"]{_GAP}&{_GAP}['\"]|[ \t]*(?:{_COMMENT_LINE}|\r?\n[ \t]*(?=\r?\n))*"
    rf"\r?\n[^\n]{{6}}-[ \t]*['\"]"
)
_PASSWORD = re.compile(r"(?<!\w)(?:PWD|PASSWORD)\s*=\s*(\{(?:[^}]|\}\})*\}|[^;\n]*)", re.IGNORECASE)


def _password_spans(text: str) -> set[int]:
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
    for join in _LITERAL_JOIN.finditer(text):
        for match in _PASSWORD.finditer(text, join.start(), join.end()):
            hidden.update(range(*match.span(1)))
    return hidden


def _without_identification_area(text: str) -> tuple[str, list[int]]:
    """The text with columns 73 and up dropped, as the fixed-format compiler reads it."""
    kept, origin, column = [], [], 0
    for i, char in enumerate(text):
        column = 0 if char == "\n" else column + 1
        if char == "\n" or column <= 72:
            kept.append(char)
            origin.append(i)
    return "".join(kept), origin


def mask_passwords(text: str) -> str:
    """Mask connection-string passwords, even when COBOL splits them across literals."""
    hidden = _password_spans(text)
    fixed, origin = _without_identification_area(text)
    hidden.update(origin[i] for i in _password_spans(fixed))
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

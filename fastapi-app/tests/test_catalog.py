import subprocess

import pytest

from app import catalog
from app.catalog import REPO_ROOT


def test_every_cobol_program_is_in_the_catalog():
    listed = {path for g in catalog.GROUPS for e in g.examples for path in e.sources}
    on_disk = {
        p.relative_to(REPO_ROOT).as_posix()
        for p in REPO_ROOT.glob("*/*.cbl")
        if not p.is_relative_to(REPO_ROOT / "fastapi-app")
    }
    assert on_disk - listed == set()


def test_every_listed_source_exists_and_reads_as_utf8():
    for group in catalog.GROUPS:
        for example in group.examples:
            for path in example.sources:
                assert (REPO_ROOT / path).is_file(), path
                catalog.read_source(path)


def test_slugs_are_unique():
    slugs = [e.slug for g in catalog.GROUPS for e in g.examples]
    assert len(slugs) == len(set(slugs))


def _git(cwd, *args):
    subprocess.run(
        ["git", "-c", "user.name=test", "-c", "user.email=test@example.com", *args],
        cwd=cwd,
        check=True,
        capture_output=True,
    )


def test_source_is_read_from_the_last_commit(tmp_path, monkeypatch):
    (tmp_path / "trim").mkdir()
    source = tmp_path / "trim" / "trim.cbl"
    source.write_text("committed\n")
    _git(tmp_path, "init", "-q")
    _git(tmp_path, "add", ".")
    _git(tmp_path, "commit", "-qm", "init")
    source.write_text("local edit\n")
    monkeypatch.setattr(catalog, "REPO_ROOT", tmp_path)
    assert catalog.read_source("trim/trim.cbl") == "committed\n"


def test_source_falls_back_to_disk_without_a_checkout(tmp_path, monkeypatch):
    (tmp_path / "trim").mkdir()
    (tmp_path / "trim" / "trim.cbl").write_text("on disk\n")
    monkeypatch.setattr(catalog, "REPO_ROOT", tmp_path)
    monkeypatch.setenv("PATH", str(tmp_path / "no-bin"))
    assert catalog.read_source("trim/trim.cbl") == "on disk\n"


def test_uncommitted_source_in_a_checkout_is_refused(tmp_path, monkeypatch):
    _git(tmp_path, "init", "-q")
    (tmp_path / "trim").mkdir()
    (tmp_path / "trim" / "trim.cbl").write_text("never committed\n")
    monkeypatch.setattr(catalog, "REPO_ROOT", tmp_path)
    with pytest.raises(catalog.SourceUnavailable):
        catalog.read_source("trim/trim.cbl")


def test_checkout_without_git_is_refused(tmp_path, monkeypatch):
    _git(tmp_path, "init", "-q")
    (tmp_path / "trim").mkdir()
    (tmp_path / "trim" / "trim.cbl").write_text("on disk\n")
    monkeypatch.setattr(catalog, "REPO_ROOT", tmp_path)
    monkeypatch.setenv("PATH", str(tmp_path / "no-bin"))
    with pytest.raises(catalog.SourceUnavailable):
        catalog.read_source("trim/trim.cbl")


def test_uncommitted_source_page_is_404(client, monkeypatch):
    def unavailable(path):
        raise catalog.SourceUnavailable(path)

    monkeypatch.setattr(catalog, "read_source", unavailable)
    assert client.get("/examples/trim/source?file=0").status_code == 404

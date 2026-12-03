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

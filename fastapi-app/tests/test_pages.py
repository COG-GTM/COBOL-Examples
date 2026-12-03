import pytest
from markupsafe import escape

from app import catalog


def test_index_links_every_example(client):
    html = client.get("/").text
    for group in catalog.GROUPS:
        assert group.title.replace("&", "&amp;") in html
        for example in group.examples:
            assert f'href="http://testserver/examples/{example.slug}"' in html


def test_ported_examples_serve_their_port(client):
    ported = [e for g in catalog.GROUPS for e in g.examples if e.ported]
    if not ported:
        pytest.skip("no example is ported yet")
    for example in ported:
        response = client.get(f"/examples/{example.slug}")
        assert response.status_code == 200, example.slug
        assert "not been ported yet" not in response.text, example.slug


def test_unported_example_page_links_its_sources(client):
    unported = next((e for g in catalog.GROUPS for e in g.examples if not e.ported), None)
    if unported is None:
        pytest.skip("every example is ported")
    response = client.get(f"/examples/{unported.slug}")
    assert response.status_code == 200
    assert "not been ported yet" in response.text
    for index, path in enumerate(unported.sources):
        assert f"/examples/{unported.slug}/source?file={index}" in response.text
        assert path in response.text


def _code_block(html):
    return html.split('<pre class="source"><code>', 1)[1].split("</code></pre>", 1)[0]


def test_source_page_shows_the_original_cobol(client):
    response = client.get("/examples/trim/source?file=0")
    assert response.status_code == 200
    expected = (catalog.REPO_ROOT / "trim/trim.cbl").read_text(encoding="utf-8")
    assert _code_block(response.text) == str(escape(expected))


def test_source_text_is_escaped(client):
    example = catalog.find("xml-generate")
    text = catalog.read_source(example.sources[1])
    assert "<" in text
    code = _code_block(client.get("/examples/xml-generate/source?file=1").text)
    assert "<" not in code
    assert code == str(escape(text))


def test_source_viewer_masks_connection_passwords(client):
    example = catalog.find("sql-example")
    for index, path in enumerate(example.sources):
        if "PWD=password" in catalog.read_source(path):
            html = client.get(f"/examples/sql-example/source?file={index}").text
            assert "PWD=password" not in html
            assert "PWD=****;" in html
            assert "UID=postgres;" in html


def test_unknown_example_and_source_are_404(client):
    assert client.get("/examples/nope").status_code == 404
    assert client.get("/examples/nope/source").status_code == 404
    assert client.get("/examples/trim/source?file=9").status_code == 404

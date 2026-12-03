import shutil
import subprocess
import time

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


@pytest.mark.skipif(
    catalog._in_git_checkout() and shutil.which("git") is None, reason="checkout needs git"
)
def test_source_page_shows_the_original_cobol(client):
    response = client.get("/examples/trim/source?file=0")
    assert response.status_code == 200
    if catalog._in_git_checkout():
        expected = subprocess.run(
            ["git", "show", "HEAD:./trim/trim.cbl"],
            cwd=catalog.REPO_ROOT,
            capture_output=True,
            check=True,
            text=True,
        ).stdout
    else:
        expected = (catalog.REPO_ROOT / "trim/trim.cbl").read_text(encoding="utf-8")
    assert _code_block(response.text) == str(escape(expected))


def test_source_text_is_escaped(client, monkeypatch):
    monkeypatch.setattr(catalog, "read_source", lambda path: f"<ws-record>&{path}</ws-record>")
    path = catalog.find("xml-generate").sources[1]
    code = _code_block(client.get("/examples/xml-generate/source?file=1").text)
    assert code == f"&lt;ws-record&gt;&amp;{path}&lt;/ws-record&gt;"


def test_source_viewer_masks_connection_passwords(client, monkeypatch):
    text = (
        "'UID=demo;' & 'PWD=s3cret;' password=hunter2; PWD={a b;c}}d}; Enter password: x\n"
        "           'PWD=open spaced''s \"q;'\n"
        "           'PWD=' &\n           'splitpw;' &\n"
        "           'PWD=part' &\n           'tail;' &\n"
        '           "PWD=contin\n      -    "ued;"\n'
        "           'PW' & 'D=splitkey;' 'PWD=' & '{x y;z}';\n"
        "           'PWD=' & *> set below\n      * real one\n           'cmtpw;'\n"
        '           "PWD=cont\n      * note\n      -    "inued;"\n'
        "           'X' & *> PWD=incomment;\n           'Y'\n"
        "000100     'PWD=' &\n000200     'seqpw;'"
    )
    monkeypatch.setattr(catalog, "read_source", lambda path: text)
    code = _code_block(client.get("/examples/sql-example/source?file=0").text)
    for secret in (
        "s3cret",
        "hunter2",
        "a b",
        "c}}d",
        "splitpw",
        "part",
        "tail",
        "contin",
        "ued",
        "splitkey",
        "x y",
        "spaced",
        "cmtpw",
        "inued",
        "incomment",
        "seqpw",
    ):
        assert secret not in code
    expected = (
        "'UID=demo;' & 'PWD=****;' password=****; PWD=****; Enter password: x\n"
        "           'PWD=****;'\n"
        "           'PWD=' &\n           '****;' &\n"
        "           'PWD=****' &\n           '****;' &\n"
        '           "PWD=****\n      -    "****;"\n'
        "           'PW' & 'D=****;' 'PWD=' & '****';\n"
        "           'PWD=' & *> set below\n      * real one\n           '****;'\n"
        '           "PWD=****\n      * note\n      -    "****;"\n'
        "           'X' & *> PWD=****;\n           'Y'\n"
        "000100     'PWD=' &\n000200     '****;'"
    )
    assert code == str(escape(expected))


def test_source_page_says_when_passwords_are_masked(client, monkeypatch):
    monkeypatch.setattr(catalog, "read_source", lambda path: "'UID=demo;' & 'PWD=s3cret;'")
    assert "masked-note" in client.get("/examples/sql-example/source?file=0").text
    monkeypatch.setattr(catalog, "read_source", lambda path: "DISPLAY 'PWD is unset'.")
    assert "masked-note" not in client.get("/examples/sql-example/source?file=0").text


def test_unknown_example_and_source_are_404(client):
    assert client.get("/examples/nope").status_code == 404
    assert client.get("/examples/nope/source").status_code == 404
    assert client.get("/examples/trim/source?file=9").status_code == 404


def test_masking_padded_blank_lines_stays_fast():
    text = "           'PWD=x;'" + "\n      " + "\n           " * 20 + "MOVE 1 TO X.\n"
    start = time.perf_counter()
    catalog.mask_passwords(text * 50)
    assert time.perf_counter() - start < 0.5


def test_masking_ignores_the_identification_area():
    first = "           'PWD=' &".ljust(72) + "IDENT001"
    text = f"{first}\n           'idpw;'\n" + "      * " + "PWD=wide;".rjust(80) + "\n"
    masked = catalog.mask_passwords(text)
    assert "idpw" not in masked
    assert "wide" not in masked

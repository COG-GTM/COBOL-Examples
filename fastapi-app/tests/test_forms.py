import asyncio

import pytest
from fastapi import FastAPI, HTTPException, Request
from fastapi.testclient import TestClient

from app.forms import MAX_FORM_BYTES, MAX_FORM_FIELDS, CobolForm, cobol_form

probe = FastAPI()


@probe.post("/echo")
def echo(form: CobolForm):
    return form


def test_form_input_is_not_trimmed():
    response = TestClient(probe).post("/echo", data={"name": "  HELLO  "})
    assert response.json() == {"name": "  HELLO  "}


def test_empty_form_field_stays_an_empty_string():
    response = TestClient(probe).post("/echo", data={"name": ""})
    assert response.json() == {"name": ""}


def test_omitted_field_is_absent():
    response = TestClient(probe).post("/echo", data={"other": "x"})
    assert response.json() == {"other": "x"}


def test_form_up_to_the_cap_is_accepted():
    value = "X" * (MAX_FORM_BYTES - len("name="))
    response = TestClient(probe).post("/echo", data={"name": value})
    assert response.status_code == 200
    assert response.json() == {"name": value}


def test_oversized_form_is_rejected():
    response = TestClient(probe).post("/echo", data={"name": "X" * MAX_FORM_BYTES})
    assert response.status_code == 413


def test_oversized_chunked_form_is_rejected():
    chunks = [b"name="] + [b"X" * 1024] * (MAX_FORM_BYTES // 1024 + 1)
    messages = [{"type": "http.request", "body": c, "more_body": True} for c in chunks]
    messages[-1]["more_body"] = False

    async def receive():
        return messages.pop(0)

    scope = {
        "type": "http",
        "method": "POST",
        "headers": [(b"content-type", b"application/x-www-form-urlencoded")],
    }
    with pytest.raises(HTTPException) as caught:
        asyncio.run(cobol_form(Request(scope, receive)))
    assert caught.value.status_code == 413


def test_file_upload_is_rejected():
    response = TestClient(probe).post("/echo", files={"upload": ("a.txt", b"hi")})
    assert response.status_code == 400


def test_form_field_limit():
    fields = {f"f{i}": "" for i in range(MAX_FORM_FIELDS)}
    assert TestClient(probe).post("/echo", data=fields).status_code == 200
    fields["one_more"] = ""
    assert TestClient(probe).post("/echo", data=fields).status_code == 400

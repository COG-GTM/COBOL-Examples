from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.forms import MAX_FORM_BYTES, CobolForm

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
    def chunks():
        yield b"name="
        for _ in range(MAX_FORM_BYTES // 1024 + 1):
            yield b"X" * 1024

    response = TestClient(probe).post(
        "/echo",
        content=chunks(),
        headers={"content-type": "application/x-www-form-urlencoded"},
    )
    assert response.status_code == 413


def test_file_upload_is_rejected():
    response = TestClient(probe).post("/echo", files={"upload": ("a.txt", b"hi")})
    assert response.status_code == 400

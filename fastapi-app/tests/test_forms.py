from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.forms import CobolForm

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

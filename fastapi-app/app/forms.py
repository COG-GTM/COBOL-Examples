from typing import Annotated

from fastapi import Depends, HTTPException, Request

MAX_FORM_BYTES = 64 * 1024
MAX_FORM_FIELDS = 100


async def _read_capped_body(request: Request) -> bytes:
    declared = request.headers.get("content-length", "")
    if declared.isdigit() and int(declared) > MAX_FORM_BYTES:
        raise HTTPException(status_code=413, detail="Form too large")
    body = bytearray()
    async for chunk in request.stream():
        body += chunk
        if len(body) > MAX_FORM_BYTES:
            raise HTTPException(status_code=413, detail="Form too large")
    return bytes(body)


async def cobol_form(request: Request) -> dict[str, str]:
    """Form fields exactly as typed.

    FastAPI's ``Form()`` parameters treat an empty field as missing (a 422, or the
    default), but an empty COBOL ``PIC X`` field is valid input, so ports read
    the raw form instead. Values are never trimmed. The body is capped at
    ``MAX_FORM_BYTES`` (413 past it) and file uploads are refused (400).
    """
    body = await _read_capped_body(request)

    async def replay():
        return {"type": "http.request", "body": body, "more_body": False}

    form = await Request(request.scope, replay).form(max_files=0, max_fields=MAX_FORM_FIELDS)
    return {key: value for key, value in form.items() if isinstance(value, str)}


CobolForm = Annotated[dict[str, str], Depends(cobol_form)]

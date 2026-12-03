from typing import Annotated

from fastapi import Depends, Request


async def cobol_form(request: Request) -> dict[str, str]:
    """Form fields exactly as typed.

    FastAPI's ``Form()`` parameters treat an empty field as missing (a 422, or the
    default), but an empty COBOL ``PIC X`` field is valid input, so ports read
    the raw form instead. Values are never trimmed.
    """
    form = await request.form()
    return {key: value for key, value in form.items() if isinstance(value, str)}


CobolForm = Annotated[dict[str, str], Depends(cobol_form)]
